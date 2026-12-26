import React, { useLayoutEffect, useRef, useState } from 'react';
import { Bell, BellOff, Moon, Search, SquarePen, Sun } from 'lucide-react';
import HikeLogo from '../media/images/HikeLogo.png';
import type { Contact, Conversation, Room } from '../types';
import { formatListTime, isActive, motionOk, previewText, roomIdFor } from '../utils';
import { useIsTyping } from '../hooks/useLive';
import Avatar from './Avatar';
import MessageStatus from './MessageStatus';
import Sticker from './Sticker';

interface UserListProps {
  me: Contact;
  conversations: Conversation[] | null;
  rooms: Record<string, Room>;
  selectedId: string | null;
  now: Date;
  dark: boolean;
  muted: boolean;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onOpenProfile: () => void;
  onToggleDark: () => void;
  onToggleMuted: () => void;
}

const Row: React.FC<{
  conversation: Conversation;
  myUid: string;
  typingAt?: number;
  selected: boolean;
  now: Date;
  onSelect: (id: string) => void;
}> = ({ conversation: { contact, last, unread }, myUid, typingAt, selected, now, onSelect }) => {
  const typing = useIsTyping(typingAt);
  return (
    <li data-row={contact.id}>
      <button
        type="button"
        onClick={() => onSelect(contact.id)}
        aria-current={selected || undefined}
        className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition duration-200 ease-out-expo hover:bg-soft active:scale-[0.98] ${
          selected ? 'bg-soft' : ''
        }`}
      >
        <Avatar name={contact.displayName} photoURL={contact.photoURL} active={isActive(contact, now)} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate font-semibold">{contact.displayName}</span>
            {last && (
              <span className="shrink-0 text-xs tabular-nums text-muted">
                {formatListTime(last.createdAt, now)}
              </span>
            )}
          </span>
          <span className="flex items-center justify-between gap-2">
            <span
              className={`truncate text-sm ${
                typing ? 'text-link' : unread ? 'font-semibold text-ink' : 'text-muted'
              }`}
            >
              {typing ? 'Typing…' : last ? previewText(last, myUid) : 'Say hello'}
            </span>
            {unread > 0 ? (
              <span
                key={unread}
                className="pop-in flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold tabular-nums text-white"
              >
                {unread > 99 ? '99+' : unread}
                <span className="sr-only"> unread</span>
              </span>
            ) : (
              last?.uid === myUid && <MessageStatus message={last} className="text-muted" />
            )}
          </span>
        </span>
      </button>
    </li>
  );
};

const UserList: React.FC<UserListProps> = (props) => {
  const { me, conversations, rooms, selectedId, now, dark, muted } = props;
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visible = conversations?.filter((c) => c.contact.displayName.toLowerCase().includes(term));

  // Rows glide to their new place when a chat moves to the top.
  const listRef = useRef<HTMLUListElement>(null);
  const tops = useRef(new Map<string, number>());
  const order = visible?.map((c) => c.contact.id).join();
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

  return (
    <section
      aria-label="Chats"
      className="list-enter relative flex h-full w-full shrink-0 flex-col border-line bg-surface md:w-1/3 md:max-w-sm md:border-r"
    >
      <div className="shrink-0 bg-brand px-4 pb-4 pt-3 text-on-brand">
        <div className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <img src={HikeLogo} alt="Hike" className="-ml-1 h-11 w-11" />
            Chats
          </h1>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="brand-button"
              onClick={props.onToggleDark}
              aria-label={dark ? 'Use light mode' : 'Use dark mode'}
              title={dark ? 'Use light mode' : 'Use dark mode'}
            >
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              type="button"
              className="brand-button"
              onClick={props.onToggleMuted}
              aria-label={muted ? 'Turn notifications on' : 'Mute notifications'}
              title={muted ? 'Turn notifications on' : 'Mute notifications'}
            >
              {muted ? <BellOff size={20} /> : <Bell size={20} />}
            </button>
            <button
              type="button"
              onClick={props.onOpenProfile}
              className="brand-button"
              aria-label="Your profile"
              title={me.displayName}
            >
              <Avatar name={me.displayName} photoURL={me.photoURL} className="h-9 w-9 text-sm" />
            </button>
          </div>
        </div>
        <div className="relative mt-3">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder="Search chats"
            aria-label="Search chats"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="field rounded-full border-transparent bg-surface py-2.5 pl-12"
          />
        </div>
      </div>

      {!visible ? (
        <div className="animate-pulse space-y-5 px-6 pt-6" role="status" aria-label="Loading chats">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-soft" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/2 rounded bg-soft" />
                <div className="h-3 w-3/4 rounded bg-soft" />
              </div>
            </div>
          ))}
        </div>
      ) : visible.length > 0 ? (
        <ul ref={listRef} className="relative flex-1 space-y-1 overflow-y-auto px-3 pb-24 pt-3">
          {visible.map((conversation) => (
            <Row
              key={conversation.contact.id}
              conversation={conversation}
              myUid={me.id}
              typingAt={rooms[roomIdFor(me.id, conversation.contact.id)]?.typing[conversation.contact.id]}
              selected={conversation.contact.id === selectedId}
              now={now}
              onSelect={props.onSelect}
            />
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center text-muted">
          {term ? (
            <p>No chats match “{search.trim()}”</p>
          ) : (
            <>
              <Sticker id="hi" play className="h-40 w-40" />
              <p>No chats yet. Pick someone and say hello.</p>
              <button type="button" className="primary-button" onClick={props.onNewChat}>
                Start a chat
              </button>
            </>
          )}
        </div>
      )}
      {!!conversations?.length && (
        <button
          type="button"
          onClick={props.onNewChat}
          className="primary-button absolute bottom-5 right-5 gap-2 px-5 shadow-lg"
        >
          <SquarePen size={19} />
          New chat
        </button>
      )}
    </section>
  );
};

export default UserList;
