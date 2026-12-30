import React, { memo, useEffect, useRef, useState } from 'react';
import { Ban, Check, CornerUpRight, MoreHorizontal, Reply as ReplyArrow, Star } from 'lucide-react';
import { burstFrom, emojisIn, STICKER_BITS } from '../burst';
import { isSticker } from '../stickers';
import { tap } from '../haptics';
import { isMovingEmoji, readGif } from '../services/gifs';
import type { Contact, Message, Status } from '../types';
import { colorFor, formatTime, isOnlyEmojis, isTouch, LINK, previewText } from '../utils';
import Avatar from './Avatar';
import MessageStatus from './MessageStatus';
import Nudge from './Nudge';
import { Document, Picture, PlaceCard } from './Attachment';
import { QuotedMessage } from './Quote';
import Sticker from './Sticker';
import VoiceNote from './VoiceNote';

/** How long a finger rests on a message, in milliseconds, before its menu opens. */
const HOLD = 380;
/** How far, in pixels, a message is pulled aside before letting go answers it. */
const PULL = 56;

export interface Place {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface MessageBubbleProps {
  message: Message;
  mine: boolean;
  /** How far my own message has got. */
  status?: Status;
  /** The previous message is from the same person, so sit close to it. */
  grouped: boolean;
  /** Last of a run from the same person. */
  tail: boolean;
  /** Shows when it was sent. Otherwise a message just after it does. */
  timed: boolean;
  /** Arrived while the chat was open, so it animates in. */
  fresh: boolean;
  myUid: string;
  highlight: string;
  /** Connected, and not looking at what a search found. */
  canOpen: boolean;
  /** Also false in a blocked chat. */
  canAnswer: boolean;
  /** Who wrote it, when that isn't clear from the chat: in groups. */
  author: Contact | null;
  starred: boolean;
  /** Its menu is open. */
  open: boolean;
  /** Null unless messages are being picked. */
  selected: boolean | null;
  onMenu: (messageId: string, at: Place) => void;
  onSelect: (messageId: string) => void;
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

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, mine, status, grouped, tail, timed, fresh, myUid, highlight, canOpen, canAnswer, author, starred, open, selected, onMenu, onSelect, onReact, onReply, onJump }) => {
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

  const react = (emoji: string) => onReact(message.id, emoji === myReaction ? null : emoji);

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

  const answer = () => onReply(message);
  const picking = selected !== null;
  const canReply = canAnswer && !picking && !message.pending && kind !== 'nudge' && kind !== 'deleted';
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
      if (e.pointerType !== 'mouse' && e.clientX > 24) pull.current = { x: e.clientX, y: e.clientY, by: 0, on: false };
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
      if (by >= PULL && now.by < PULL) tap();
      now.by = by;
      setPull(by / PULL);
    },
    onPointerUp: endPull,
    onPointerCancel: endPull,
  };

  const openMenu = () => {
    const body = bodyRef.current?.getBoundingClientRect();
    if (body) onMenu(message.id, { left: body.left, right: body.right, top: body.top, bottom: body.bottom });
  };

  /** A finger that opened the menu must not also open the photo or link under it. */
  const held = useRef(false);
  const letGo = () => {
    clearTimeout(hold.current?.timer);
    hold.current = null;
  };
  const holds = canOpen && !picking && !message.pending && {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      letGo();
      held.current = false;
      const timer = window.setTimeout(() => {
        held.current = true;
        tap();
        openMenu();
      }, HOLD);
      hold.current = { timer, x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 8) letGo();
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onContextMenu: (e: React.MouseEvent) => {
      if (isTouch()) return e.preventDefault();
      // The browser's own menu is still there for links and for words that are selected.
      if ((e.target as HTMLElement).closest('a') || getSelection()?.toString()) return;
      e.preventDefault();
      openMenu();
    },
  };
  useEffect(() => letGo, []);
  const ignoreHeld = (e: React.MouseEvent) => {
    if (!held.current) return;
    held.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const writer = author && !grouped && (
    <span className={`block truncate text-[0.8125rem] font-semibold leading-5 ${bare ? 'on-scene mb-1 rounded-full px-2.5' : framed ? 'px-2.5 pt-1' : ''}`} style={{ color: `color-mix(in srgb, ${colorFor(author.displayName)} 62%, var(--ink))` }}>
      {author.displayName}
    </span>
  );
  const passedOn = message.forwarded && (
    <span className={`flex items-center gap-1 text-[0.8125rem] italic leading-5 ${bare ? 'on-scene mb-1 rounded-full px-2.5 text-muted' : `${framed ? 'px-2.5 pt-0.5' : ''} ${mine ? 'text-white' : 'text-muted'}`}`}>
      <CornerUpRight size={14} aria-hidden /> Forwarded
    </span>
  );

  const meta = !timed && !starred && !message.edited ? null : (
    <span
      className={`inline-flex shrink-0 items-center gap-1 text-[0.785rem] tabular-nums ${
        bare ? 'on-scene rounded-full px-2 py-px text-muted' : mine || timeInside ? 'text-white' : 'text-muted'
      }`}
    >
      {starred && <Star size={12} fill="currentColor" aria-label="Starred" />}
      {message.edited && <span>Edited</span>}
      {timed && formatTime(message.createdAt)}
      {timed && mine && status && <MessageStatus status={status} />}
    </span>
  );

  return (
    <div
      ref={rootRef}
      {...pulls}
      data-id={message.id}
      data-picking={open ? '' : undefined}
      className={`message group relative flex flex-col ${mine ? 'items-end' : 'items-start'} ${author ? 'pl-10' : ''} ${picking ? 'choosing' : ''} ${selected ? 'chosen' : ''} ${grouped ? 'mt-1' : 'mt-3.5'}`}
    >
      {picking && !message.pending && (
        <button type="button" role="checkbox" aria-checked={!!selected} aria-label={`${author ? `${author.displayName}, ` : mine ? 'You, ' : ''}${previewText(message, myUid)}, ${formatTime(message.createdAt)}`} onClick={() => onSelect(message.id)} className="absolute -inset-x-2 -inset-y-0.5 z-[2] flex items-center rounded-xl px-2">
          <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-sm transition duration-200 ${selected ? 'border-accent bg-accent text-white' : 'border-muted bg-surface'}`}>
            {selected && <Check size={15} strokeWidth={3} className="pop-in" />}
          </span>
        </button>
      )}
      {author && tail && (
        <span className="author-face absolute bottom-0 left-0 flex transition-opacity duration-200">
          <Avatar name={author.displayName} photoURL={author.photoURL} className="h-8 w-8 text-xs" />
        </span>
      )}
      {canReply && (
        <span aria-hidden className="pull-hint">
          <ReplyArrow size={18} />
        </span>
      )}
      <div className={`pulled flex max-w-[85%] items-center gap-1 md:max-w-[70%] ${mine ? 'flex-row-reverse' : ''}`}>
        <div className={`flex min-w-0 flex-col ${mine ? 'items-end origin-bottom-right' : 'items-start origin-bottom-left'} ${fresh && kind !== 'nudge' ? (mine ? 'message-in message-out' : 'message-in') : ''}`}>
          {reply && <QuotedMessage reply={reply} myUid={myUid} tucked={!bare} onOpen={() => onJump(reply.id)} />}
          <div
            ref={bodyRef}
            {...holds}
            onClick={replay}
            onClickCapture={ignoreHeld}
            data-message
            data-words={bare || !text ? undefined : ''}
            className={`relative min-w-0 max-w-full transition-transform duration-200 ease-out-expo ${open ? 'scale-[1.03]' : ''} ${mine ? 'origin-bottom-right' : 'origin-bottom-left'} ${
              bare
                ? `flex flex-col ${mine ? 'items-end' : 'items-start'}`
                : `rounded-[1.25rem] shadow-sm ${framed ? 'p-[0.2rem]' : 'px-3.5 py-2'} ${mine ? `my-bubble text-white ${pointed ? 'rounded-br-md' : ''}` : `their-bubble ${pointed ? 'rounded-bl-md' : ''}`}`
            }`}
          >
            {writer}
            {passedOn}
            {kind === 'deleted' ? (
              <span className="flex items-center gap-1.5 text-[0.95rem] italic opacity-80">
                <Ban size={16} aria-hidden /> {previewText(message, myUid)}
              </span>
            ) : kind === 'nudge' ? (
              <Nudge mine={mine} play={fresh} />
            ) : kind === 'gif' ? (
              <GifImage text={text} />
            ) : kind === 'sticker' ? (
              isSticker(text) ? (
                <Sticker id={text} play={fresh} className="h-40 w-40" />
              ) : (
                <span className="on-scene mb-1 rounded-2xl px-4 py-3 text-sm">New sticker. Reload Hike to see it.</span>
              )
            ) : kind === 'location' ? (
              <PlaceCard text={text} />
            ) : file && kind === 'voice' ? (
              <VoiceNote id={message.id} file={file} wave={text} from={mine ? undefined : message.uid} sentAt={message.createdAt}>
                {meta}
              </VoiceNote>
            ) : file && kind === 'file' ? (
              <Document file={file} />
            ) : (
              file && (
                <Picture file={file} video={kind === 'video'}>
                  {timeInside ? meta : null}
                </Picture>
              )
            )}
            {(kind === 'text' || (file && text && kind !== 'voice')) && (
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
              !timeInside && kind !== 'voice' && (meta || kind === 'location') && (
                <span className={kind === 'text' ? 'float-right ml-3 mt-1.5' : `flex items-center justify-end ${framed ? 'gap-2 px-2.5 pb-1 pt-1' : ''}`}>
                  {kind === 'location' && <span className="mr-auto text-[0.9rem] font-medium">{mine ? 'My location' : 'Their location'}</span>}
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
        {canOpen && !picking && !message.pending && (
          // Fingers hold the message instead. The button stays for screen readers.
          <button
            type="button"
            onClick={openMenu}
            aria-label="React and more"
            title="React and more"
            aria-haspopup="menu"
            aria-expanded={open}
            className="icon-button h-9 w-9 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 aria-expanded:opacity-100 [@media(hover:none)]:sr-only"
          >
            <MoreHorizontal size={19} />
          </button>
        )}
      </div>

      {Object.keys(counts).length > 0 && (
        <div ref={chipsRef} data-message className={`pulled relative z-[1] flex gap-1 ${bare ? 'mt-1' : '-mt-1.5 px-2'}`}>
          {Object.entries(counts).map(([emoji, count]) => (
            <button
              key={emoji}
              type="button"
              disabled={!canAnswer}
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
