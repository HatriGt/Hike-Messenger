import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Archive, ArchiveRestore, ArrowLeft, Bell, BellOff, ChevronRight, Mail, MailOpen, MoreHorizontal, Pin, PinOff, Trash2, X } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useIsTyping } from '../hooks/useLive';
import { useNow } from '../hooks/useNow';
import { GLIDE } from '../motion';
import { changeSettings, contactIn, deleteChat, firstNameOf, searchEverywhere, statusOf, unreadIn, type FoundMessage } from '../services/chat';
import { drafts } from '../services/drafts';
import { live, reportSeen } from '../services/live';
import { askForPush, push } from '../services/push';
import { read, write } from '../storage';
import type { Chat, ChatSettings, Contact } from '../types';
import { formatListTime, isActive, motionOk } from '../utils';
import Avatar from './Avatar';
import Dialog from './Dialog';
import Menu, { type MenuItem } from './Menu';
import type { Place } from './MessageBubble';
import { FoundRow } from './MessageDialogs';
import MessageStatus from './MessageStatus';
import { Preview } from './Quote';
import StickerPal from './StickerPal';

interface ChatListProps {
  myUid: string;
  selectedId: string | null;
  search: string;
  /** Opens a chat, at one of its messages if there is one. */
  onSelect: (id: string, messageId?: string) => void;
}

interface RowProps {
  contact: Contact;
  chat: Chat;
  myUid: string;
  selected: boolean;
  onSelect: (id: string) => void;
  onMenu: (id: string, at: Place) => void;
}

/** How long a finger rests on a chat, in milliseconds, before its menu opens. */
const HOLD = 420;

/** Only redraws when its own chat or person changes. */
const Row = memo<RowProps>(({ contact, chat, myUid, selected, onSelect, onMenu }) => {
  const now = useNow();
  const typing = useIsTyping(chat.typingAt);
  const draft = drafts.use((state) => state[contact.id]?.trim());
  const last = chat.messages[chat.messages.length - 1];
  const unread = unreadIn(chat);
  const loud = unread > 0 || chat.flagged;
  const rowRef = useRef<HTMLLIElement>(null);
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null);
  const held = useRef(false);
  const letGo = () => {
    clearTimeout(hold.current?.timer);
    hold.current = null;
  };
  useEffect(() => letGo, []);
  const openMenu = () => {
    const box = rowRef.current?.getBoundingClientRect();
    if (box) onMenu(contact.id, { left: box.left + 60, right: box.right - 16, top: box.top, bottom: box.bottom - 6 });
  };
  const author = chat.group && last && last.kind !== 'system' && last.kind !== 'nudge' && !(last.kind === 'deleted' && last.uid === myUid) ? `${firstNameOf(last.uid)}: ` : '';
  return (
    <li ref={rowRef} data-row={contact.id} className="group relative px-2">
      <button
        type="button"
        onClick={() => {
          if (held.current) held.current = false;
          else onSelect(contact.id);
        }}
        onPointerDown={(e) => {
          held.current = false;
          if (e.pointerType === 'mouse') return;
          letGo();
          const timer = window.setTimeout(() => {
            held.current = true;
            navigator.vibrate?.(12);
            openMenu();
          }, HOLD);
          hold.current = { timer, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 8 && letGo()}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onContextMenu={(e) => {
          e.preventDefault();
          if (matchMedia('(pointer: fine)').matches) openMenu();
        }}
        aria-current={selected || undefined}
        className={`flex w-full select-none items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition duration-200 ease-out-expo [-webkit-touch-callout:none] active:scale-[0.985] ${
          selected ? 'bg-[color-mix(in_srgb,var(--accent)_13%,var(--surface))]' : 'hover:bg-soft active:bg-soft'
        }`}
      >
        <Avatar name={contact.displayName} photoURL={contact.photoURL} active={isActive(contact, now)} />
        <span className="min-w-0 flex-1">
          <span className={`block truncate leading-6 ${loud ? 'font-semibold' : 'font-medium'}`}>{contact.displayName}</span>
          <span className={`block truncate text-[0.9375rem] leading-6 ${typing ? 'text-link' : loud ? 'text-ink' : 'text-muted'}`}>
            {typing ? (
              chat.group ? `${firstNameOf(chat.typingBy)} is typing…` : 'Typing…'
            ) : draft && !selected && !unread ? (
              <>
                <span className="font-medium text-danger">Draft:</span> {draft}
              </>
            ) : last ? (
              <>
                {author}
                <Preview message={last} myUid={myUid} />
              </>
            ) : (
              'Say hello'
            )}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end self-stretch text-muted">
          <span className="flex items-center gap-1 text-[0.8125rem] leading-6 tabular-nums">
            {chat.pinned && <Pin size={13} fill="currentColor" aria-label="Pinned" className="rotate-45" />}
            {chat.muted && <BellOff size={14} aria-label="Muted" />}
            {last && formatListTime(last.createdAt, now)}
          </span>
          <span className="transition-opacity duration-150 [@media(hover:hover)]:group-focus-within:opacity-0 [@media(hover:hover)]:group-hover:opacity-0">
            {loud ? (
              <span key={unread} className="pop-in count">
                {unread > 99 ? '99+' : unread || <span className="sr-only">Marked as</span>}
                <span className="sr-only"> unread</span>
              </span>
            ) : (
              last?.uid === myUid && last.kind !== 'system' && last.kind !== 'deleted' && <MessageStatus status={statusOf(last, chat)} className="h-6" />
            )}
          </span>
        </span>
      </button>
      {/* Fingers hold the chat instead. */}
      <button
        type="button"
        onClick={openMenu}
        aria-label={`More for ${contact.displayName}`}
        aria-haspopup="menu"
        className="absolute bottom-1.5 right-4 flex h-8 w-9 items-center justify-center rounded-full text-muted opacity-0 transition-opacity duration-150 hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:sr-only"
      >
        <MoreHorizontal size={20} />
      </button>
    </li>
  );
});

const lastAt = (chat: Chat) => chat.messages[chat.messages.length - 1]?.createdAt.getTime() ?? 0;

/** Offers messages while Hike is closed, once. */
const AskForMessages: React.FC = () => {
  const permission = push.use((state) => state.permission);
  const [asked, setAsked] = useState(() => read('hike-asked-push') === '1' || read('hike-muted') === '1');
  if (permission !== 'default' || asked) return null;
  const done = () => {
    write('hike-asked-push', '1');
    setAsked(true);
  };
  return (
    <div className="fade-in mx-4 mb-1 mt-3 flex items-center gap-3 rounded-2xl bg-soft py-2 pl-4 pr-1.5">
      <Bell size={21} aria-hidden className="shrink-0 text-link" />
      <p className="min-w-0 flex-1 text-sm">Get messages while Hike is closed</p>
      <button type="button" className="min-h-11 shrink-0 px-2 text-sm font-semibold text-link" onClick={() => askForPush().then(done, done)}>
        Turn on
      </button>
      <button type="button" className="icon-button h-9 w-9" onClick={done} aria-label="Not now" title="Not now">
        <X size={18} />
      </button>
    </div>
  );
};

/** Messages from any chat with these words. */
function useFoundMessages(term: string) {
  const [found, setFound] = useState<{ term: string; messages: FoundMessage[] } | null>(null);
  useEffect(() => {
    if (term.length < 2) return;
    let current = true;
    const timer = setTimeout(
      () => searchEverywhere(term).then((messages) => current && setFound({ term, messages }), () => current && setFound({ term, messages: [] })),
      250
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [term]);
  return term.length > 1 ? found : null;
}

const ChatList: React.FC<ChatListProps> = ({ myUid, selectedId, search, onSelect }) => {
  const chats = live.use((state) => state.chats);
  const contacts = live.use((state) => state.contacts);
  const found = live.use((state) => state.found);
  const term = search.trim().toLowerCase();
  const messages = useFoundMessages(term);
  const [menu, setMenu] = useState<{ id: string; at: Place } | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const [error, setError] = useState('');
  const [archive, setArchive] = useState(false);
  const inArchive = archive && !term;
  const all =
    chats &&
    Object.entries(chats)
      .filter(([id, chat]) => chat.messages.length > 0 || chat.group || id === selectedId || drafts.get()[id]?.trim())
      .map(([id, chat]) => ({ chat, contact: contactIn({ contacts, found }, id) }));
  const archived = all?.filter(({ chat }) => chat.archived) ?? [];
  const visible = all
    ?.filter(({ chat, contact }) => (term ? `${contact.displayName} ${contact.username}`.toLowerCase().includes(term) : chat.archived === inArchive))
    .sort((a, b) => (b.chat.pinned ?? '').localeCompare(a.chat.pinned ?? '') || lastAt(b.chat) - lastAt(a.chat));

  const closeArchive = useCallback(() => setArchive(false), []);
  useBack(archive, closeArchive);
  const emptied = archive && !!all && !archived.length;
  useEffect(() => {
    if (emptied) setArchive(false);
  }, [emptied]);

  // Rows glide to their new place when a chat moves to the top.
  const listRef = useRef<HTMLUListElement>(null);
  const tops = useRef(new Map<string, number>());
  const order = visible?.map(({ contact }) => contact.id).join();
  useLayoutEffect(() => {
    if (!listRef.current?.offsetParent) return;
    const next = new Map<string, number>();
    listRef.current.querySelectorAll<HTMLElement>('[data-row]').forEach((row) => {
      const id = row.dataset.row ?? '';
      const before = tops.current.get(id);
      next.set(id, row.offsetTop);
      if (before === undefined || before === row.offsetTop || !motionOk()) return;
      row.animate([{ transform: `translateY(${before - row.offsetTop}px)` }, { transform: 'none' }], {
        duration: 380,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
    });
    tops.current = next;
  }, [order]);

  // The first time, the rows come up one after another.
  const loaded = !!visible;
  useLayoutEffect(() => {
    if (!loaded || !motionOk()) return;
    listRef.current?.querySelectorAll<HTMLElement>('[data-row]').forEach((row, i) => {
      if (i < 12) row.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: i * 38, easing: GLIDE, fill: 'backwards' });
    });
  }, [loaded]);

  const openMenu = useCallback((id: string, at: Place) => setMenu({ id, at }), []);
  const closeMenu = useCallback(() => setMenu(null), []);
  const held = menu && all?.find(({ contact }) => contact.id === menu.id);
  const itemsFor = ({ contact, chat }: { contact: Contact; chat: Chat }): MenuItem[] => {
    const { id } = contact;
    const change = (settings: Partial<ChatSettings>) => () => {
      setError('');
      changeSettings(id, settings).catch(() => setError('That wasn’t saved. Try again.'));
    };
    const unread = unreadIn(chat) > 0 || chat.flagged;
    const markRead = () => {
      const newest = chat.messages.reduce((seq, m) => (m.pending || m.uid === myUid ? seq : Math.max(seq, m.seq)), 0);
      if (newest > chat.myRead) reportSeen(id, newest, true);
      if (chat.flagged) change({ flagged: false })();
    };
    const items: (MenuItem | false)[] = [
      !chat.archived && (chat.pinned ? { label: 'Unpin', Icon: PinOff, run: change({ pinned: false }) } : { label: 'Pin to the top', Icon: Pin, run: change({ pinned: true }) }),
      unread ? { label: 'Mark as read', Icon: MailOpen, run: markRead } : chat.messages.length > 0 && { label: 'Mark as unread', Icon: Mail, run: change({ flagged: true }) },
      chat.muted ? { label: 'Unmute', Icon: Bell, run: change({ muted: false }) } : { label: 'Mute', Icon: BellOff, run: change({ muted: true }) },
      chat.archived ? { label: 'Unarchive', Icon: ArchiveRestore, run: change({ archived: false }) } : { label: 'Archive', Icon: Archive, run: change({ archived: true, pinned: false }) },
      chat.messages.length > 0 && { label: 'Delete chat', Icon: Trash2, danger: true, run: () => setDeleting(contact) },
    ];
    return items.filter((item): item is MenuItem => !!item);
  };

  const layers = (
    <>
      {held && menu && <Menu key={menu.id} at={menu.at} side="right" label={held.contact.displayName} items={itemsFor(held)} onClose={closeMenu} />}
      {deleting && (
        <Dialog title="Delete this chat?" onClose={() => setDeleting(null)}>
          <p className="-mt-1 text-muted">All messages and files in “{deleting.displayName}” disappear for you, and can’t be brought back. Others keep their copy.</p>
          <div className="mt-5 flex gap-2.5">
            <button type="button" className="quiet-button flex-1" onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="quiet-button flex-1 text-danger"
              onClick={() => {
                deleteChat(deleting.id).catch(() => setError('The chat wasn’t deleted. Try again.'));
                setDeleting(null);
              }}
            >
              Delete
            </button>
          </div>
        </Dialog>
      )}
    </>
  );

  if (!visible) {
    return (
      <div className="animate-pulse space-y-7 px-5 pt-5" role="status" aria-label="Loading chats">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-soft" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 rounded bg-soft" />
              <div className="h-3 w-3/4 rounded bg-soft" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (visible.length > 0 || archived.length > 0 || messages?.messages.length) {
    const unreadArchived = archived.filter(({ chat }) => unreadIn(chat) || chat.flagged).length;
    return (
      <>
        {!term && !inArchive && <AskForMessages />}
        {error && (
          <p role="alert" className="px-5 pt-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}
        {inArchive ? (
          <button type="button" onClick={closeArchive} className="fade-in flex min-h-14 w-full items-center gap-3 px-5 pt-1 text-left text-lg font-semibold">
            <ArrowLeft size={22} aria-label="Back to all chats" /> Archived
          </button>
        ) : (
          archived.length > 0 &&
          !term && (
            <button type="button" onClick={() => setArchive(true)} className="mx-2 mt-1.5 flex min-h-12 w-[calc(100%-1rem)] items-center gap-3.5 rounded-2xl px-3 text-left transition-colors hover:bg-soft">
              <span className="flex w-[3.25rem] shrink-0 justify-center text-muted">
                <Archive size={21} aria-hidden />
              </span>
              <span className="flex-1 font-medium">Archived</span>
              {unreadArchived > 0 && <span className="text-sm font-medium text-link">{unreadArchived} new</span>}
              <span className="text-sm tabular-nums text-muted">{archived.length}</span>
              <ChevronRight size={18} aria-hidden className="text-muted" />
            </button>
          )
        )}
        {term && visible.length > 0 && <h2 className="px-5 pt-4 text-sm font-semibold text-muted">Chats</h2>}
        <ul ref={listRef} className="relative py-1.5">
          {visible.map(({ contact, chat }) => (
            <Row key={contact.id} contact={contact} chat={chat} myUid={myUid} selected={contact.id === selectedId} onSelect={onSelect} onMenu={openMenu} />
          ))}
        </ul>
        {messages && messages.messages.length > 0 && (
          <>
            <h2 className="px-5 pb-1 pt-2 text-sm font-semibold text-muted">Messages</h2>
            <ul className="px-2 pb-2">
              {messages.messages.map((message) => (
                <li key={message.id}>
                  <FoundRow message={message} myUid={myUid} term={messages.term} onOpen={onSelect} />
                </li>
              ))}
            </ul>
          </>
        )}
        {layers}
      </>
    );
  }
  return (
    <div className="first-chat relative flex min-h-full flex-col items-center justify-center p-5 text-center text-muted">
      {term ? (
        <p>Nothing matches “{search.trim()}”</p>
      ) : (
        <>
          <StickerPal />
          <h2 className="mt-6 text-xl font-semibold text-ink">Chat using stickers</h2>
          <p className="mt-1.5">Tap the blue button to find a friend</p>
          {/* Points at the new chat button. */}
          <svg aria-hidden viewBox="0 0 84 108" className="first-arrow" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round">
            <path pathLength="1" d="M6 4C8 45 22 76 55 89" />
            <path pathLength="1" d="M57 78l20 23-31-3" strokeWidth="4.500" />
          </svg>
        </>
      )}
    </div>
  );
};

export default memo(ChatList);
