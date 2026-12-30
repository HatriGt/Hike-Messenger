import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckSquare, Copy, CornerUpRight, Info, Palette, Pencil, Phone, Reply as ReplyArrow, Search, Star, StarOff, Trash2, Video, X } from 'lucide-react';
import { bump, shake } from '../haptics';
import { useBack } from '../hooks/useBack';
import { useIsTyping } from '../hooks/useLive';
import { useNow } from '../hooks/useNow';
import { movePage, onPhone } from '../motion';
import { calls, startCall } from '../services/calls';
import { canEdit, canForward, canTakeBack, changeSettings, deleteMessage, firstNameOf, isBlockedError, nameOf, sendNudge, sendSticker, setReaction, setStar, setTheme } from '../services/chat';
import { EMPTY_CHAT, live, reportSeen, searchMessages } from '../services/live';
import { isNight } from '../themes';
import type { Chat, Contact, Message } from '../types';
import { formatPresence, isActive, motionOk } from '../utils';
import Avatar from './Avatar';
import Composer from './Composer';
import ContactPage from './ContactPage';
import Menu, { type MenuItem } from './Menu';
import type { Place } from './MessageBubble';
import { DeleteDialog, ForwardDialog, InfoDialog } from './MessageDialogs';
import MessageList from './MessageList';
import ThemePicker from './ThemePicker';
import ThemeScene from './ThemeScene';

/** Who this chat is with. Opens their page. */
const Title: React.FC<{ contact: Contact; chat: Chat; onOpen: () => void }> = ({ contact, chat, onOpen }) => {
  const { blocked, group } = chat;
  const now = useNow();
  const typing = useIsTyping(chat.typingAt);
  const members = group && [...group.members.map(({ id }) => firstNameOf(id)).filter((name) => name !== 'You').sort(), 'You'].join(', ');
  const line = blocked ? 'Blocked' : typing ? (group ? `${firstNameOf(chat.typingBy)} is typing…` : 'Typing…') : members ? members : formatPresence(contact, now) || (contact.username && `@${contact.username}`);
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

const REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🔥'];

const beside = () => matchMedia('(min-width: 1280px)').matches;

interface ChatWindowProps {
  myUid: string;
  contact: Contact;
  online: boolean;
  dark: boolean;
  /** A message to open the chat at. */
  start: { id: string } | null;
  onOpenChat: (id: string) => void;
  onBack: () => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ myUid, contact, online, dark, start, onOpenChat, onBack }) => {
  const contactId = contact.id;
  const chat = live.use((state) => state.chats?.[contactId]) ?? EMPTY_CHAT;
  const [showThemes, setShowThemes] = useState(false);
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [replying, setReplying] = useState<Message | null>(null);
  const [showContact, setShowContact] = useState(false);
  const [editing, setEditing] = useState<Message | null>(null);
  /** A message to go to, from the person's page or from outside the chat. */
  const [goTo, setGoTo] = useState(start);
  useEffect(() => {
    if (start) setGoTo(start);
  }, [start]);
  const [menu, setMenu] = useState<{ id: string; at: Place } | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string> | null>(null);
  const [asking, setAsking] = useState<{ about: 'delete' | 'forward' | 'info'; messages: Message[] } | null>(null);
  const starred = live.use((state) => state.starred);
  const known = calls.use((state) => state.known);
  const inCall = calls.use((state) => !!state.active);
  /** A call in this chat that I'm not in: one that rings for me, or a group's that goes on. */
  const ongoing = !inCall && Object.values(known).some((call) => call.chat === contactId);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(''), 2200);
    return () => clearTimeout(timer);
  }, [note]);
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

  // Opening a chat that was marked as unread is enough to unmark it.
  const [flagged] = useState(chat.flagged);
  useEffect(() => {
    if (flagged) changeSettings(contactId, { flagged: false }).catch(() => undefined);
  }, [flagged, contactId]);

  // Their nudge shakes the chat.
  const last = chat.messages[chat.messages.length - 1];
  const lastId = useRef(last?.id);
  useEffect(() => {
    if (!last || last.id === lastId.current) return;
    lastId.current = last.id;
    if (last.kind !== 'nudge' || last.uid === myUid) return;
    shake();
    if (!motionOk()) return;
    windowRef.current?.animate(
      [0, -10, 9, -7, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 420, easing: 'ease-out' }
    );
  }, [last, myUid]);

  const handleNudge = useCallback(() => {
    if (!online || blocked) return;
    bump();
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

  // ---- What can be done with messages
  const startReply = useCallback((message: Message | null) => {
    setEditing(null);
    setReplying(message);
  }, []);
  const openMenu = useCallback((id: string, at: Place) => setMenu({ id, at }), []);
  const closeMenu = useCallback(() => setMenu(null), []);
  const stopPicking = useCallback(() => setSelected(null), []);
  useBack(!!selected, stopPicking);
  const toggleSelected = useCallback(
    (id: string) =>
      setSelected((before) => {
        const next = new Set(before);
        if (!next.delete(id)) next.add(id);
        return next.size ? next : null;
      }),
    []
  );
  const picked = selected ? chat.messages.filter((m) => selected.has(m.id)) : [];
  const nobody = selected && !picked.length;
  useEffect(() => {
    if (nobody) setSelected(null);
  }, [nobody]);
  // Escape stops picking, unless something on top of the chat takes it.
  useEffect(() => {
    if (!selected || asking) return;
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && stopPicking();
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [selected, asking, stopPicking]);

  const star = (messages: Message[], on: boolean) => {
    setNote(on ? 'Starred' : 'Star removed');
    Promise.all(messages.filter(({ id }) => starred.has(id) !== on).map(({ id }) => setStar(id, on))).catch(() => setError('That wasn’t saved. Try again.'));
  };
  const copy = (messages: Message[]) => {
    const words = messages.length === 1 ? messages[0].text : messages.map((m) => `${nameOf(m.uid)}: ${m.text}`).join('\n');
    navigator.clipboard?.writeText(words).then(() => setNote('Copied'), () => setError('That couldn’t be copied.'));
  };
  const hasWords = ({ kind, text }: Message) => !!text && ['text', 'photo', 'video', 'file'].includes(kind);
  const remove = (messages: Message[], everyone: boolean) => {
    setAsking(null);
    setSelected(null);
    Promise.all(messages.map(({ id }) => deleteMessage(id, everyone))).catch(() => setError(messages.length > 1 ? 'Some messages weren’t deleted. Try again.' : 'The message wasn’t deleted. Try again.'));
  };
  const held = menu && chat.messages.find(({ id }) => id === menu.id);
  const itemsFor = (message: Message): MenuItem[] => {
    const live = message.kind !== 'deleted';
    const isStarred = starred.has(message.id);
    const items: (MenuItem | false)[] = [
      live && !blocked && message.kind !== 'nudge' && { label: 'Reply', Icon: ReplyArrow, run: () => startReply(message) },
      hasWords(message) && { label: 'Copy', Icon: Copy, run: () => copy([message]) },
      !blocked &&
        canEdit(message) && {
          label: 'Edit',
          Icon: Pencil,
          run: () => {
            setReplying(null);
            setEditing(message);
          },
        },
      canForward(message) && { label: 'Forward', Icon: CornerUpRight, run: () => setAsking({ about: 'forward', messages: [message] }) },
      live && message.kind !== 'nudge' && { label: isStarred ? 'Remove star' : 'Star', Icon: isStarred ? StarOff : Star, run: () => star([message], !isStarred) },
      live && !!chat.group && message.uid === myUid && { label: 'Info', Icon: Info, run: () => setAsking({ about: 'info', messages: [message] }) },
      { label: 'Select', Icon: CheckSquare, run: () => setSelected(new Set([message.id])) },
      { label: 'Delete', Icon: Trash2, danger: true, run: () => setAsking({ about: 'delete', messages: [message] }) },
    ];
    return items.filter((item): item is MenuItem => !!item);
  };
  const allStarred = picked.length > 0 && picked.every(({ id }) => starred.has(id));
  const starrable = picked.filter(({ kind }) => kind !== 'deleted' && kind !== 'nudge');
  const pickedButton = (label: string, icon: React.ReactNode, disabled: boolean, run: () => void) => (
    <button type="button" className="icon-button disabled:opacity-40" disabled={disabled} onClick={run} aria-label={label} title={label}>
      {icon}
    </button>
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
        {selected ? (
          <div className="fade-in flex min-w-0 flex-1 items-center" role="toolbar" aria-label="Picked messages">
            {pickedButton('Stop picking', <X size={23} />, false, stopPicking)}
            <span className="min-w-0 flex-1 truncate pl-1 text-lg font-semibold tabular-nums" role="status">
              {picked.length}
              <span className="sr-only"> picked</span>
            </span>
            {pickedButton('Copy', <Copy size={20} />, !picked.length || !picked.every(hasWords), () => (copy(picked), stopPicking()))}
            {pickedButton(allStarred ? 'Remove star' : 'Star', allStarred ? <StarOff size={21} /> : <Star size={21} />, !starrable.length, () => (star(starrable, !allStarred), stopPicking()))}
            {pickedButton('Forward', <CornerUpRight size={22} />, !picked.length || !picked.every(canForward), () => setAsking({ about: 'forward', messages: picked }))}
            {pickedButton('Delete', <Trash2 size={21} />, !picked.length, () => setAsking({ about: 'delete', messages: picked }))}
          </div>
        ) : (
        <>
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
          <Title contact={contact} chat={chat} onOpen={openContact} />
        )}
        {results && (
          <span className="shrink-0 pl-2 text-sm tabular-nums text-muted" role="status">
            {results.length}
            <span className="sr-only"> found</span>
          </span>
        )}
        {!searching && !blocked && ongoing && (
          <button type="button" className="pick-up pop-in mr-1 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-white transition duration-200 ease-spring active:scale-95" onClick={() => startCall(contactId, false)}>
            <Phone size={15} /> Join
          </button>
        )}
        {!searching && !blocked && !ongoing && (
          <>
            <button type="button" className="icon-button" disabled={!online || inCall} onClick={() => startCall(contactId, false)} aria-label="Voice call" title="Voice call">
              <Phone size={20} />
            </button>
            <button type="button" className="icon-button" disabled={!online || inCall} onClick={() => startCall(contactId, true)} aria-label="Video call" title="Video call">
              <Video size={23} />
            </button>
          </>
        )}
        {/* On a phone the theme is on the person's page, to leave room for the name. */}
        {!searching && !blocked && (
          <button type="button" className="icon-button hidden md:inline-flex" onClick={() => setShowThemes(true)} aria-label="Chat theme" title="Chat theme">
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
        </>
        )}
      </header>

      {note && (
        <p role="status" className="pop-in pointer-events-none absolute inset-x-0 top-[calc(var(--head)+0.75rem)] z-[8] mx-auto w-fit max-w-[88%] truncate rounded-full bg-ink px-4 py-2 text-sm font-medium text-surface shadow-lift">
          {note}
        </p>
      )}

      <div className="chat-canvas relative flex min-h-0 flex-1 flex-col">
        <ThemeScene key={chat.theme} theme={chat.theme} alive last={last ? { id: last.id, mine: last.uid === myUid } : null} />
        <MessageList
          myUid={myUid}
          contact={contact}
          chat={chat}
          online={online}
          menuFor={held ? held.id : null}
          selected={selected}
          onMenu={openMenu}
          onSelect={toggleSelected}
          goTo={goTo}
          results={results}
          term={results ? term : ''}
          onNudge={handleNudge}
          onSticker={(id) => sendSticker(contactId, id).catch(() => setError('Your sticker wasn’t sent. Try again.'))}
          onReact={handleReact}
          onReply={startReply}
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
          editing={editing}
          onEditing={setEditing}
          last={chat.messages[chat.messages.length - 1] ?? null}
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
          onShow={(id) =>
            backToChat(() => {
              closeSearch();
              setGoTo({ id });
            })
          }
          onOpenChat={onOpenChat}
          onDeleted={onBack}
        />
      )}

      {held && menu && (
        <Menu
          key={menu.id}
          at={menu.at}
          side={held.uid === myUid ? 'right' : 'left'}
          label="Message"
          items={itemsFor(held)}
          onClose={closeMenu}
          header={
            !blocked && held.kind !== 'deleted' ? (
              <span className="flex">
                {REACTIONS.map((emoji, i) => {
                  const on = held.reactions[myUid] === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        handleReact(held.id, on ? null : emoji);
                        closeMenu();
                      }}
                      aria-label={`React with ${emoji}`}
                      aria-pressed={on}
                      style={{ animationDelay: `${i * 28}ms` }}
                      className="reaction group/r h-11 w-11 rounded-full text-[1.45rem] aria-pressed:bg-soft"
                    >
                      <span className="block transition-transform duration-300 ease-spring group-active/r:scale-90 [@media(hover:hover)]:group-hover/r:-translate-y-1 [@media(hover:hover)]:group-hover/r:scale-125">{emoji}</span>
                    </button>
                  );
                })}
              </span>
            ) : undefined
          }
        />
      )}
      {asking?.about === 'delete' && (
        <DeleteDialog count={asking.messages.length} everyone={asking.messages.every((m) => canTakeBack(m, chat))} onClose={() => setAsking(null)} onDelete={(everyone) => remove(asking.messages, everyone)} />
      )}
      {asking?.about === 'info' && <InfoDialog message={asking.messages[0]} chat={chat} onClose={() => setAsking(null)} />}
      {asking?.about === 'forward' && (
        <ForwardDialog
          messages={asking.messages}
          onClose={() => setAsking(null)}
          onError={() => setError('Some messages weren’t forwarded. Try again.')}
          onSent={(ids) => {
            setAsking(null);
            setSelected(null);
            setNote(ids.length > 1 ? `Forwarded to ${ids.length} chats` : `Forwarded to ${nameOf(ids[0])}`);
          }}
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
