import React, { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { useIsTyping } from '../hooks/useLive';
import { useNow } from '../hooks/useNow';
import { contactIn, statusOf, whatHappened } from '../services/chat';
import { onPhone } from '../motion';
import { live, loadOlder } from '../services/live';
import { picksFor, type StickerId } from '../stickers';
import type { Chat, Contact, Message } from '../types';
import { formatDay, isSameDay, motionOk } from '../utils';
import MessageBubble, { type Place } from './MessageBubble';
import Sticker from './Sticker';
import { PalPicture } from './StickerPal';

/** The longest pause, in milliseconds, between the two taps of a nudge. */
const DOUBLE_TAP = 500;
/** About a phone's screenful. The rest is drawn once the chat has slid in, so that opening it stays smooth. */
const FIRST = 14;

/** For the first message to someone. One that fits the time of day goes with them. */
const HELLOS: StickerId[] = ['hellohello-heythere', 'puphi', 'hiballoon', 'hellohello-whatsup', 'howsyou'];

/** Messages one person sends within this many milliseconds share one time, under the last of them. */
const SAME_MOMENT = 60_000;

/** The ids of the messages that leave their time to a later one. */
function withoutTime(messages: Message[]) {
  const ids = new Set<string>();
  let first: Message | undefined;
  let before: Message | undefined;
  for (const message of messages) {
    const together =
      first &&
      before &&
      message.kind !== 'system' &&
      before.kind !== 'system' &&
      message.uid === first.uid &&
      isSameDay(first.createdAt, message.createdAt) &&
      message.createdAt.getTime() - first.createdAt.getTime() < SAME_MOMENT;
    if (together && before) ids.add(before.id);
    else first = message;
    before = message;
  }
  return ids;
}

interface MessageListProps {
  myUid: string;
  contact: Contact;
  chat: Chat;
  online: boolean;
  /** The messages a search found, or null when not searching. */
  results: Message[] | null;
  term: string;
  /** The message whose menu is open. */
  menuFor: string | null;
  /** The ids of the messages picked so far, or null when not picking. */
  selected: ReadonlySet<string> | null;
  onMenu: (messageId: string, at: Place) => void;
  onSelect: (messageId: string) => void;
  /** A message to scroll to. */
  goTo: { id: string } | null;
  onNudge: () => void;
  onSticker: (id: StickerId) => void;
  onReact: (messageId: string, emoji: string | null) => void;
  onReply: (message: Message) => void;
  onError: (message: string) => void;
}

const MessageList: React.FC<MessageListProps> = ({ myUid, contact, chat, online, results, term, goTo, menuFor, selected, onMenu, onSelect, onNudge, onSticker, onReact, onReply, onError }) => {
  const { messages, hasOlder } = chat;
  const now = useNow();
  const contacts = live.use((state) => state.contacts);
  const starred = live.use((state) => state.starred);
  const writable = online && !chat.blocked;
  const typing = useIsTyping(chat.typingAt);
  const [atBottom, setAtBottom] = useState(true);
  const [missed, setMissed] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** Messages already here when the chat opened. Only later ones animate in. */
  const [opened] = useState(() => messages.reduce((newest, m) => (m.pending ? newest : Math.max(newest, m.seq)), 0));
  const lastTap = useRef(0);
  const [all, setAll] = useState(() => !!goTo || !onPhone() || !motionOk());
  useEffect(() => {
    if (all) return;
    const timer = setTimeout(() => startTransition(() => setAll(true)), 480);
    return () => clearTimeout(timer);
  }, [all]);
  const visible = results ?? (all ? messages : messages.slice(-FIRST));
  /** Where each day starts and ends. A day has its own box, so its label leaves with it. */
  const starts = visible.flatMap((m, i) => (i && isSameDay(visible[i - 1].createdAt, m.createdAt) ? [] : [i]));
  const days = starts.map((from, n) => [from, starts[n + 1] ?? visible.length] as const);
  const last = messages[messages.length - 1];
  const timeless = useMemo(() => withoutTime(messages), [messages]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const area = areaRef.current;
    area?.scrollTo({ top: area.scrollHeight, behavior });
    setMissed(false);
  }, []);

  /** Jumps to the end, then glides the messages up from where they were. */
  const glideToBottom = useCallback(() => {
    const area = areaRef.current;
    if (!area) return;
    const before = area.scrollTop;
    scrollToBottom();
    const moved = Math.min(area.scrollTop - before, 300);
    if (moved > 0 && motionOk()) {
      listRef.current?.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], {
        duration: 280,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
    }
  }, [scrollToBottom]);

  // Follow new messages, unless the reader has scrolled up to older ones.
  const follow = useRef(true);
  const lastId = useRef<string>();
  useLayoutEffect(() => {
    // A reaction also updates the last message. Only a new one should move the view.
    if (!last || last.id === lastId.current) return;
    const opening = !lastId.current;
    lastId.current = last.id;
    const wanted = follow.current || last.uid === myUid;
    // A nudge shows at once, in place. Its own poke is the movement.
    if (opening || (last.kind === 'nudge' && wanted)) scrollToBottom();
    else if (wanted) glideToBottom();
    else setMissed(true);
  }, [last, myUid, scrollToBottom, glideToBottom]);
  useLayoutEffect(() => {
    if (follow.current) glideToBottom();
  }, [typing, last?.reactions, glideToBottom]);
  useLayoutEffect(() => scrollToBottom(), [results, scrollToBottom]);

  // Stay at the end when the keyboard or the sticker panel takes some of the space, or a message above gets taller.
  useEffect(() => {
    const area = areaRef.current;
    const list = listRef.current;
    if (!area || !list) return;
    const watcher = new ResizeObserver(() => follow.current && scrollToBottom());
    watcher.observe(area);
    watcher.observe(list);
    return () => watcher.disconnect();
  }, [scrollToBottom]);

  // Older messages load by themselves near the top. The same message stays in view while they are added above it.
  const firstId = visible[0]?.id;
  const loading = useRef(false);
  const [stuck, setStuck] = useState(false);
  const heightBefore = useRef(0);
  const loadMore = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    setStuck(false);
    loadOlder(contact.id)
      .catch(() => {
        setStuck(true);
        onError('Older messages didn’t load. Try again.');
      })
      .finally(() => (loading.current = false));
  }, [contact.id, onError]);
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (area && heightBefore.current && !follow.current) area.scrollTop += area.scrollHeight - heightBefore.current;
  }, [firstId]);
  useLayoutEffect(() => {
    heightBefore.current = areaRef.current?.scrollHeight ?? 0;
  });
  const topRef = useRef<HTMLDivElement>(null);
  const canLoad = hasOlder && all && !results && !stuck;
  useEffect(() => {
    if (!canLoad || !topRef.current) return;
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), {
      root: areaRef.current,
      rootMargin: '400px 0px 0px',
    });
    watcher.observe(topRef.current);
    return () => watcher.disconnect();
  }, [canLoad, loadMore, firstId]);

  const jumpTo = useCallback(
    async (id: string) => {
      const find = () => listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
      try {
        while (!find() && live.get().chats?.[contact.id]?.hasOlder) {
          await loadOlder(contact.id);
          await new Promise((drawn) => setTimeout(drawn));
          if (!listRef.current) return;
        }
      } catch {
        return onError('That message didn’t load. Try again.');
      }
      const row = find();
      if (!row) return;
      follow.current = false;
      row.scrollIntoView({ block: 'center', behavior: motionOk() ? 'smooth' : 'auto' });
      row.classList.remove('jumped-to');
      row.getBoundingClientRect();
      row.classList.add('jumped-to');
    },
    [contact.id, onError]
  );

  useEffect(() => {
    if (goTo) jumpTo(goTo.id);
  }, [goTo, jumpTo]);

  const handleScroll = () => {
    const area = areaRef.current;
    const list = listRef.current;
    if (!area || !list) return;
    // scrollHeight grows while the list glides, but offsets ignore the movement.
    const near = list.offsetTop + list.offsetHeight - area.scrollTop - area.clientHeight < 80;
    follow.current = near;
    setAtBottom(near);
    if (near) setMissed(false);
  };

  /** With a mouse, a double click on words selects them. */
  const selectsText = (e: React.MouseEvent) =>
    !!(e.target as HTMLElement).closest('[data-words]') && (e.nativeEvent as PointerEvent).pointerType !== 'touch';

  // Every second tap in a row sends a nudge.
  const handleTap = (e: React.MouseEvent) => {
    if (selected || (e.target as HTMLElement).closest('button, a, [role=slider]') || selectsText(e)) return;
    if (e.timeStamp - lastTap.current < DOUBLE_TAP) {
      lastTap.current = 0;
      onNudge();
    } else lastTap.current = e.timeStamp;
  };

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={areaRef}
        onScroll={handleScroll}
        onClick={handleTap}
        onMouseDown={(e) => {
          // Quick taps would otherwise select the text next to them.
          if (e.detail > 1 && !(e.target as HTMLElement).closest('[data-words]')) e.preventDefault();
        }}
        className="relative h-full message-area overflow-y-auto overflow-x-hidden overscroll-contain px-3.5 pb-3 pt-[calc(var(--head)+0.75rem)] [overflow-anchor:none] md:px-6"
      >
        <div ref={listRef} data-list className={visible.length ? undefined : 'h-full'}>
          {hasOlder && !results && (
            <div ref={topRef} className="flex min-h-10 items-center justify-center pb-2">
              {stuck ? (
                <button type="button" className="quiet-button min-h-10 text-sm" onClick={loadMore}>
                  Load older messages
                </button>
              ) : (
                <span role="status" aria-label="Loading older messages" className="h-5 w-5 animate-spin rounded-full border-2 border-link border-t-transparent" />
              )}
            </div>
          )}
          {results && !results.length && (
            <p className="flex h-full items-center justify-center">
              <span className="on-scene rounded-full px-4 py-2 text-sm text-muted">No messages with “{term}”</span>
            </p>
          )}
          {!results && !messages.length && (
            <div className="flex min-h-full flex-col items-center justify-center">
              <PalPicture className="pop-in relative z-[1] -mb-3 h-32" />
              <div className="on-scene flex w-full max-w-[20rem] flex-col items-center rounded-3xl px-4 pb-4 pt-5 text-center">
                <p className="max-w-full font-semibold [overflow-wrap:anywhere]">Say it with a sticker</p>
                <p className="text-sm text-muted">Tap one to send it to {chat.group ? 'everyone' : contact.displayName}</p>
                <div className="mt-3 grid w-full grid-cols-3 gap-1">
                  {[...HELLOS, picksFor(now).stickers[0]].map((id, i) => (
                    <button
                      key={id}
                      type="button"
                      disabled={!writable}
                      onClick={() => onSticker(id)}
                      className="sticker-button pop-in flex justify-center rounded-2xl p-1 transition duration-200 ease-out-expo hover:scale-105 active:scale-90 disabled:opacity-60"
                      style={{ animationDelay: `${120 + i * 60}ms`, animationFillMode: 'backwards' }}
                    >
                      <Sticker id={id} className="w-full max-w-[5.5rem]" />
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[0.8125rem] text-muted">Or type a word like “hello” to see stickers for it</p>
              </div>
            </div>
          )}
          {days.map(([from, to]) => (
            <div key={visible[from].createdAt.toDateString()}>
              <p className="pointer-events-none sticky -top-1.5 z-[5] my-3 text-center">
                <span className="on-scene rounded-full px-3 py-1 text-xs font-medium text-muted shadow-sm">
                  {formatDay(visible[from].createdAt, now)}
                </span>
              </p>
              {visible.slice(from, to).map((message, n) => {
                const i = from + n;
                const previous = visible[i - 1];
                const next = visible[i + 1];
                const mine = message.uid === myUid;
                return (
                  <React.Fragment key={message.id}>
                    {message.kind === 'system' ? (
                      <p data-id={message.id} className="message my-2.5 px-6 text-center">
                        <span className="on-scene inline-block rounded-2xl px-3 py-1 text-[0.8125rem] leading-[1.125rem] text-muted [overflow-wrap:anywhere]">{whatHappened(message.text, message.uid)}</span>
                      </p>
                    ) : (
                    <MessageBubble
                      canOpen={online && !results}
                      canAnswer={writable && !results}
                      author={chat.group && !mine ? contactIn({ contacts, found: {} }, message.uid) : null}
                      starred={starred.has(message.id)}
                      open={menuFor === message.id}
                      selected={selected && selected.has(message.id)}
                      onMenu={onMenu}
                      onSelect={onSelect}
                      message={message}
                      mine={mine}
                      status={mine ? statusOf(message, chat) : undefined}
                      grouped={n > 0 && previous?.uid === message.uid && previous.kind !== 'system'}
                      tail={next?.uid !== message.uid || next.kind === 'system' || !isSameDay(next.createdAt, message.createdAt)}
                      timed={!!results || !timeless.has(message.id)}
                      fresh={message.seq > opened}
                      myUid={myUid}
                      highlight={term}
                      onReact={onReact}
                      onReply={onReply}
                      onJump={jumpTo}
                    />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          ))}
          {typing && !results && (
            <div className="their-bubble pop-in mt-3 inline-flex origin-bottom-left gap-1 rounded-2xl rounded-bl-md px-4 py-3.5 shadow-sm" aria-hidden>
              {[0, 1, 2].map((dot) => (
                <span key={dot} className="typing-dot h-2 w-2 rounded-full bg-muted" style={{ animationDelay: `${dot * 150}ms` }} />
              ))}
            </div>
          )}
        </div>
      </div>
      {!atBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom('smooth')}
          className="pop-in absolute bottom-2 right-3 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-medium shadow-lg"
          aria-label={missed ? undefined : 'Go to latest message'}
        >
          {missed && 'New messages'}
          <ArrowDown size={20} />
        </button>
      )}
    </div>
  );
};

export default MessageList;
