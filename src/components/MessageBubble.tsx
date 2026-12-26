import React, { memo, useEffect, useRef, useState } from 'react';
import { Copy, SmilePlus } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { isSticker } from '../stickers';
import { isMovingEmoji, readGif } from '../services/gifs';
import type { Message, Status } from '../types';
import { formatTime, isOnlyEmojis } from '../utils';
import MessageStatus from './MessageStatus';
import Nudge from './Nudge';
import Sticker from './Sticker';

const REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🔥'];
const LINK = /(https?:\/\/[^\s<>"]+[^\s<>".,!?;:)\]}'])/g;
/** How long a finger rests on a message, in milliseconds, before its reactions open. */
const HOLD = 380;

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
  onReact: (messageId: string, emoji: string | null) => void;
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

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, mine, status, grouped, tail, fresh, myUid, highlight, canReact, onReact }) => {
  /** Where the reaction picker opens, or null while it is closed. */
  const [picking, setPicking] = useState<'above' | 'below' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null);
  const { kind, text, reactions } = message;
  const emojiOnly = kind === 'text' && isOnlyEmojis(text);
  const bare = kind !== 'text' || emojiOnly;
  const myReaction = reactions[myUid];
  const counts = Object.values(reactions).reduce<Record<string, number>>((all, emoji) => {
    all[emoji] = (all[emoji] ?? 0) + 1;
    return all;
  }, {});

  const react = (emoji: string) => {
    onReact(message.id, emoji === myReaction ? null : emoji);
    setPicking(null);
  };

  const openPicker = () => {
    const root = rootRef.current;
    if (!root) return;
    const area = root.closest('.overflow-y-auto')?.getBoundingClientRect().top ?? 0;
    setPicking(root.getBoundingClientRect().top - area < 70 ? 'below' : 'above');
  };

  const letGo = () => {
    clearTimeout(hold.current?.timer);
    hold.current = null;
  };
  const holds = canReact && !message.pending && {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      letGo();
      const timer = window.setTimeout(() => {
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
        bare ? 'on-scene rounded-full px-2 py-px text-muted' : mine ? 'text-white' : 'text-muted'
      }`}
    >
      {formatTime(message.createdAt)}
      {mine && status && <MessageStatus status={status} />}
    </span>
  );

  return (
    <div
      ref={rootRef}
      data-picking={picking ? '' : undefined}
      className={`message group relative flex flex-col ${picking ? 'z-10' : ''} ${mine ? 'items-end' : 'items-start'} ${grouped ? 'mt-1' : 'mt-3.5'}`}
    >
      <div className={`flex max-w-[85%] items-center gap-1 md:max-w-[70%] ${mine ? 'flex-row-reverse' : ''}`}>
        <div
          {...holds}
          data-message
          data-words={bare ? undefined : ''}
          className={`min-w-0 transition-transform duration-200 ease-out-expo ${picking ? 'scale-[1.03]' : ''} ${fresh && kind !== 'nudge' ? (mine ? 'message-in message-out' : 'message-in') : ''} ${mine ? 'origin-bottom-right' : 'origin-bottom-left'} ${
            bare
              ? `flex flex-col ${mine ? 'items-end' : 'items-start'}`
              : mine
                ? `my-bubble rounded-[1.25rem] px-3.5 py-2 text-white shadow-sm ${tail ? 'rounded-br-md' : ''}`
                : `their-bubble rounded-[1.25rem] px-3.5 py-2 shadow-sm ${tail ? 'rounded-bl-md' : ''}`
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
          ) : (
            <span className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${emojiOnly ? 'text-5xl leading-tight' : 'text-[0.95rem]'}`}>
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
          {bare ? meta : <span className="float-right ml-3 mt-1.5">{meta}</span>}
        </div>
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
        <div data-message className={`relative z-[1] flex gap-1 ${bare ? 'mt-1' : '-mt-1.5 px-2'}`}>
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
