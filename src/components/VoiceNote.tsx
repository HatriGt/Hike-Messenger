import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play } from 'lucide-react';
import { contactIn } from '../services/chat';
import { fileSrc, formatLength, uploads } from '../services/files';
import { live } from '../services/live';
import { read, write } from '../storage';
import type { SentFile } from '../types';
import { Sending } from './Attachment';
import Avatar from './Avatar';

const SPEEDS = [1, 1.5, 2];
/** Only one voice at a time. */
let speaking: HTMLAudioElement | null = null;

/** Which voice messages have been listened to, on this device. Those from before it was kept count as heard. */
const since = Number(read('hike-heard-since')) || Date.now();
if (!read('hike-heard-since')) write('hike-heard-since', String(since));
const heardIds = new Set((read('hike-heard') ?? '').split(',').filter(Boolean));
const hear = (id: string) => {
  heardIds.add(id);
  write('hike-heard', [...heardIds].slice(-400).join(','));
};

interface VoiceNoteProps {
  id: string;
  file: SentFile;
  wave: string;
  /** Who said it, unless I did. */
  from?: string;
  sentAt: Date;
  /** When it was sent, to sit beside its length. */
  children?: React.ReactNode;
}

/**
 * A voice message: its loudness as bars, which fill up while it plays. Tapping or dragging along them jumps there.
 * Someone else's comes with their face, and a microphone that is blue until it has been listened to.
 */
const VoiceNote: React.FC<VoiceNoteProps> = ({ id, file, wave, from, sentAt, children }) => {
  const contacts = live.use((state) => state.contacts);
  const sender = from ? contactIn({ contacts, found: {} }, from) : null;
  const [heard, setHeard] = useState(() => !from || heardIds.has(id) || +sentAt < since);
  const part = uploads.use((state) => state[file.id]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);
  const length = file.seconds || 1;
  const bars = [...(wave || '8'.repeat(44))].map((level) => parseInt(level, 16) / 15);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const follow = () => {
      setAt(audioRef.current?.currentTime ?? 0);
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) return audio.pause();
    if (speaking !== audio) speaking?.pause();
    speaking = audio;
    setFailed(false);
    if (!heard) {
      hear(id);
      setHeard(true);
    }
    audio.playbackRate = speed;
    audio.play().catch((error) => error.name !== 'AbortError' && setFailed(true));
  };
  const seek = (to: number) => {
    const next = Math.min(length, Math.max(0, to));
    if (audioRef.current) audioRef.current.currentTime = next;
    setAt(next);
  };
  const point = (e: React.PointerEvent<HTMLElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    seek(((e.clientX - left) / width) * length);
  };
  const started = playing || at > 0;
  const faster = (
    <button
      type="button"
      onClick={() => {
        const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
        setSpeed(next);
        if (audioRef.current) audioRef.current.playbackRate = next;
      }}
      aria-label={`Speed ${speed}×`}
      className="voice-button pop-in h-11 w-11 shrink-0 rounded-full text-sm font-semibold tabular-nums transition duration-200 ease-out-expo active:scale-90"
    >
      {speed}×
    </button>
  );

  return (
    <span className={`flex max-w-full items-center gap-2 pt-1 ${sender ? 'w-[17.5rem]' : 'w-[15.5rem]'}`}>
      <audio
        ref={audioRef}
        src={part === undefined ? fileSrc(file.id) : undefined}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setAt(0)}
        onError={() => started && setFailed(true)}
      />
      {sender && (started ? faster : (
        <span className="relative shrink-0">
          <Avatar name={sender.displayName} photoURL={sender.photoURL} className="h-11 w-11 text-sm" />
          <Mic size={17} strokeWidth={2.4} aria-label={heard ? undefined : 'Not listened to yet'} aria-hidden={heard} className={`voice-mic absolute -bottom-0.5 -right-1.5 ${heard ? 'text-muted' : 'text-accent'}`} />
        </span>
      ))}
      {part === undefined ? (
        <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : `Play voice message, ${formatLength(length)}`} className={`flex h-11 w-8 shrink-0 items-center justify-center rounded-xl transition duration-200 ease-out-expo active:scale-[0.85] ${sender ? 'text-accent' : ''}`}>
          {playing ? <Pause key="pause" size={25} fill="currentColor" strokeWidth={1.5} className="pop-in" /> : <Play key="play" size={25} fill="currentColor" strokeWidth={1.5} className="pop-in translate-x-px" />}
        </button>
      ) : (
        <Sending id={file.id} part={part} />
      )}
      <span className="min-w-0 flex-1">
        <span
          role="slider"
          tabIndex={0}
          aria-label="Position"
          aria-valuemin={0}
          aria-valuemax={length}
          aria-valuenow={Math.round(at)}
          aria-valuetext={formatLength(Math.round(at))}
          onKeyDown={(e) => {
            const step = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
            if (step) seek(at + step);
          }}
          onPointerDown={(e) => {
            // Not the start of a swipe that answers the message.
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            point(e);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && point(e)}
          className={`flex h-8 cursor-pointer touch-none items-center gap-[2px] rounded ${sender ? 'text-accent' : ''}`}
        >
          {bars.map((level, i) => (
            <span key={i} className={`min-w-0 flex-1 rounded-full bg-current transition-opacity duration-150 ${i / bars.length < at / length ? '' : !heard ? 'voice-new' : sender ? 'voice-rest' : 'opacity-35'}`} style={{ height: `${14 + level * 86}%` }} />
          ))}
        </span>
        <span className="flex items-center justify-between gap-2">
          <span className="text-[0.785rem] tabular-nums opacity-80">{failed ? 'Didn’t load. Try again.' : formatLength(started ? Math.floor(at) : length)}</span>
          {children}
        </span>
      </span>
      {!sender && started && faster}
    </span>
  );
};

export default VoiceNote;
