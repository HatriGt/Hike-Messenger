import { BellOff } from 'lucide-react';
import React, { memo, useLayoutEffect, useRef } from 'react';
import { useIsTyping } from '../hooks/useLive';
import { useNow } from '../hooks/useNow';
import { GLIDE } from '../motion';
import { contactIn, statusOf, unreadIn } from '../services/chat';
import { live } from '../services/live';
import type { Chat, Contact } from '../types';
import { formatListTime, isActive, motionOk } from '../utils';
import Avatar from './Avatar';
import MessageStatus from './MessageStatus';
import { Preview } from './Quote';
import Sticker from './Sticker';

interface ChatListProps {
  myUid: string;
  selectedId: string | null;
  search: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
}

interface RowProps {
  contact: Contact;
  chat: Chat;
  myUid: string;
  selected: boolean;
  onSelect: (id: string) => void;
}

/** Only redraws when its own chat or person changes. */
const Row = memo<RowProps>(({ contact, chat, myUid, selected, onSelect }) => {
  const now = useNow();
  const typing = useIsTyping(chat.typingAt);
  const last = chat.messages[chat.messages.length - 1];
  const unread = unreadIn(chat);
  return (
    <li data-row={contact.id} className="px-2">
      <button
        type="button"
        onClick={() => onSelect(contact.id)}
        aria-current={selected || undefined}
        className={`flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition duration-200 ease-out-expo active:scale-[0.985] ${
          selected ? 'bg-[color-mix(in_srgb,var(--accent)_13%,var(--surface))]' : 'hover:bg-soft active:bg-soft'
        }`}
      >
        <Avatar name={contact.displayName} photoURL={contact.photoURL} active={isActive(contact, now)} />
        <span className="min-w-0 flex-1">
          <span className={`block truncate leading-6 ${unread ? 'font-semibold' : 'font-medium'}`}>{contact.displayName}</span>
          <span className={`block truncate text-[0.9375rem] leading-6 ${typing ? 'text-link' : unread ? 'text-ink' : 'text-muted'}`}>
            {typing ? 'Typing…' : last ? <Preview message={last} myUid={myUid} /> : 'Say hello'}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end self-stretch text-muted">
          <span className="flex items-center gap-1 text-[0.8125rem] leading-6 tabular-nums">
            {chat.muted && <BellOff size={14} aria-label="Muted" />}
            {last && formatListTime(last.createdAt, now)}
          </span>
          {unread > 0 ? (
            <span key={unread} className="pop-in count">
              {unread > 99 ? '99+' : unread}
              <span className="sr-only"> unread</span>
            </span>
          ) : (
            last?.uid === myUid && <MessageStatus status={statusOf(last, chat)} className="h-6" />
          )}
        </span>
      </button>
    </li>
  );
});

const lastAt = (chat: Chat) => chat.messages[chat.messages.length - 1]?.createdAt.getTime() ?? 0;

const ChatList: React.FC<ChatListProps> = ({ myUid, selectedId, search, onSelect, onNewChat }) => {
  const chats = live.use((state) => state.chats);
  const contacts = live.use((state) => state.contacts);
  const found = live.use((state) => state.found);
  const term = search.trim().toLowerCase();
  const visible =
    chats &&
    Object.entries(chats)
      .filter(([id, chat]) => chat.messages.length > 0 || id === selectedId)
      .map(([id, chat]) => ({ chat, contact: contactIn({ contacts, found }, id) }))
      .filter(({ contact }) => `${contact.displayName} ${contact.username}`.toLowerCase().includes(term))
      .sort((a, b) => lastAt(b.chat) - lastAt(a.chat));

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
  if (visible.length > 0) {
    return (
      <ul ref={listRef} className="relative py-1.5">
        {visible.map(({ contact, chat }) => (
          <Row key={contact.id} contact={contact} chat={chat} myUid={myUid} selected={contact.id === selectedId} onSelect={onSelect} />
        ))}
      </ul>
    );
  }
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center text-muted">
      {term ? (
        <p>No chats match “{search.trim()}”</p>
      ) : (
        <>
          <Sticker id="hi" play className="h-40 w-40" />
          <p>No chats yet. Find a friend by username, mobile number or email.</p>
          <button type="button" className="primary-button" onClick={onNewChat}>
            Find a friend
          </button>
        </>
      )}
    </div>
  );
};

export default memo(ChatList);
