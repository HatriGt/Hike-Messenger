import React, { memo, useEffect, useRef, useState } from 'react';
import { Copy, Reply as ReplyArrow, SmilePlus } from 'lucide-react';
import { burstFrom, emojisIn, STICKER_BITS } from '../burst';
import { useBack } from '../hooks/useBack';
import { isSticker } from '../stickers';
import { isMovingEmoji, readGif } from '../services/gifs';
import type { Message, Status } from '../types';
import { formatTime, isOnlyEmojis } from '../utils';
import MessageStatus from './MessageStatus';
import Nudge from './Nudge';
import { Document, Picture, PlaceCard } from './Attachment';
import { QuotedMessage } from './Quote';
import Sticker from './Sticker';

const REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🔥'];
const LINK = /(https?:\/\/[^\s<>"]+[^\s<>".,!?;:)\]}'])/g;
/** How long a finger rests on a message, in milliseconds, before its reactions open. */
const HOLD = 380;
/** How far, in pixels, a message is pulled aside before letting go answers it. */
const PULL = 56;

interface MessageBubbleProps {
  message: Message;
  mine: boolean;
  /** How far my own message has got. */
  status?: Status;
  /** The previous message is from the same person, so sit close to it. */
  grouped: boolean;
  /** Last of a run from the same person. */
  tail: boolean;
  /** Arrived while the chat was open, so it animates in. */
  fresh: boolean;
  myUid: string;
  highlight: string;
  canReact: boolean;
  /** Who the other person is, for quotes. */
  name: string;
  onReact: (messageId: string, emoji: string | null) => void;
  onReply: (message: Message) => void;
  /** Goes to the message that a quote is from. */
  onJump: (messageId: string) => void;
}

const withHighlight = (text: string, term: string) => {
  if (!term) return text;
  const at = text.toLowerCase().indexOf(term.toLowerCase());
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-yellow-300 text-black">{text.slice(at, at + term.length)}</mark>
      {text.slice(at + term.length)}
    </>
  );
};

/** Takes up its final space from the start, so the chat doesn't jump when it loads. */
const GifImage: React.FC<{ text: string }> = ({ text }) => {
  const [failed, setFailed] = useState(false);
  const gif = readGif(text);
  if (!gif || failed) return <span className="on-scene mb-1 rounded-2xl px-4 py-3 text-sm">This GIF isn’t available any more.</span>;
  const emoji = isMovingEmoji(text);
  // At most 15rem wide and 17rem tall.
  const ratio = Math.min(3, Math.max(0.4, gif.width / gif.height));
  return (
    <img
      src={gif.src}
      alt={emoji ? 'Moving emoji' : 'GIF'}
      decoding="async"
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`mb-1 max-w-full ${emoji ? '' : 'rounded-2xl bg-soft object-cover shadow-sm'}`}
      style={{ width: emoji ? '7.5rem' : `${Math.min(15, 17 * ratio)}rem`, aspectRatio: ratio }}
    />
  );
};

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, mine, status, grouped, tail, fresh, myUid, highlight, canReact, name, onReact, onReply, onJump }) => {
  /** Where the reaction picker opens, or null while it is closed. */
  const [picking, setPicking] = useState<'above' | 'below' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const pull = useRef<{ x: number; y: number; by: number; on: boolean } | null>(null);
  const { kind, text, file, reactions, reply } = message;
  const emojiOnly = kind === 'text' && isOnlyEmojis(text);
  const bare = kind === 'sticker' || kind === 'nudge' || kind === 'gif' || emojiOnly;
  /** Pictures and maps go almost to the edge of their bubble. */
  const framed = kind === 'photo' || kind === 'video' || kind === 'location';
  /** Shown on the picture itself, when there are no words under it. */
  const timeInside = framed && kind !== 'location' && !text;
  const pointed = tail && !timeInside;
  const myReaction = reactions[myUid];
  const counts = Object.values(reactions).reduce<Record<string, number>>((all, emoji) => {
    all[emoji] = (all[emoji] ?? 0) + 1;
    return all;
  }, {});

  const react = (emoji: string) => {
    onReact(message.id, emoji === myReaction ? null : emoji);
    setPicking(null);
  };

  /** Emojis and party stickers throw a handful of themselves in the air. */
  const bits = emojiOnly ? emojisIn(text) : kind === 'sticker' && isSticker(text) ? (STICKER_BITS[text] ?? []) : [];
  const celebrate = () => burstFrom(bodyRef.current, bits);
  const arrived = useRef(fresh);
  useEffect(() => {
    if (!arrived.current) return;
    const timer = setTimeout(() => {
      arrived.current = false;
      celebrate();
    }, 260);
    return () => clearTimeout(timer);
    // Only once, when it arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const replay = () => {
    if (!bits.length && kind !== 'sticker') return;
    celebrate();
    const drawing = bodyRef.current?.querySelector('svg.sticker');
    if (!drawing) return;
    // Its animation only starts again if it was gone for a moment.
    drawing.removeAttribute('data-play');
    drawing.getBoundingClientRect();
    drawing.setAttribute('data-play', 'true');
  };

  const reactedBefore = useRef(reactions);
  useEffect(() => {
    const before = reactedBefore.current;
    reactedBefore.current = reactions;
    const added = Object.entries(reactions).filter(([uid, emoji]) => before[uid] !== emoji);
    if (added.length) burstFrom(chipsRef.current, added.map(([, emoji]) => emoji));
  }, [reactions]);

  const answer = () => {
    setPicking(null);
    onReply(message);
  };
  const canReply = canReact && !message.pending && kind !== 'nudge';
  const setPull = (by: number) => rootRef.current?.style.setProperty('--pull', `${by}`);
  const endPull = (e: React.PointerEvent) => {
    const now = pull.current;
    pull.current = null;
    if (!now?.on) return;
    rootRef.current?.removeAttribute('data-pulling');
    setPull(0);
    if (e.type === 'pointerup' && now.by >= PULL) answer();
  };
  /** Pulling a message to the right answers it. The far left belongs to the phone's own back swipe. */
  const pulls = canReply && {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.clientX > 24 && !picking) pull.current = { x: e.clientX, y: e.clientY, by: 0, on: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const now = pull.current;
      if (!now) return;
      const across = e.clientX - now.x;
      if (!now.on) {
        if (Math.abs(e.clientY - now.y) > 12 || across < -12) pull.current = null;
        if (across < 10 || across < Math.abs(e.clientY - now.y) * 1.5) return;
        now.on = true;
        now.x += 10;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.setAttribute('data-pulling', '');
      }
      const far = Math.max(0, e.clientX - now.x);
      // Gets heavier once it is far enough.
      const by = far < PULL ? far : PULL + (far - PULL) * 0.2;
      if (by >= PULL && now.by < PULL) navigator.vibrate?.(12);
      now.by = by;
      setPull(by / PULL);
    },
    onPointerUp: endPull,
    onPointerCancel: endPull,
  };

  const openPicker = () => {
    const root = rootRef.current;
    if (!root) return;
    const area = root.closest('.overflow-y-auto')?.getBoundingClientRect().top ?? 0;
    setPicking(root.getBoundingClientRect().top - area < 130 ? 'below' : 'above');
  };

  /** A finger that opened the reactions must not also open the photo or link under it. */
  const held = useRef(false);
  const letGo = () => {
    clearTimeout(hold.current?.timer);
    hold.current = null;
  };
  const holds = canReact && !message.pending && {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      letGo();
      held.current = false;
      const timer = window.setTimeout(() => {
        held.current = true;
        navigator.vibrate?.(12);
        openPicker();
      }, HOLD);
      hold.current = { timer, x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 8) letGo();
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onContextMenu: (e: React.MouseEvent) => matchMedia('(pointer: coarse)').matches && e.preventDefault(),
  };
  useEffect(() => letGo, []);
  const ignoreHeld = (e: React.MouseEvent) => {
    if (!held.current && !picking) return;
    // The next tap only puts the reactions away.
    if (!held.current) setPicking(null);
    held.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  useBack(!!picking, () => setPicking(null));
  useEffect(() => {
    if (!picking) return;
    const close = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setPicking(null);
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setPicking(null);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [picking]);

  const meta = (
    <span
      className={`inline-flex shrink-0 items-center gap-1 text-[0.785rem] tabular-nums ${
        bare ? 'on-scene rounded-full px-2 py-px text-muted' : mine || timeInside ? 'text-white' : 'text-muted'
      }`}
    >
      {formatTime(message.createdAt)}
      {mine && status && <MessageStatus status={status} />}
    </span>
  );

  return (
    <div
      ref={rootRef}
      {...pulls}
      data-id={message.id}
      data-picking={picking ? '' : undefined}
      className={`message group relative flex flex-col ${picking ? 'z-10' : ''} ${mine ? 'items-end' : 'items-start'} ${grouped ? 'mt-1' : 'mt-3.5'}`}
    >
      {canReply && (
        <span aria-hidden className="pull-hint">
          <ReplyArrow size={18} />
        </span>
      )}
      <div className={`pulled flex max-w-[85%] items-center gap-1 md:max-w-[70%] ${mine ? 'flex-row-reverse' : ''}`}>
        <div className={`flex min-w-0 flex-col ${mine ? 'items-end origin-bottom-right' : 'items-start origin-bottom-left'} ${fresh && kind !== 'nudge' ? (mine ? 'message-in message-out' : 'message-in') : ''}`}>
          {reply && <QuotedMessage reply={reply} myUid={myUid} name={name} tucked={!bare} onOpen={() => onJump(reply.id)} />}
          <div
            ref={bodyRef}
            {...holds}
            onClick={replay}
            onClickCapture={ignoreHeld}
            data-message
            data-words={bare || !text ? undefined : ''}
            className={`relative min-w-0 max-w-full transition-transform duration-200 ease-out-expo ${picking ? 'scale-[1.03]' : ''} ${mine ? 'origin-bottom-right' : 'origin-bottom-left'} ${
              bare
                ? `flex flex-col ${mine ? 'items-end' : 'items-start'}`
                : `rounded-[1.25rem] shadow-sm ${framed ? 'p-[0.2rem]' : 'px-3.5 py-2'} ${mine ? `my-bubble text-white ${pointed ? 'rounded-br-md' : ''}` : `their-bubble ${pointed ? 'rounded-bl-md' : ''}`}`
            }`}
          >
            {kind === 'nudge' ? (
              <Nudge mine={mine} play={fresh} />
            ) : kind === 'gif' ? (
              <GifImage text={text} />
            ) : kind === 'sticker' ? (
              isSticker(text) ? (
                <Sticker id={text} play={fresh} className="h-36 w-36" />
              ) : (
                <span className="on-scene mb-1 rounded-2xl px-4 py-3 text-sm">New sticker. Reload Hike to see it.</span>
              )
            ) : kind === 'location' ? (
              <PlaceCard text={text} />
            ) : file && kind === 'file' ? (
              <Document file={file} />
            ) : (
              file && (
                <Picture file={file} video={kind === 'video'}>
                  {timeInside && meta}
                </Picture>
              )
            )}
            {(kind === 'text' || (file && text)) && (
              <span className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${emojiOnly ? 'text-5xl leading-tight' : 'text-[0.95rem]'} ${framed ? 'block w-0 min-w-full px-2.5 pt-1.5' : file ? 'block w-0 min-w-full pt-1' : ''}`}>
                {text.split(LINK).map((part, i) =>
                  i % 2 ? (
                    <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      {withHighlight(part, highlight)}
                    </a>
                  ) : (
                    <React.Fragment key={i}>{withHighlight(part, highlight)}</React.Fragment>
                  )
                )}
              </span>
            )}
            {bare ? (
              meta
            ) : (
              !timeInside && (
                <span className={kind === 'text' ? 'float-right ml-3 mt-1.5' : `flex items-center justify-end ${framed ? 'gap-2 px-2.5 pb-1 pt-1' : ''}`}>
                  {kind === 'location' && <span className="mr-auto text-[0.9rem] font-medium">{mine ? 'My location' : `${name}’s location`}</span>}
                  {meta}
                </span>
              )
            )}
          </div>
        </div>
        {canReply && (
          <button type="button" onClick={answer} aria-label="Reply" title="Reply" className="icon-button h-9 w-9 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:sr-only">
            <ReplyArrow size={18} />
          </button>
        )}
        {canReact && !message.pending && (
          // Fingers hold the message instead. The button stays for screen readers.
          <button
            type="button"
            onClick={() => (picking ? setPicking(null) : openPicker())}
            aria-label="React to message"
            aria-expanded={!!picking}
            className="icon-button h-9 w-9 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 aria-expanded:opacity-100 [@media(hover:none)]:sr-only"
          >
            <SmilePlus size={18} />
          </button>
        )}
      </div>

      {picking && (
        <div
          data-message
          className={`pop-in absolute flex items-center rounded-full border border-line bg-surface p-1 shadow-lg ${
            picking === 'above' ? 'bottom-full mb-1.5 origin-bottom' : 'top-full mt-1.5 origin-top'
          }`}
        >
          {REACTIONS.map((emoji, i) => (
            <button
              key={emoji}
              type="button"
              onClick={() => react(emoji)}
              aria-label={`React with ${emoji}`}
              aria-pressed={emoji === myReaction}
              style={{ animationDelay: `${i * 28}ms` }}
              className="reaction group/r h-11 w-10 rounded-full text-[1.4rem] aria-pressed:bg-soft"
            >
              <span className="block transition-transform duration-300 ease-spring group-active/r:scale-90 [@media(hover:hover)]:group-hover/r:-translate-y-1 [@media(hover:hover)]:group-hover/r:scale-125">{emoji}</span>
            </button>
          ))}
          {kind === 'text' && (
            <button
              type="button"
              className="icon-button ml-0.5 h-11 w-10"
              aria-label="Copy message"
              title="Copy message"
              onClick={() => {
                navigator.clipboard?.writeText(text).catch(() => undefined);
                setPicking(null);
              }}
            >
              <Copy size={18} />
            </button>
          )}
        </div>
      )}

      {Object.keys(counts).length > 0 && (
        <div ref={chipsRef} data-message className={`pulled relative z-[1] flex gap-1 ${bare ? 'mt-1' : '-mt-1.5 px-2'}`}>
          {Object.entries(counts).map(([emoji, count]) => (
            <button
              key={emoji}
              type="button"
              disabled={!canReact}
              onClick={() => react(emoji)}
              aria-label={`${emoji} ${count}${emoji === myReaction ? ', remove your reaction' : ''}`}
              className={`pop-in rounded-full border bg-surface px-2 py-0.5 text-sm shadow-sm ${emoji === myReaction ? 'border-link' : 'border-line'}`}
            >
              {emoji}
              {count > 1 && <span className="ml-1 text-xs tabular-nums">{count}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default memo(MessageBubble);
