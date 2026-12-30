import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronDown, Maximize2, MicOff, Minimize2, Phone, SignalLow, UserPlus, Video, X } from 'lucide-react';
import { shake } from '../haptics';
import { useBack } from '../hooks/useBack';
import { useDarkTop } from '../hooks/useDarkTop';
import { useFriends } from '../hooks/useFriends';
import { isApp } from '../phone/is';
import { session } from '../services/account';
import { addToCall, callDetails, calls, declineCall, flipCamera, hangUp, joinCall, MOST_IN_CALL, showCall, showCallDetails, toggleCamera, toggleMic, toggleSpeaker, voices, type ActiveCall, type Peer } from '../services/calls';
import { contactIn, firstNameOf } from '../services/chat';
import { live, type CallInfo } from '../services/live';
import { colorFor, isTouch, motionOk } from '../utils';
import Avatar from './Avatar';
import CallWall from './CallWall';
import PickPeople from './PickPeople';
import { PalPicture } from './StickerPal';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** How long the call has lasted, to the second. */
function useLasted(since: number | null) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!since) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [since]);
  return since ? clock(Math.max(0, Math.floor((now - since) / 1000))) : '';
}

/** A picture of nothing at all. */
const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** What a video shows right now, small and out of focus. */
function stillOf(video: HTMLVideoElement) {
  try {
    const canvas = document.createElement('canvas');
    const scale = 320 / Math.max(video.videoWidth, video.videoHeight);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const paint = canvas.getContext('2d');
    if (!paint) return '';
    paint.filter = 'blur(5px)';
    // A little over the edges, so the blur has no dark rim.
    paint.drawImage(video, -10, -10, canvas.width + 20, canvas.height + 20);
    return canvas.toDataURL('image/jpeg', 0.7);
  } catch {
    return '';
  }
}

/** What someone sends, without its sound. That plays elsewhere, also while this screen is put away. */
const Picture: React.FC<{ stream: MediaStream; mirrored?: boolean; className?: string }> = ({ stream, mirrored, className = '' }) => {
  const ref = useRef<HTMLVideoElement>(null);
  // Comes in softly with its first picture, instead of a black box that flashes.
  const [seen, setSeen] = useState(false);
  // Which way round it shows changes together with the picture, not before it.
  const [turned, setTurned] = useState(!!mirrored);
  const wanted = useRef(!!mirrored);
  wanted.current = !!mirrored;
  useEffect(() => {
    const video = ref.current;
    if (!video || video.srcObject === stream) return;
    // The last picture stays, out of focus, until the next one is there. Without it a phone shows its own grey play sign.
    const held = video.srcObject && video.videoWidth > 0 ? stillOf(video) : '';
    video.poster = held || NOTHING;
    setSeen(!!held);
    video.srcObject = stream;
    video.play().catch(() => undefined);
  }, [stream]);
  const shown = () => {
    setSeen(true);
    setTurned(wanted.current);
  };
  return <video ref={ref} autoPlay playsInline muted poster={NOTHING} onLoadedData={shown} onPlaying={shown} className={`${className} transition-opacity duration-500 ${seen ? '' : '!opacity-0'} ${turned ? '-scale-x-100' : ''}`} />;
};

const Voice: React.FC<{ stream: MediaStream }> = ({ stream }) => {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const audio = ref.current;
    if (!audio) return;
    audio.srcObject = stream;
    const start = () => audio.play().catch(() => undefined);
    start();
    // Some browsers only let sound begin with a tap.
    window.addEventListener('pointerdown', start);
    return () => window.removeEventListener('pointerdown', start);
  }, [stream]);
  return <audio ref={ref} autoPlay />;
};

/** Covers everything, even an open dialog. On larger screens it is a window in the middle. */
const Stage: React.FC<{ label: string; wide?: boolean; onBack?: () => void; children: React.ReactNode }> = ({ label, wide, onBack, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const back = useRef(onBack);
  back.current = onBack;
  useBack(!!onBack, () => back.current?.());
  useDarkTop();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        back.current?.();
      }}
      className={`dialog dialog-full call-stage m-auto h-[calc(100dvh-var(--keyboard,0px))] max-h-none w-screen max-w-none overflow-hidden rounded-none p-0 text-white backdrop:bg-black/70 sm:h-[min(46rem,92dvh)] sm:rounded-3xl ${wide ? 'sm:w-[min(68rem,94vw)]' : 'sm:w-[26rem]'}`}
    >
      {children}
    </dialog>
  );
};

/** A face with rings going out from it, like a phone that rings, or a voice that carries. */
const RingingFace: React.FC<{ name: string; photoURL: string; still?: boolean }> = ({ name, photoURL, still }) => (
  <span className="relative flex h-36 w-36 items-center justify-center">
    {!still && [0, 1, 2].map((ring) => <span key={ring} aria-hidden className="call-ring absolute inset-0 rounded-full border-2 border-white/60" style={{ animationDelay: `${ring * 0.7}s` }} />)}
    <Avatar name={name} photoURL={photoURL} className="h-32 w-32 rounded-full text-5xl shadow-lift ring-4 ring-white/85" />
  </span>
);

type Corner = 'tl' | 'tr' | 'bl' | 'br';

/** A small window that can be pushed into any corner, out of the way of what is behind it. */
const Floating: React.FC<{ label: string; start?: Corner; loose?: boolean; top: number; bottom: number; onTap: () => void; className?: string; children: React.ReactNode }> = ({ label, start = 'tr', loose, top, bottom, onTap, className = '', children }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [corner, setCorner] = useState<Corner>(start);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const moved = useRef(false);

  const letGo = () => {
    const box = ref.current;
    const from = drag.current;
    drag.current = null;
    if (!box || !from?.moved) return;
    const was = box.getBoundingClientRect();
    const room = loose ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : (box.offsetParent ?? box).getBoundingClientRect();
    const next = `${was.top + was.height / 2 < room.top + room.height / 2 ? 't' : 'b'}${was.left + was.width / 2 < room.left + room.width / 2 ? 'l' : 'r'}` as Corner;
    box.style.transform = '';
    flushSync(() => setCorner(next));
    const now = box.getBoundingClientRect();
    // Glides from where the finger left it into its corner.
    box.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], { duration: motionOk() ? 380 : 0, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.12)' });
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY, moved: false };
        moved.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const from = drag.current;
        if (!from) return;
        const x = e.clientX - from.x;
        const y = e.clientY - from.y;
        if (!from.moved && Math.hypot(x, y) < 8) return;
        from.moved = moved.current = true;
        e.currentTarget.style.transform = `translate(${x}px, ${y}px) scale(1.04)`;
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onClick={(e) => {
        e.stopPropagation();
        if (!moved.current) onTap();
      }}
      style={{
        [corner[0] === 't' ? 'top' : 'bottom']: corner[0] === 't' ? `calc(env(safe-area-inset-top) + ${top}px)` : `calc(env(safe-area-inset-bottom) + ${bottom}px)`,
        [corner[1] === 'l' ? 'left' : 'right']: loose ? '1rem' : '0.75rem',
      }}
      className={`${loose ? 'fixed z-[70]' : 'absolute z-10'} cursor-grab touch-none select-none transition-[top,bottom] duration-300 ease-out-expo active:cursor-grabbing ${className}`}
    >
      {children}
    </button>
  );
};

interface Seat {
  /** Empty for my own. */
  id: string;
  stream: MediaStream | null;
  camera: boolean;
  mic: boolean;
  state: Peer['state'];
  mirrored?: boolean;
  /** Their phone rings. They aren't here yet. */
  ringing?: boolean;
}

const seatOf = (peer: Peer): Seat => ({ id: peer.id, stream: peer.stream, camera: peer.camera && peer.stream.getVideoTracks().length > 0, mic: peer.mic, state: peer.state });
const waitingSeat = (id: string): Seat => ({ id, stream: null, camera: false, mic: true, state: 'live', ringing: true });
const mySeat = (call: ActiveCall): Seat => ({ id: '', stream: call.local, camera: call.camera && !!call.local, mic: call.mic, state: 'live', mirrored: call.front });

/**
 * One person in the call: their picture, or their face while the camera is off.
 * `big` fills the screen, `tile` is one of several, `small` sits in a corner.
 */
const Tile: React.FC<{ seat: Seat; size: 'big' | 'tile' | 'small'; onTap?: () => void }> = ({ seat, size, onTap }) => {
  const me = !seat.id;
  const contact = live.use((state) => contactIn(state, seat.id));
  const user = session.use((state) => state.user);
  const name = me ? (user?.displayName ?? 'You') : contact.displayName;
  const photoURL = me ? (user?.photoURL ?? '') : contact.photoURL;
  const first = me ? 'You' : name.split(' ')[0];
  const loud = voices.use((state) => (me ? state.me : !!state.loud[seat.id])) && seat.mic;
  const weak = voices.use((state) => !!state.weak[seat.id]);
  const note = seat.ringing ? 'Ringing…' : seat.state === 'lost' ? 'Reconnecting…' : seat.state === 'joining' ? 'Connecting…' : '';
  // With only one other person there is no doubt who is who, so the name shows only when there is something to say.
  // My own state is on the buttons below.
  const chip = size === 'tile' || (size === 'big' && !me && (!!note || !seat.mic || weak));

  return (
    <div
      onClick={onTap}
      onKeyDown={onTap && ((e) => (e.key === 'Enter' || e.key === ' ') && onTap())}
      role={onTap ? 'button' : undefined}
      tabIndex={onTap ? 0 : undefined}
      aria-label={onTap ? `${first}, larger or smaller` : undefined}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0b1622] outline-none ${size === 'tile' ? 'rounded-2xl' : ''} ${onTap ? 'cursor-pointer' : ''}`}
    >
      {seat.camera && seat.stream ? (
        <>
          {/* On a wide screen the whole picture shows, with its own colours spilling into the room around it. */}
          {size === 'big' && <Picture stream={seat.stream} mirrored={seat.mirrored} className="absolute inset-0 hidden h-full w-full scale-125 object-cover opacity-60 blur-3xl sm:block" />}
          <Picture stream={seat.stream} mirrored={seat.mirrored} className={`relative h-full w-full object-cover ${size === 'big' ? 'sm:object-contain' : ''}`} />
        </>
      ) : (
        <span className="flex h-full w-full flex-col items-center justify-center gap-3" style={{ background: `radial-gradient(120% 85% at 50% 38%, color-mix(in oklab, ${colorFor(name)}, #0b1622 52%), #0b1622 78%)` }}>
          <span className={`relative rounded-full transition-shadow duration-300 ${loud ? 'call-voice' : ''}`}>
            {seat.ringing && [0, 1].map((ring) => <span key={ring} aria-hidden className="call-ring absolute inset-0 rounded-full border-2 border-white/60" style={{ animationDelay: `${ring * 1.05}s` }} />)}
            <Avatar name={name} photoURL={photoURL} className={size === 'big' ? 'h-32 w-32 text-5xl' : size === 'tile' ? 'call-face' : 'h-12 w-12 text-lg'} />
          </span>
          {size === 'big' && <span className="max-w-[80%] truncate text-2xl font-semibold">{name}</span>}
        </span>
      )}

      {note && <span aria-hidden className={`absolute inset-0 ${seat.ringing ? 'bg-black/25' : 'bg-black/45'}`} />}
      {/* The edge lights up for whoever is talking. */}
      {size === 'tile' && <span aria-hidden className={`call-loud pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200 ${loud ? 'opacity-100' : 'opacity-0'}`} />}

      {chip && (
        <span className={`absolute flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-sm backdrop-blur ${size === 'big' ? 'bottom-[calc(env(safe-area-inset-bottom)+7.5rem)] left-1/2 -translate-x-1/2' : 'bottom-2 left-2'}`}>
          {!seat.mic && <MicOff size={14} aria-label="Microphone off" className="shrink-0 text-[#ff9a9f]" />}
          {weak && !note && <SignalLow size={15} aria-label="Weak connection" className="shrink-0 text-amber-300" />}
          <span className="truncate">{note ? `${first} · ${note}` : size !== 'big' ? first : !seat.mic ? `${first} is muted` : `${first}’s connection is weak`}</span>
        </span>
      )}
      {size === 'small' && !seat.mic && <MicOff size={14} aria-label="Microphone off" className="absolute bottom-1.5 left-1.5 text-[#ff9a9f] drop-shadow" />}
    </div>
  );
};

/** Lays everyone out so that the pictures are as large as the window allows, whatever its shape. */
const Everyone: React.FC<{ seats: Seat[]; onPick: (id: string) => void }> = ({ seats, onPick }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(1);
  const count = seats.length;
  useLayoutEffect(() => {
    const room = ref.current;
    if (!room) return;
    const fit = () => {
      const { width, height } = room.getBoundingClientRect();
      let best = 1;
      let largest = 0;
      for (let across = 1; across <= count; across++) {
        const down = Math.ceil(count / across);
        // Cameras send pictures that are a little wider than high.
        const side = Math.min(width / across, ((height / down) * 4) / 3);
        if (side > largest + 1) [largest, best] = [side, across];
      }
      setColumns(best);
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(room);
    return () => watcher.disconnect();
  }, [count]);
  const rows = Math.ceil(count / columns);
  return (
    <div ref={ref} className="flex min-h-0 w-full flex-1 flex-wrap content-center justify-center">
      {seats.map((seat) => (
        <div key={seat.id} className="call-cell p-[3px] transition-[width,height] duration-500 ease-out-expo [container-type:size]" style={{ width: `${100 / columns}%`, height: `${100 / rows}%` }}>
          <Tile seat={seat} size="tile" onTap={() => onPick(seat.id)} />
        </div>
      ))}
    </div>
  );
};

const BRIGHT = '#fff';
const FAINT = 'rgb(255 255 255 / 0.55)';
const FILLED = 'rgb(255 255 255 / 0.3)';

/** The drawings on the switches. Bright and filled in while on, faint and struck through while off. */
const Drawn: React.FC<{ of: 'mic' | 'camera' | 'flip' | 'speaker'; on: boolean; turned?: boolean }> = ({ of, on, turned }) => {
  const line = on ? BRIGHT : FAINT;
  const fill = on ? FILLED : 'transparent';
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="26" height="26" fill="none" stroke={line} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`call-drawn ${on ? '' : 'call-struck'}`}>
      {of === 'mic' && (
        <>
          <rect x="8.75" y="2.5" width="6.5" height="12" rx="3.25" fill={fill} />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.25M8.75 21.25h6.5" />
        </>
      )}
      {of === 'camera' && (
        <>
          <rect x="2.25" y="6" width="13.5" height="12" rx="3.25" fill={fill} />
          <path d="m15.75 10.75 4.6-2.9a.9.9 0 0 1 1.4.76v6.78a.9.9 0 0 1-1.4.76l-4.6-2.9z" fill={fill} />
        </>
      )}
      {of === 'flip' && (
        <g className="origin-center transition-transform duration-500 ease-out-expo" style={{ transform: `rotate(${turned ? 180 : 0}deg)` }}>
          <path d="M8.1 5.5 9 4.1a1.6 1.6 0 0 1 1.35-.75h3.3A1.6 1.6 0 0 1 15 4.1l.9 1.4h2.85a2.5 2.5 0 0 1 2.5 2.5v9.25a2.5 2.5 0 0 1-2.5 2.5H5.25a2.5 2.5 0 0 1-2.5-2.5V8a2.5 2.5 0 0 1 2.5-2.5z" fill={fill} />
          <path d="M9 11.6a3.2 3.2 0 0 1 5.6-1.1M15 13.6a3.2 3.2 0 0 1-5.6 1.1M14.9 8.6v2h-2M9.1 16.6v-2h2" />
        </g>
      )}
      {of === 'speaker' && (
        <>
          <path d="M3 9.75h3.1l4.5-3.7a.85.85 0 0 1 1.4.66v10.58a.85.85 0 0 1-1.4.66l-4.5-3.7H3a.75.75 0 0 1-.75-.75v-3A.75.75 0 0 1 3 9.75z" fill={fill} />
          <path d="M15.6 9.2a4 4 0 0 1 0 5.6" />
          <path d="M18.4 6.6a7.6 7.6 0 0 1 0 10.8" opacity={on ? 1 : 0} />
        </>
      )}
      {(of === 'mic' || of === 'camera') && (
<path className="call-strike" pathLength={1} d="M4 3.5 20 20.5" stroke="#ff5964" strokeWidth="2.2" />
      )}
    </svg>
  );
};

/** A switch in the bar: a small drawing with its name under it. */
const Control: React.FC<{ of: 'mic' | 'camera' | 'flip' | 'speaker'; name: string; label: string; hint: string; on?: boolean; turned?: boolean; onClick: () => void }> = ({ of, name, label, hint, on, turned, onClick }) => (
  <button type="button" onClick={onClick} aria-label={label} aria-pressed={on} title={hint} className="group inline-flex h-[3.75rem] w-14 flex-col items-center justify-center gap-[3px] rounded-[1.25rem] transition duration-200 ease-out-expo active:scale-90 [@media(hover:hover)]:hover:bg-white/10">
    <span className="transition-transform duration-300 ease-spring group-active:-rotate-6">
      <Drawn of={of} on={on !== false} turned={turned} />
    </span>
    <span className={`text-[0.6875rem] font-semibold leading-none tracking-[0.01em] transition-colors duration-200 ${on === false ? 'text-white/60' : 'text-white'}`}>{name}</span>
  </button>
);

/** A voice call with one person. Rings go out from their face while they speak. */
const Listening: React.FC<{ peer: Peer }> = ({ peer }) => {
  const contact = live.use((state) => contactIn(state, peer.id));
  const loud = voices.use((state) => !!state.loud[peer.id]) && peer.mic;
  const weak = voices.use((state) => !!state.weak[peer.id]);
  const first = contact.displayName.split(' ')[0];
  const note = peer.state === 'lost' ? 'Reconnecting…' : peer.state === 'joining' ? 'Connecting…' : !peer.mic ? `${first} is muted` : weak ? `${first}’s connection is weak` : '';
  return (
    <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-6 pb-24 pt-20 text-center">
      <RingingFace name={contact.displayName} photoURL={contact.photoURL} still={!loud} />
      <h2 className="max-w-full truncate text-3xl font-semibold drop-shadow">{contact.displayName}</h2>
      <p className={`flex h-7 items-center gap-1.5 text-white/90 transition-opacity duration-300 ${note ? '' : 'opacity-0'}`}>
        {!peer.mic && peer.state === 'live' && <MicOff size={16} aria-label="Microphone off" />}
        {note}
      </p>
    </div>
  );
};

/** Whose phones ring for a call, other than mine and those who are in it. */
function useRinging(call: ActiveCall | null) {
  const info = calls.use((state) => (call ? state.known[call.id] : undefined));
  const myId = session.use((state) => state.user?.id ?? '');
  return useMemo(() => (info?.ringing ?? []).filter((id) => id !== myId && !call?.peers.some((peer) => peer.id === id)), [info, myId, call?.peers]);
}

/** The face and the name a call goes by: its group, or the one person it is with right now. */
function useFace(call: ActiveCall, ringing: string[]) {
  const group = live.use((state) => !!state.chats?.[call.chat]?.group);
  const id = group ? call.chat : call.peers.length === 1 ? call.peers[0].id : !call.peers.length && ringing.length ? ringing[0] : call.chat;
  return live.use((state) => contactIn(state, id));
}

/** Everyone I chat with who isn't in the call, to ring some of them into it. Comes up from below on a phone, in from the side on a desk. */
const AddPeople: React.FC<{ taken: string[]; room: number; onClose: () => void }> = ({ taken, room, onClose }) => {
  const friends = useFriends().filter((friend) => !taken.includes(friend.id));
  const [picked, setPicked] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  const sheet = useRef<HTMLElement>(null);
  const done = useRef(onClose);
  done.current = onClose;
  // Leaves the way it came, where things may move.
  const close = useRef(() => (motionOk() ? setLeaving(true) : done.current())).current;
  useBack(true, close);
  useEffect(() => sheet.current?.focus(), []);
  const names = picked.map(firstNameOf);
  return (
    <div
      className="absolute inset-0 z-30"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        // Typing a name mustn't mute the call.
        e.stopPropagation();
        if (e.key !== 'Escape') return;
        e.preventDefault();
        close();
      }}
    >
      <button type="button" tabIndex={-1} aria-label="Close" onClick={close} className={`absolute inset-0 h-full w-full cursor-default bg-black/55 ${leaving ? 'call-shade-out' : 'call-shade'}`} />
      <section
        ref={sheet}
        tabIndex={-1}
        role="dialog"
        aria-label="Add people to the call"
        onAnimationEnd={(e) => leaving && e.target === e.currentTarget && onClose()}
        className={`${leaving ? 'call-sheet-out' : 'call-sheet'} absolute inset-x-0 bottom-0 flex max-h-[88%] flex-col rounded-t-[1.75rem] bg-surface px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2.5 text-ink shadow-lift outline-none sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-3 sm:max-h-[calc(100%-1.5rem)] sm:w-[22rem] sm:rounded-3xl sm:pt-4`}
      >
        <span aria-hidden className="mx-auto mb-2.5 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" />
        <header className="mb-3 flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-semibold">Add people</h3>
            <p className="text-sm text-muted">{room > 0 ? 'Their phones ring. They’re in as soon as they answer.' : 'This call is full.'}</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" title="Close" className="-mr-1.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition duration-200 ease-out-expo hover:bg-soft active:scale-90">
            <X size={22} />
          </button>
        </header>
        {friends.length ? (
          <PickPeople people={friends} picked={picked} onPicked={setPicked} none="" most={room} />
        ) : (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <PalPicture className="h-28" />
            <p className="max-w-[16rem] text-muted">Everyone you chat with is already here. Say hi to someone new, then ring them in.</p>
          </div>
        )}
        {friends.length > 0 && (
          <button
            type="button"
            className="primary-button mt-auto w-full gap-2 sm:mt-4"
            disabled={!picked.length}
            onClick={() => {
              addToCall(picked);
              close();
            }}
          >
            <Phone size={18} /> {!picked.length ? 'Pick who to ring' : picked.length === 1 ? `Ring ${names[0]}` : picked.length === 2 ? `Ring ${names[0]} and ${names[1]}` : `Ring ${picked.length} people`}
          </button>
        )}
      </section>
    </div>
  );
};

const Talking: React.FC<{ call: ActiveCall }> = ({ call }) => {
  const group = live.use((state) => state.chats?.[call.chat]?.group ?? null);
  const lasted = useLasted(call.liveAt);
  const details = callDetails.use((state) => state.rows);
  const { peers, local } = call;
  const ringing = useRinging(call);
  const contact = useFace(call, ringing);
  // Once the call is going, whoever is still being rung has a place among the others.
  const guests = peers.length ? ringing : [];
  const waiting = call.state !== 'live' || !peers.length;
  const status = call.state === 'starting' ? 'Starting…' : call.state === 'ringing' ? (call.liveAt && (group || !ringing.length) ? 'Waiting for others…' : 'Ringing…') : call.state === 'joining' ? 'Connecting…' : peers.some((peer) => peer.state === 'lost') ? 'Reconnecting…' : lasted;
  const many = peers.length + guests.length > 1;
  const pictures = many || peers.some((peer) => peer.camera) || (call.camera && !!local);
  const who = group || many ? ['You', ...peers.map((peer) => firstNameOf(peer.id))].join(', ') : '';
  const me = mySeat(call);
  const seats = [...peers.map(seatOf), ...guests.map(waitingSeat), me];
  const [adding, setAdding] = useState(false);
  const room = MOST_IN_CALL - 1 - peers.length - ringing.length;

  // With two people, a tap on my own small picture makes it the large one. In a group, a tap on anyone does.
  const [swapped, setSwapped] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const large = picked !== null && many ? seats.find((seat) => seat.id === picked) : undefined;
  useEffect(() => {
    if (!local) setSwapped(false);
  }, [local]);

  // The buttons step aside while everyone is just watching and talking. Any move brings them back.
  const calm = pictures && !waiting && !adding;
  const [awake, setAwake] = useState(true);
  const [poked, setPoked] = useState(0);
  const lastPoke = useRef(0);
  const wake = () => {
    if (awake && Date.now() - lastPoke.current < 400) return;
    lastPoke.current = Date.now();
    setAwake(true);
    setPoked((count) => count + 1);
  };
  useEffect(() => {
    if (!calm || !awake) return;
    const timer = setTimeout(() => setAwake(false), 4000);
    return () => clearTimeout(timer);
  }, [calm, awake, poked]);
  const bars = awake || !calm;

  // Talking into a closed microphone is easy to miss.
  const unheard = voices.use((state) => state.me) && !call.mic;
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (call.mic) return setNudge(false);
    if (unheard) return setNudge(true);
    const timer = setTimeout(() => setNudge(false), 2500);
    return () => clearTimeout(timer);
  }, [unheard, call.mic]);

  const [full, setFull] = useState(false);
  useEffect(() => {
    const changed = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);
  const canFill = !isTouch() && pictures && document.fullscreenEnabled;
  const fill = (from: Element) => {
    (document.fullscreenElement ? document.exitFullscreen() : from.closest('dialog')?.requestFullscreen())?.catch(() => undefined);
  };
  // On a phone the first tap only brings the buttons back. It shouldn't also move people around.
  const pick = (id: string | null) => (bars || !isTouch()) && setPicked(id);
  const onButton = (target: EventTarget) => !!(target as Element).closest('button, [role=button]');

  return (
    <div
      className={`relative flex h-full flex-col ${pictures ? 'bg-black' : 'text-white'} ${bars ? '' : 'cursor-none'}`}
      onPointerMove={(e) => e.pointerType === 'mouse' && wake()}
      onFocus={wake}
      onClick={(e) => {
        // On a phone a tap on the picture shows the buttons, and the next one puts them away.
        if (onButton(e.target) || !isTouch() || !awake || !calm) wake();
        else setAwake(false);
      }}
      onDoubleClick={(e) => canFill && !onButton(e.target) && fill(e.currentTarget)}
      onKeyDown={(e) => {
        wake();
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        if (e.key === 'm' || e.key === 'M') toggleMic();
        else if (e.key === 'v' || e.key === 'V') toggleCamera();
      }}
    >
      {!pictures && <CallWall />}
      {peers.length === 0 ? (
        <>
          {/* My own picture fills the screen until someone answers, then moves to a corner. */}
          {local && <Picture stream={local} mirrored={call.front} className="absolute inset-0 h-full w-full object-cover" />}
          {local && <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/60" />}
          <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-6 pb-24 pt-20 text-center">
            <RingingFace name={contact.displayName} photoURL={contact.photoURL} still={call.state !== 'ringing'} />
            <h2 className="max-w-full truncate text-3xl font-semibold drop-shadow">{contact.displayName}</h2>
          </div>
        </>
      ) : !pictures ? (
        <Listening peer={peers[0]} />
      ) : !many ? (
        <div className="absolute inset-0">
          <Tile seat={swapped ? me : seatOf(peers[0])} size="big" />
        </div>
      ) : (
        <div className={`flex min-h-0 flex-1 flex-col gap-1.5 px-1 transition-[padding] duration-300 ease-out-expo ${bars ? 'pb-[calc(env(safe-area-inset-bottom)+6.25rem)] pt-[calc(env(safe-area-inset-top)+4rem)]' : 'pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-[max(0.25rem,env(safe-area-inset-top))]'}`}>
          {large ? (
            <>
              <div className="min-h-0 flex-1 [container-type:size]">
                <Tile seat={large} size="tile" onTap={() => pick(null)} />
              </div>
              <div className="flex h-24 shrink-0 justify-center gap-1.5 overflow-x-auto sm:h-28">
                {seats
                  .filter((seat) => seat.id !== large.id)
                  .map((seat) => (
                    <div key={seat.id} className="aspect-[4/3] h-full shrink-0 [container-type:size]">
                      <Tile seat={seat} size="tile" onTap={() => pick(seat.id)} />
                    </div>
                  ))}
              </div>
            </>
          ) : (
            <Everyone seats={seats} onPick={pick} />
          )}
        </div>
      )}

      {/* My own picture, in whichever corner it is least in the way. */}
      {pictures && !many && peers.length === 1 && local && (
        <Floating label={swapped ? 'Show them large' : 'Show yourself large'} top={bars ? 72 : 12} bottom={bars ? 112 : 16} onTap={() => setSwapped(!swapped)} className="h-40 w-28 overflow-hidden rounded-2xl bg-black shadow-lift ring-1 ring-white/25 sm:h-36 sm:w-48">
          <Tile seat={swapped ? seatOf(peers[0]) : me} size="small" />
        </Floating>
      )}

      {details && (
        <dl className="call-bar pop-in absolute left-1/2 top-[calc(env(safe-area-inset-top)+4.25rem)] z-20 grid w-[min(21rem,calc(100%-1.5rem))] -translate-x-1/2 grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-3xl px-5 py-4 text-[0.8125rem] text-white" onClick={() => showCallDetails(false)}>
          {details.map(([what, how]) => (
            <React.Fragment key={what}>
              <dt className="text-white/60">{what}</dt>
              <dd className="text-right tabular-nums">{how}</dd>
            </React.Fragment>
          ))}
          {!details.length && <dd className="col-span-2 text-center text-white/60">Measuring…</dd>}
        </dl>
      )}
      <header className={`absolute inset-x-0 top-0 z-20 flex items-start gap-1 px-2 pb-10 pt-[calc(env(safe-area-inset-top)+0.5rem)] transition duration-300 ease-out-expo ${pictures ? 'bg-gradient-to-b from-black/65 to-transparent' : ''} ${bars ? '' : 'pointer-events-none -translate-y-3 opacity-0'}`}>
        <button type="button" data-first onClick={() => showCall(true)} className="brand-button" aria-label="Back to Hike" title="Back to Hike">
          <ChevronDown size={26} />
        </button>
        <p className="min-w-0 flex-1 pt-1 text-center" role="status">
          {(peers.length > 0 || waiting) && <span className={`block truncate font-semibold ${peers.length && pictures ? 'text-lg' : 'sr-only'}`}>{many && !group ? 'Group call' : contact.displayName}</span>}
          <span className="block truncate text-sm tabular-nums text-white/85">{many || (group && !waiting) ? `${status} · ${who}` : status}</span>
          {/* For the curious: a tap on the time shows what the call sends and gets. */}
          {call.state === 'live' && <button type="button" onClick={() => showCallDetails(!details)} aria-label="Call details" aria-expanded={!!details} className="absolute left-1/2 top-[env(safe-area-inset-top)] h-14 w-40 -translate-x-1/2" />}
        </p>
        {call.state !== 'starting' ? (
          <button type="button" onClick={() => setAdding(true)} className="brand-button" aria-label="Add people" title={room > 0 ? 'Add people' : 'This call is full'}>
            <UserPlus size={22} />
          </button>
        ) : (
          <span className="w-11 shrink-0" />
        )}
        {canFill && (
          <button type="button" onClick={(e) => fill(e.currentTarget)} className="brand-button" aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen' : 'Full screen'}>
            {full ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
          </button>
        )}
      </header>

      <footer className={`absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2.5 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-12 transition duration-300 ease-out-expo ${pictures ? 'bg-gradient-to-t from-black/60 to-transparent' : ''} ${bars ? '' : 'pointer-events-none translate-y-4 opacity-0'}`}>
        {nudge && (
          <button type="button" onClick={toggleMic} className="pop-in inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-[#0b1622] shadow-lift">
            <MicOff size={16} className="text-[#e02d3c]" /> You’re muted. Tap to talk
          </button>
        )}
        <div className="flex items-center gap-2.5">
          <div className="call-bar flex items-center gap-0.5 rounded-[1.75rem] p-1.5">
            <Control of="mic" name={call.mic ? 'Mic' : 'Muted'} label={call.mic ? 'Mute' : 'Muted'} hint={call.mic ? 'Mute (M)' : 'Unmute (M)'} on={call.mic} onClick={toggleMic} />
            <Control of="camera" name="Camera" label={call.camera ? 'Camera' : 'Camera off'} hint={call.camera ? 'Turn camera off (V)' : 'Turn camera on (V)'} on={call.camera} onClick={toggleCamera} />
            {isTouch() && (
              // Slides open beside the camera, so the bar grows instead of jumping.
              <span className={`flex justify-end overflow-hidden transition-[width,opacity,visibility] duration-300 ease-out-expo ${call.camera ? 'w-14 opacity-100' : 'invisible -ml-0.5 w-0 opacity-0'}`}>
                <Control of="flip" name="Flip" label="Flip" hint="Other camera" turned={!call.front} onClick={flipCamera} />
              </span>
            )}
            {isApp && <Control of="speaker" name="Speaker" label={call.loud ? 'Speaker' : 'Speaker off'} hint={call.loud ? 'Hold to your ear' : 'Out loud'} on={call.loud} onClick={toggleSpeaker} />}
          </div>
          <button type="button" onClick={hangUp} title="End call" className="hang-up group inline-flex h-[4.5rem] w-[4.5rem] flex-col items-center justify-center gap-[3px] rounded-[1.75rem] text-white transition duration-200 ease-spring active:scale-90">
            <Phone size={25} strokeWidth={1.8} fill="rgb(255 255 255 / 0.28)" className="rotate-[135deg] transition-transform duration-300 ease-spring group-active:rotate-[150deg]" />
            <span className="text-[0.6875rem] font-semibold leading-none tracking-[0.01em]">End</span>
          </button>
        </div>
      </footer>

      {adding && <AddPeople taken={[...peers.map((peer) => peer.id), ...ringing]} room={Math.max(0, room)} onClose={() => setAdding(false)} />}
    </div>
  );
};

/** Someone is calling. */
const Incoming: React.FC<{ call: CallInfo }> = ({ call }) => {
  const from = live.use((state) => contactIn(state, call.from));
  const chat = live.use((state) => contactIn(state, call.chat));
  const group = live.use((state) => !!state.chats?.[call.chat]?.group);
  // Rung into a call that is going on: the face is the one who rang, whoever began it.
  const caller = group ? from : chat;
  const others = call.people.filter((id) => id !== call.chat);
  const asks = group ? `is calling ${chat.displayName}` : !others.length ? 'is calling you' : `wants you in a call with ${others.length > 2 ? `${others.length} others` : others.map(firstNameOf).join(' and ')}`;
  // The phone shakes with each ring, where it can.
  useEffect(() => {
    shake();
    const timer = setInterval(shake, 2400);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="relative flex h-full flex-col items-center px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-[calc(env(safe-area-inset-top)+3rem)] text-center text-white [&>:not(svg)]:relative">
      <CallWall />
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white/85">Hike {call.video ? 'video' : 'voice'} call</p>
      <div className="mt-8">
        <RingingFace name={caller.displayName} photoURL={caller.photoURL} />
      </div>
      <h2 className="mt-5 max-w-full truncate text-3xl font-semibold outline-none" data-first tabIndex={-1}>
        {caller.displayName}
      </h2>
      <p className="mt-1 max-w-full truncate text-lg text-white/90">{asks}</p>
      <div className="mt-auto flex w-full max-w-[17rem] justify-between pb-2">
        <button type="button" onClick={() => declineCall(call.id)} className="group flex flex-col items-center gap-2.5 text-[0.9375rem] font-medium text-white">
          <span className="call-frost flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full transition duration-200 ease-spring group-active:scale-90">
            <Phone size={29} strokeWidth={1.8} className="rotate-[135deg]" />
          </span>
          Decline
        </button>
        <button type="button" onClick={() => joinCall(call.id)} className="call-answer group flex flex-col items-center gap-2.5 text-[0.9375rem] font-medium text-white">
          <span className="flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-white text-[#10b765] shadow-[0_16px_28px_-12px_rgb(0_20_60/0.6)] transition duration-200 ease-spring group-active:scale-90">
            {call.video ? <Video size={29} strokeWidth={1.8} fill="rgb(16 183 101 / 0.2)" /> : <Phone size={28} strokeWidth={1.8} fill="rgb(16 183 101 / 0.2)" />}
          </span>
          Answer
        </button>
      </div>
    </div>
  );
};

/** The call while the rest of Hike is in use. A tap brings it back. */
const Small: React.FC<{ call: ActiveCall }> = ({ call }) => {
  const contact = useFace(call, useRinging(call));
  const lasted = useLasted(call.liveAt);
  const loud = voices.use((state) => state.loud);
  const time = call.state === 'live' ? lasted : 'Calling…';
  const seen = call.peers.filter((peer) => peer.camera && peer.stream.getVideoTracks().length > 0);
  // A picture stays in sight while chatting: whoever is talking, or my own while nobody else has a camera on.
  const shown = seen.find((peer) => loud[peer.id]) ?? seen[0];
  const seat = shown ? seatOf(shown) : call.camera && call.local ? mySeat(call) : null;
  const talking = call.peers.some((peer) => peer.mic && loud[peer.id]);
  return (
    <Floating loose start="br" label={`Back to the call with ${contact.displayName}`} top={72} bottom={matchMedia('(min-width: 640px)').matches ? 104 : 156} onTap={() => showCall(false)}>
      <span className="pop-in flex flex-col items-center">
        <span className={`call-bubble block h-[4.5rem] w-[4.5rem] overflow-hidden rounded-full bg-[#0b1622] ${talking ? 'call-bubble-loud' : ''}`}>
          {seat?.stream ? <Picture stream={seat.stream} mirrored={seat.mirrored} className="h-full w-full object-cover" /> : <Avatar name={contact.displayName} photoURL={contact.photoURL} className="h-full w-full text-2xl" />}
        </span>
        <span className="pick-up relative -mt-2.5 rounded-full px-2.5 py-[3px] text-xs font-semibold tabular-nums text-white ring-2 ring-white">{time}</span>
      </span>
    </Floating>
  );
};

/** Everything about calls that is on screen: one that rings, the one I'm in, and why the last one ended. */
const CallScreen: React.FC = () => {
  const active = calls.use((state) => state.active);
  const incoming = calls.use((state) => state.incoming);
  const said = calls.use((state) => state.said);
  const ringing = useRinging(active);
  const pictures = !!active && (active.camera || active.peers.some((peer) => peer.camera) || active.peers.length + (active.peers.length ? ringing.length : 0) > 1);
  return (
    <>
      {active?.peers.map((peer) => <Voice key={peer.id} stream={peer.stream} />)}
      {active && !active.small && (
        <Stage label="Call" wide={pictures} onBack={() => showCall(true)}>
          <Talking call={active} />
        </Stage>
      )}
      {active?.small && <Small call={active} />}
      {!active && incoming && (
        <Stage key={incoming.id} label="Incoming call">
          <Incoming call={incoming} />
        </Stage>
      )}
      {said && (
        <p role="alert" className="pop-in pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.5rem)] z-[70] mx-auto w-fit max-w-[88%] rounded-3xl bg-ink px-4 py-2 text-center text-sm font-medium text-surface shadow-lift">
          {said}
        </p>
      )}
    </>
  );
};

export default CallScreen;
