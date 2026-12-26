import React, { memo, useEffect, useRef, useState } from 'react';
import { SmilePlus } from 'lucide-react';
import NudgeReceiveIcon from '../media/images/NudgeReceive.svg';
import NudgeSendIcon from '../media/images/NudgeSend.svg';
import { stickerIn } from '../stickers';
import type { Message } from '../types';
import { formatTime, isOnlyEmojis, NUDGE } from '../utils';
import MessageStatus from './MessageStatus';
import Sticker from './Sticker';

const REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🔥'];
const LINK = /(https?:\/\/[^\s<>"]+[^\s<>".,!?;:)\]}'])/g;

interface MessageBubbleProps {
  message: Message;
  mine: boolean;
  /** The previous message is from the same person, so sit close to it. */
  grouped: boolean;
  /** Last of a run from the same person. */
  tail: boolean;
  /** Arrived while the chat was open, so it animates in. */
  fresh: boolean;
  myUid: string;
  reactions?: Record<string, string>;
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

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  mine,
  grouped,
  tail,
  fresh,
  myUid,
  reactions,
  highlight,
  canReact,
  onReact,
}) => {
  /** Where the reaction picker opens, or null while it is closed. */
  const [picking, setPicking] = useState<'above' | 'below' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const nudge = message.text === NUDGE;
  const sticker = stickerIn(message.text);
  const bare = nudge || !!sticker || isOnlyEmojis(message.text);
  const myReaction = reactions?.[myUid];
  const counts = Object.values(reactions ?? {}).reduce<Record<string, number>>((all, emoji) => {
    all[emoji] = (all[emoji] ?? 0) + 1;
    return all;
  }, {});

  const react = (emoji: string) => {
    onReact(message.id, emoji === myReaction ? null : emoji);
    setPicking(null);
  };

  const togglePicker = (e: React.MouseEvent) => {
    const area = rootRef.current?.closest('.overflow-y-auto')?.getBoundingClientRect().top ?? 0;
    const top = e.currentTarget.getBoundingClientRect().top;
    setPicking(picking ? null : top - area < 90 ? 'below' : 'above');
  };

  useEffect(() => {
    if (!picking) return;
    const close = (e: MouseEvent) => !rootRef.current?.contains(e.target as Node) && setPicking(null);
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setPicking(null);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [picking]);

  const meta = (
    <span
      className={`inline-flex shrink-0 items-center gap-1 text-[0.7rem] tabular-nums ${
        mine && !bare ? 'text-white' : 'text-muted'
      }`}
    >
      {formatTime(message.createdAt)}
      {mine && <MessageStatus message={message} />}
    </span>
  );

  return (
    <div
      ref={rootRef}
      className={`group relative flex flex-col ${picking ? 'z-10' : ''} ${mine ? 'items-end' : 'items-start'} ${grouped ? 'mt-1' : 'mt-4'}`}
    >
      <div className={`flex max-w-[85%] items-center gap-1 md:max-w-[70%] ${mine ? 'flex-row-reverse' : ''}`}>
        <div
          data-message
          className={`min-w-0 ${fresh ? 'message-in' : ''} ${mine ? 'origin-bottom-right' : 'origin-bottom-left'} ${
            bare
              ? `flex flex-col ${mine ? 'items-end' : 'items-start'}`
              : mine
                ? `my-bubble rounded-[1.25rem] px-3.5 py-2 text-white ${tail ? 'rounded-br-md' : ''}`
                : `rounded-[1.25rem] bg-surface px-3.5 py-2 shadow-sm ${tail ? 'rounded-bl-md' : ''}`
          }`}
        >
          {sticker ? (
            <Sticker id={sticker.id} play={fresh} className="h-36 w-36" />
          ) : nudge ? (
            <img src={mine ? NudgeSendIcon : NudgeReceiveIcon} alt="Nudge" className="h-12 w-[4.5rem]" />
          ) : (
            <span
              className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${bare ? 'text-5xl leading-tight' : 'text-[0.95rem]'}`}
            >
              {message.text.split(LINK).map((part, i) =>
                i % 2 ? (
                  <a
                    key={i}
                    href={part}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    {withHighlight(part, highlight)}
                  </a>
                ) : (
                  <React.Fragment key={i}>{withHighlight(part, highlight)}</React.Fragment>
                ),
              )}
            </span>
          )}
          {bare ? meta : <span className="float-right ml-3 mt-1.5">{meta}</span>}
        </div>
        {canReact && !message.pending && (
          <button
            type="button"
            data-message
            onClick={togglePicker}
            aria-label="React to message"
            aria-expanded={!!picking}
            className="icon-button h-9 w-9 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 aria-expanded:opacity-100 [@media(hover:none)]:opacity-70"
          >
            <SmilePlus size={18} />
          </button>
        )}
      </div>

      {picking && (
        <div
          data-message
          className={`pop-in absolute flex rounded-full border border-line bg-surface p-1 shadow-lg ${
            picking === 'above' ? 'bottom-full mb-1 origin-bottom' : 'top-full mt-1 origin-top'
          }`}
        >
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => react(emoji)}
              aria-label={`React with ${emoji}`}
              aria-pressed={emoji === myReaction}
              className="h-10 w-10 rounded-full text-xl transition-transform duration-200 ease-out-expo hover:-translate-y-1 hover:scale-125 active:scale-95 aria-pressed:bg-soft"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {Object.keys(counts).length > 0 && (
        <div data-message className={`relative z-[1] flex gap-1 ${bare ? 'mt-1' : '-mt-1 px-2'}`}>
          {Object.entries(counts).map(([emoji, count]) => (
            <button
              key={emoji}
              type="button"
              disabled={!canReact}
              onClick={() => react(emoji)}
              aria-label={`${emoji} ${count}${emoji === myReaction ? ', remove your reaction' : ''}`}
              className={`pop-in rounded-full border bg-surface px-2 py-0.5 text-sm shadow-sm ${
                emoji === myReaction ? 'border-link' : 'border-line'
              }`}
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
