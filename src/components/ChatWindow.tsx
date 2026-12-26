import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Palette, Search, X } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useIsTyping } from '../hooks/useLive';
import { useNow } from '../hooks/useNow';
import { sendNudge, sendSticker, setReaction, setTheme } from '../services/chat';
import { EMPTY_CHAT, live, reportSeen, searchMessages } from '../services/live';
import { isNight } from '../themes';
import type { Contact, Message } from '../types';
import { formatPresence, isActive, motionOk } from '../utils';
import Avatar from './Avatar';
import Composer from './Composer';
import MessageList from './MessageList';
import ThemePicker from './ThemePicker';
import ThemeScene from './ThemeScene';

const Title: React.FC<{ contact: Contact; typingAt: number }> = ({ contact, typingAt }) => {
  const now = useNow();
  const typing = useIsTyping(typingAt);
  const line = typing ? 'Typing…' : formatPresence(contact, now) || (contact.username && `@${contact.username}`);
  return (
    <>
      <Avatar name={contact.displayName} photoURL={contact.photoURL} active={isActive(contact, now)} className="h-10 w-10 text-base" />
      <div className="min-w-0 flex-1 pl-1">
        <h2 className="truncate text-[1.0625rem] font-semibold leading-tight">{contact.displayName}</h2>
        <p className={`h-5 truncate text-sm ${typing ? 'text-link' : 'text-muted'}`} aria-live="polite">
          {line}
        </p>
      </div>
    </>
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
  const windowRef = useRef<HTMLElement>(null);
  const term = searching ? search.trim() : '';
  const results = useSearch(contactId, term);

  const closeSearch = useCallback(() => {
    setSearching(false);
    setSearch('');
  }, []);
  useBack(searching, closeSearch);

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
    if (!online) return;
    navigator.vibrate?.(25);
    setError('');
    sendNudge(contactId).catch(() => setError('Your nudge wasn’t sent. Try again.'));
  }, [contactId, online]);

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
            type="search"
            autoFocus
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
          <Title contact={contact} typingAt={chat.typingAt} />
        )}
        {results && (
          <span className="shrink-0 pl-2 text-sm tabular-nums text-muted" role="status">
            {results.length}
            <span className="sr-only"> found</span>
          </span>
        )}
        {!searching && (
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
          online={online}
          results={results}
          term={results ? term : ''}
          onNudge={handleNudge}
          onWave={() => sendSticker(contactId, 'hi').catch(() => setError('Your sticker wasn’t sent. Try again.'))}
          onReact={handleReact}
          onReply={setReplying}
          onError={setError}
        />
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
      </div>

      {showThemes && (
        <ThemePicker
          current={chat.theme}
          name={contact.displayName}
          onPick={(theme) => setTheme(contactId, theme).catch(() => setError('The theme wasn’t saved. Try again.'))}
          onClose={() => setShowThemes(false)}
        />
      )}
    </section>
  );
};

export default ChatWindow;
