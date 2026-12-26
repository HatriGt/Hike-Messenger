import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Palette, Search, X } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useIsTyping } from '../hooks/useLive';
import { useNow } from '../hooks/useNow';
import { movePage, onPhone } from '../motion';
import { changeSettings, isBlockedError, sendNudge, sendSticker, setReaction, setTheme } from '../services/chat';
import { EMPTY_CHAT, live, reportSeen, searchMessages } from '../services/live';
import { isNight } from '../themes';
import type { Contact, Message } from '../types';
import { formatPresence, isActive, motionOk } from '../utils';
import Avatar from './Avatar';
import Composer from './Composer';
import ContactPage from './ContactPage';
import MessageList from './MessageList';
import ThemePicker from './ThemePicker';
import ThemeScene from './ThemeScene';

/** Who this chat is with. Opens their page. */
const Title: React.FC<{ contact: Contact; typingAt: number; blocked: boolean; onOpen: () => void }> = ({ contact, typingAt, blocked, onOpen }) => {
  const now = useNow();
  const typing = useIsTyping(typingAt);
  const line = blocked ? 'Blocked' : typing ? 'Typing…' : formatPresence(contact, now) || (contact.username && `@${contact.username}`);
  return (
    <button type="button" onClick={onOpen} title={`About ${contact.displayName}`} className="flex min-h-[3.25rem] min-w-0 flex-1 items-center gap-1 rounded-2xl px-1 text-left transition duration-200 ease-out-expo hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] active:scale-[0.98]">
      <Avatar name={contact.displayName} photoURL={contact.photoURL} active={!blocked && isActive(contact, now)} className="h-10 w-10 text-base" />
      <span className="min-w-0 flex-1 pl-1">
        <span className="block truncate text-[1.0625rem] font-semibold leading-tight">{contact.displayName}</span>
        <span className={`block h-5 truncate text-sm ${typing ? 'text-link' : 'text-muted'}`} aria-live="polite">
          {line}
        </span>
      </span>
    </button>
  );
};

/** What a search found, or null when nothing is being looked for. */
function useSearch(contactId: string, words: string) {
  const [results, setResults] = useState<Message[] | null>(null);
  useEffect(() => {
    if (!words) {
      setResults(null);
      return;
    }
    let current = true;
    const timer = setTimeout(
      () => searchMessages(contactId, words).then((found) => current && setResults(found), () => current && setResults([])),
      220
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [contactId, words]);
  return words ? results : null;
}

const beside = () => matchMedia('(min-width: 1280px)').matches;

interface ChatWindowProps {
  myUid: string;
  contact: Contact;
  online: boolean;
  dark: boolean;
  onBack: () => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ myUid, contact, online, dark, onBack }) => {
  const contactId = contact.id;
  const chat = live.use((state) => state.chats?.[contactId]) ?? EMPTY_CHAT;
  const [showThemes, setShowThemes] = useState(false);
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [replying, setReplying] = useState<Message | null>(null);
  const [showContact, setShowContact] = useState(false);
  /** A message to go to, from the person's page. */
  const [goTo, setGoTo] = useState<{ id: string } | null>(null);
  const windowRef = useRef<HTMLElement>(null);
  const term = searching ? search.trim() : '';
  const results = useSearch(contactId, term);

  const closeSearch = useCallback(() => {
    setSearching(false);
    setSearch('');
  }, []);
  useBack(searching, closeSearch);
  // Not autoFocus: coming from the person's page, the chat can't take the focus until that has closed.
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searching) searchRef.current?.focus();
  }, [searching]);

  const { blocked } = chat;
  const openContact = () => (onPhone() ? movePage('push', () => setShowContact(true), undefined, 'contact') : setShowContact((open) => !open));
  const closeContact = useCallback((then?: () => void) => {
    const change = () => {
      setShowContact(false);
      then?.();
    };
    if (onPhone()) movePage('pop', change, undefined, 'contact');
    else change();
  }, []);
  const leaveContact = useCallback(() => closeContact(), [closeContact]);
  /** On a wide screen the page sits next to the chat, so it can stay open. */
  const backToChat = (then: () => void) => (beside() ? then() : closeContact(then));

  // Nothing in a covered chat can be reached with the keyboard.
  useLayoutEffect(() => {
    if (windowRef.current) windowRef.current.inert = showContact && !beside();
  }, [showContact]);

  // Everything here counts as read, but only while the chat is actually on screen.
  const newest = chat.messages.reduce((seq, m) => (m.uid !== myUid ? Math.max(seq, m.seq) : seq), 0);
  const unread = newest > chat.myRead;
  useEffect(() => {
    if (!unread) return;
    const markRead = () => document.visibilityState === 'visible' && reportSeen(contactId, newest, true);
    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [contactId, newest, unread]);

  // Their nudge shakes the chat.
  const last = chat.messages[chat.messages.length - 1];
  const lastId = useRef(last?.id);
  useEffect(() => {
    if (!last || last.id === lastId.current) return;
    lastId.current = last.id;
    if (last.kind !== 'nudge' || last.uid === myUid) return;
    navigator.vibrate?.([60, 40, 60]);
    if (!motionOk()) return;
    windowRef.current?.animate(
      [0, -10, 9, -7, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 420, easing: 'ease-out' }
    );
  }, [last, myUid]);

  const handleNudge = useCallback(() => {
    if (!online || blocked) return;
    navigator.vibrate?.(25);
    setError('');
    sendNudge(contactId).catch((e) => setError(isBlockedError(e) ? `${contact.displayName} can’t get messages from you.` : 'Your nudge wasn’t sent. Try again.'));
  }, [contactId, contact.displayName, online, blocked]);

  const handleReact = useCallback(
    (messageId: string, emoji: string | null) => {
      setReaction(contactId, messageId, emoji).catch((e) => {
        console.error('Could not save reaction:', e);
        setError('Your reaction wasn’t saved. Try again.');
      });
    },
    [contactId]
  );

  return (
    <div className="relative isolate flex min-w-0 flex-1">
    <section
      ref={windowRef}
      aria-label={`Chat with ${contact.displayName}`}
      data-theme={chat.theme}
      className="chat-theme chat-enter relative flex min-w-0 flex-1 flex-col bg-surface"
    >
      <header className="glass-bar absolute inset-x-0 top-0 z-[7] flex h-[var(--head)] items-center gap-1 px-1.5 pt-[env(safe-area-inset-top)] md:px-4">
        <button type="button" onClick={onBack} className="icon-button md:hidden" aria-label="Back to chats">
          <ArrowLeft size={23} />
        </button>
        {searching ? (
          <input
            ref={searchRef}
            type="search"
            enterKeyHint="search"
            value={search}
            maxLength={100}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
            placeholder={`Search ${contact.displayName}`}
            aria-label="Search this chat"
            className="field pop-in min-w-0 flex-1 rounded-full py-2"
          />
        ) : (
          <Title contact={contact} typingAt={chat.typingAt} blocked={blocked} onOpen={openContact} />
        )}
        {results && (
          <span className="shrink-0 pl-2 text-sm tabular-nums text-muted" role="status">
            {results.length}
            <span className="sr-only"> found</span>
          </span>
        )}
        {!searching && !blocked && (
          <button type="button" className="icon-button" onClick={() => setShowThemes(true)} aria-label="Chat theme" title="Chat theme">
            <Palette size={21} />
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          onClick={() => (searching ? closeSearch() : setSearching(true))}
          aria-label={searching ? 'Close search' : 'Search messages'}
          title={searching ? 'Close search' : 'Search messages'}
        >
          {searching ? <X size={21} /> : <Search size={21} />}
        </button>
      </header>

      <div className="chat-canvas relative flex min-h-0 flex-1 flex-col">
        <ThemeScene key={chat.theme} theme={chat.theme} />
        <MessageList
          myUid={myUid}
          contact={contact}
          chat={chat}
          online={online && !blocked}
          goTo={goTo}
          results={results}
          term={results ? term : ''}
          onNudge={handleNudge}
          onWave={() => sendSticker(contactId, 'hi').catch(() => setError('Your sticker wasn’t sent. Try again.'))}
          onReact={handleReact}
          onReply={setReplying}
          onError={setError}
        />
        {blocked ? (
          <footer className="relative z-[6] flex shrink-0 items-center gap-3 border-t border-line bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            <p className="min-w-0 flex-1 text-sm text-muted">{error || `You blocked ${contact.displayName}.`}</p>
            <button type="button" className="quiet-button min-h-11" onClick={() => changeSettings(contactId, { blocked: false }).then(() => setError(''), () => setError('That didn’t work. Try again.'))}>
              Unblock
            </button>
          </footer>
        ) : (
        <Composer
          myUid={myUid}
          contactId={contactId}
          contactName={contact.displayName}
          online={online}
          dark={dark || isNight(chat.theme)}
          error={error}
          onError={setError}
          onNudge={handleNudge}
          replying={replying}
          onReplying={setReplying}
        />
        )}
      </div>
    </section>

      {showContact && (
        <ContactPage
          myUid={myUid}
          contact={contact}
          chat={chat}
          online={online}
          onClose={leaveContact}
          onSearch={() => backToChat(() => setSearching(true))}
          onTheme={() => setShowThemes(true)}
          onNudge={() => backToChat(handleNudge)}
          onShow={(id) =>
            backToChat(() => {
              closeSearch();
              setGoTo({ id });
            })
          }
          onDeleted={onBack}
        />
      )}

      {showThemes && (
        <ThemePicker
          current={chat.theme}
          name={contact.displayName}
          onPick={(theme) => setTheme(contactId, theme).catch(() => setError('The theme wasn’t saved. Try again.'))}
          onClose={() => setShowThemes(false)}
        />
      )}
    </div>
  );
};

export default ChatWindow;
