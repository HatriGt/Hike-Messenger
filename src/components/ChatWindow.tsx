import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  Palette,
  Search,
  Send,
  Smile,
  Sticker as StickerIcon,
  WifiOff,
  X,
} from 'lucide-react';
import { useIsTyping } from '../hooks/useLive';
import { markRead as saveRead, sendMessage, setReaction, setTheme, setTyping } from '../services/chat';
import { stickerText, type StickerId } from '../stickers';
import type { Contact, Message, Room, ThemeName } from '../types';
import { formatDay, formatPresence, isActive, isSameDay, motionOk, NUDGE, searchableText } from '../utils';
import Avatar from './Avatar';
import ExpressionPanel, { type PanelTab } from './ExpressionPanel';
import MessageBubble from './MessageBubble';
import { NudgeIcon } from './Nudge';
import Sticker from './Sticker';

const THEMES: { name: ThemeName; label: string; color: string }[] = [
  { name: 'sky', label: 'Sky', color: '#1a73e8' },
  { name: 'mint', label: 'Mint', color: '#0b7a5c' },
  { name: 'sunset', label: 'Sunset', color: '#c2410c' },
  { name: 'grape', label: 'Grape', color: '#7c3aed' },
];

/** The longest pause, in milliseconds, between the two taps of a nudge. */
const DOUBLE_TAP = 500;

/** Unsent text per chat, kept while the app is open. */
const drafts = new Map<string, string>();

interface ChatWindowProps {
  myUid: string;
  contact: Contact;
  messages: Message[];
  room: Room;
  online: boolean;
  hasOlder: boolean;
  onLoadOlder: () => Promise<void>;
  onBack: () => void;
  now: Date;
  dark: boolean;
  /** Changes each time this contact nudges us. */
  nudgeId: string | null;
}

const ChatWindow: React.FC<ChatWindowProps> = ({
  myUid,
  contact,
  messages,
  room,
  online,
  hasOlder,
  onLoadOlder,
  onBack,
  now,
  dark,
  nudgeId,
}) => {
  const draftKey = `${myUid}_${contact.id}`;
  const [text, setText] = useState(() => drafts.get(draftKey) ?? '');
  const [panel, setPanel] = useState<PanelTab | null>(null);
  const [showThemes, setShowThemes] = useState(false);
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [atBottom, setAtBottom] = useState(true);
  const [missed, setMissed] = useState(false);
  const windowRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** Messages already here when the chat opened. Only later ones animate in. */
  const [opened] = useState(() => new Set(messages.map((m) => m.id)));
  const lastTap = useRef(0);
  const typingSentAt = useRef(0);
  const marking = useRef(new Set<string>());
  const typing = useIsTyping(room.typing[contact.id]);

  const term = searching ? search.trim() : '';
  const visible = useMemo(
    () => (term ? messages.filter((m) => searchableText(m.text).includes(term.toLowerCase())) : messages),
    [messages, term],
  );
  const last = messages[messages.length - 1];

  // Mark as read only while the chat is actually on screen.
  useEffect(() => {
    const inFlight = marking.current;
    const markRead = () => {
      if (document.visibilityState !== 'visible') return;
      const unread = messages.filter((m) => m.recipientUid === myUid && !m.read && !inFlight.has(m.id));
      if (!unread.length) return;
      unread.forEach((m) => inFlight.add(m.id));
      saveRead(unread)
        .catch((e) => console.error('Could not mark messages as read:', e))
        .finally(() => unread.forEach((m) => inFlight.delete(m.id)));
    };
    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [messages, myUid]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const area = scrollRef.current;
    area?.scrollTo({ top: area.scrollHeight, behavior });
    setMissed(false);
  }, []);

  /** Jumps to the end, then glides the messages up from where they were. */
  const glideToBottom = useCallback(() => {
    const area = scrollRef.current;
    if (!area) return;
    const before = area.scrollTop;
    scrollToBottom();
    const moved = Math.min(area.scrollTop - before, 300);
    if (moved > 0 && motionOk()) {
      listRef.current?.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], {
        duration: 320,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
    }
  }, [scrollToBottom]);

  // Follow new messages, unless the reader has scrolled up to older ones.
  const follow = useRef(true);
  const lastId = useRef<string>();
  useLayoutEffect(() => {
    // Receipts also update the last message. Only a new one should move the view.
    if (!last || last.id === lastId.current) return;
    const opening = !lastId.current;
    lastId.current = last.id;
    // A nudge shows at once, in place. Its own poke is the movement.
    if (opening || (last.text === NUDGE && (follow.current || last.uid === myUid))) scrollToBottom();
    else if (follow.current || last.uid === myUid) glideToBottom();
    else setMissed(true);
  }, [last, myUid, scrollToBottom, glideToBottom]);
  useLayoutEffect(() => {
    if (follow.current) glideToBottom();
  }, [typing, room.reactions, term, online, glideToBottom]);

  // Keep the same message in view when older ones are added above it.
  const firstId = messages[0]?.id;
  const heightBefore = useRef(0);
  useLayoutEffect(() => {
    const area = scrollRef.current;
    if (area && heightBefore.current) {
      area.scrollTop += area.scrollHeight - heightBefore.current;
      heightBefore.current = 0;
    }
  }, [firstId]);

  const handleScroll = () => {
    const area = scrollRef.current;
    const list = listRef.current;
    if (!area || !list) return;
    // scrollHeight grows while the list glides, but offsets ignore the movement.
    const near = list.offsetTop + list.offsetHeight - area.scrollTop - area.clientHeight < 80;
    follow.current = near;
    setAtBottom(near);
    if (near) setMissed(false);
  };

  useEffect(() => {
    if (!nudgeId) return;
    navigator.vibrate?.(200);
    if (!motionOk()) return;
    windowRef.current?.animate(
      [0, -10, 9, -7, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 450, easing: 'ease-out' },
    );
  }, [nudgeId]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    // scrollHeight leaves out the border.
    const height = input.scrollHeight + input.offsetHeight - input.clientHeight;
    input.style.height = `${Math.min(height, 140)}px`;
    input.style.overflowY = height > 140 ? 'auto' : 'hidden';
  }, [text]);

  useEffect(() => {
    if (!panel) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-panel]')) setPanel(null);
    };
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setPanel(null);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [panel]);

  const stopTyping = useCallback(() => {
    if (!typingSentAt.current) return;
    typingSentAt.current = 0;
    setTyping(contact.id, false);
  }, [contact.id]);

  useEffect(() => stopTyping, [stopTyping]);

  const updateText = (value: string) => {
    setText(value);
    drafts.set(draftKey, value);
    if (!value.trim()) stopTyping();
    else if (Date.now() - typingSentAt.current > 3000) {
      typingSentAt.current = Date.now();
      setTyping(contact.id, true);
    }
  };

  const send = async (body: string) => {
    setError('');
    try {
      await sendMessage(body, contact);
      return true;
    } catch (e) {
      console.error('Could not send message:', e);
      setError('Your message wasn’t sent. Try again.');
      return false;
    }
  };

  const handleSend = async () => {
    const body = text.trim();
    if (!body || !online) return;
    updateText('');
    setPanel(null);
    inputRef.current?.focus();
    if (!(await send(body))) {
      // Put the text back, unless they have started typing something new.
      setText((current) => current || body);
      if (!drafts.get(draftKey)) drafts.set(draftKey, body);
    }
  };

  const togglePanel = (tab: PanelTab) => setPanel((open) => (open === tab ? null : tab));

  const toggleSearch = () => {
    setSearch('');
    setSearching(!searching);
  };
  useEffect(() => {
    if (searching) searchRef.current?.focus();
  }, [searching]);

  const handleSticker = (id: StickerId) => {
    if (!online) return;
    setPanel(null);
    send(stickerText(id));
  };

  const handleNudge = () => {
    if (!online) return;
    navigator.vibrate?.(25);
    send(NUDGE);
  };

  const handleReact = useCallback(
    (messageId: string, emoji: string | null) => {
      setReaction(contact.id, messageId, emoji).catch((e) => {
        console.error('Could not save reaction:', e);
        setError('Your reaction wasn’t saved. Try again.');
      });
    },
    [contact.id],
  );

  /** With a mouse, a double click on words selects them. */
  const selectsText = (e: React.MouseEvent) =>
    !!(e.target as HTMLElement).closest('[data-words]') && (e.nativeEvent as PointerEvent).pointerType !== 'touch';

  // Every second tap in a row sends a nudge.
  const handleAreaClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a') || selectsText(e)) return;
    if (e.timeStamp - lastTap.current < DOUBLE_TAP) {
      lastTap.current = 0;
      handleNudge();
    } else lastTap.current = e.timeStamp;
  };

  const presence = formatPresence(contact, now);

  return (
    <section
      ref={windowRef}
      aria-label={`Chat with ${contact.displayName}`}
      data-theme={room.theme}
      className="chat-theme chat-enter flex min-w-0 flex-1 flex-col bg-surface"
    >
      <header className="flex items-center gap-3 border-b border-line px-3 py-3 md:px-5">
        <button type="button" onClick={onBack} className="icon-button md:hidden" aria-label="Back to chats">
          <ArrowLeft size={22} />
        </button>
        <Avatar
          name={contact.displayName}
          photoURL={contact.photoURL}
          active={isActive(contact, now)}
          className="h-11 w-11 text-base"
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold leading-tight">{contact.displayName}</h2>
          <p className={`h-5 truncate text-sm ${typing ? 'text-link' : 'text-muted'}`} aria-live="polite">
            {typing ? 'Typing…' : presence}
          </p>
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={() => setShowThemes(!showThemes)}
          aria-expanded={showThemes}
          aria-label="Chat theme"
          title="Chat theme"
        >
          <Palette size={20} />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={toggleSearch}
          aria-expanded={searching}
          aria-label={searching ? 'Close search' : 'Search messages'}
          title={searching ? 'Close search' : 'Search messages'}
        >
          {searching ? <X size={20} /> : <Search size={20} />}
        </button>
      </header>

      <div className="collapse-row" data-open={showThemes}>
        <div>
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
            <span className="mr-2 text-sm text-muted">Theme for both of you</span>
            {THEMES.map(({ name, label, color }) => (
              <button
                key={name}
                type="button"
                aria-pressed={room.theme === name}
                onClick={() =>
                  setTheme(contact.id, name).catch(() => setError('The theme wasn’t saved. Try again.'))
                }
                className="flex min-h-10 items-center gap-2 rounded-full border border-line py-1 pl-1.5 pr-3 text-sm transition duration-200 ease-out-expo hover:bg-soft active:scale-95 aria-pressed:border-link aria-pressed:bg-soft"
              >
                <span className="h-6 w-6 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="collapse-row" data-open={searching}>
        <div>
          <div className="flex items-center gap-3 border-b border-line px-5 py-3">
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && toggleSearch()}
              placeholder="Search this chat"
              aria-label="Search this chat"
              className="field rounded-full py-2"
            />
            {term && (
              <span className="shrink-0 text-sm tabular-nums text-muted" role="status">
                {visible.length} found
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="chat-canvas doodles relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onClick={handleAreaClick}
          onMouseDown={(e) => {
            // Quick taps would otherwise select the text next to them.
            if (e.detail > 1 && !(e.target as HTMLElement).closest('[data-words]')) e.preventDefault();
          }}
          className="relative h-full touch-manipulation overflow-y-auto overflow-x-hidden px-4 py-4 md:px-6"
        >
          <div ref={listRef} className={messages.length ? undefined : 'h-full'}>
            {hasOlder && (
              <div className="mb-4 text-center">
                <button
                  type="button"
                  className="quiet-button text-sm"
                  onClick={() => {
                    heightBefore.current = scrollRef.current?.scrollHeight ?? 0;
                    onLoadOlder().catch(() => setError('Older messages didn’t load. Try again.'));
                  }}
                >
                  Load older messages
                </button>
              </div>
            )}
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-muted">
                <Sticker id="hi" play className="h-40 w-40" />
                <p>
                  This is the start of your chat with {contact.displayName}.
                  <br />
                  Double-tap here to send a nudge.
                </p>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => handleSticker('hi')}
                  disabled={!online}
                >
                  Send a wave
                </button>
              </div>
            )}
            {visible.map((message, i) => {
              const previous = visible[i - 1];
              const next = visible[i + 1];
              const newDay = !previous || !isSameDay(previous.createdAt, message.createdAt);
              return (
                <React.Fragment key={message.id}>
                  {newDay && (
                    <p className="pointer-events-none sticky top-0 z-[5] my-4 text-center">
                      <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted shadow-sm">
                        {formatDay(message.createdAt, now)}
                      </span>
                    </p>
                  )}
                  <MessageBubble
                    canReact={online}
                    message={message}
                    mine={message.uid === myUid}
                    grouped={!newDay && previous?.uid === message.uid}
                    tail={next?.uid !== message.uid || !isSameDay(next.createdAt, message.createdAt)}
                    fresh={!opened.has(message.id)}
                    myUid={myUid}
                    reactions={room.reactions[message.id]}
                    highlight={term}
                    onReact={handleReact}
                  />
                </React.Fragment>
              );
            })}
            {typing && !term && (
              <div
                className="pop-in mt-4 inline-flex origin-bottom-left gap-1 rounded-2xl rounded-bl-md bg-surface px-4 py-3.5 shadow-sm"
                aria-hidden
              >
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="typing-dot h-2 w-2 rounded-full bg-muted"
                    style={{ animationDelay: `${dot * 150}ms` }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        {!atBottom && (
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="pop-in absolute bottom-4 right-4 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-medium shadow-lg"
            aria-label={missed ? undefined : 'Go to latest message'}
          >
            {missed && 'New messages'}
            <ArrowDown size={20} />
          </button>
        )}
      </div>

      <footer className="relative border-t border-line px-3 py-3 md:px-5">
        {!online && (
          <p role="status" className="mb-2 flex items-center justify-center gap-2 text-sm text-danger">
            <WifiOff size={16} />
            No connection to Hike. Reconnecting…
          </p>
        )}
        {error && (
          <p role="alert" className="mb-2 text-center text-sm font-medium text-danger">
            {error}
          </p>
        )}
        {panel && (
          <ExpressionPanel
            tab={panel}
            dark={dark}
            online={online}
            onTab={setPanel}
            onEmoji={(emoji) => updateText(text + emoji)}
            onSticker={handleSticker}
          />
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-end gap-1"
        >
          <button
            type="button"
            data-panel
            className="icon-button"
            onClick={() => togglePanel('emoji')}
            aria-expanded={panel === 'emoji'}
            aria-label="Add emoji"
            title="Add emoji"
          >
            <Smile size={22} />
          </button>
          <button
            type="button"
            className="icon-button nudge-button"
            onClick={handleNudge}
            disabled={!online}
            aria-label="Send a nudge"
            title="Send a nudge"
          >
            <NudgeIcon size={24} />
          </button>
          <div className="relative mx-1 flex min-w-0 flex-1">
            <textarea
              ref={inputRef}
              rows={1}
              value={text}
              maxLength={2000}
              onChange={(e) => updateText(e.target.value)}
              onBlur={stopTyping}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type a message"
              aria-label="Message"
              className="field min-w-0 flex-1 resize-none rounded-3xl py-2.5 pr-12"
            />
            <button
              type="button"
              data-panel
              className="icon-button absolute bottom-0 right-0.5"
              onClick={() => togglePanel('stickers')}
              aria-expanded={panel === 'stickers'}
              aria-label="Send a sticker"
              title="Send a sticker"
            >
              <StickerIcon size={21} />
            </button>
          </div>
          <button
            type="submit"
            className="primary-button h-11 min-h-0 w-11 shrink-0 bg-[var(--bubble)] p-0"
            disabled={!online || !text.trim()}
            aria-label="Send message"
          >
            <Send size={20} />
          </button>
        </form>
      </footer>
    </section>
  );
};

export default ChatWindow;
