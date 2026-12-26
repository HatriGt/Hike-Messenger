import React, { useLayoutEffect, useRef } from 'react';
import type { Conversation, Room } from '../types';
import { formatListTime, isActive, motionOk, previewText, roomIdFor } from '../utils';
import { useIsTyping } from '../hooks/useLive';
import Avatar from './Avatar';
import MessageStatus from './MessageStatus';
import Sticker from './Sticker';

interface ChatListProps {
  myUid: string;
  conversations: Conversation[] | null;
  rooms: Record<string, Room>;
  selectedId: string | null;
  now: Date;
  search: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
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
        className={`flex w-full items-center gap-3.5 px-5 py-2.5 text-left transition-colors duration-200 hover:bg-soft active:bg-soft ${
          selected ? 'bg-soft' : ''
        }`}
      >
        <Avatar name={contact.displayName} photoURL={contact.photoURL} active={isActive(contact, now)} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium leading-6">{contact.displayName}</span>
          <span className={`block truncate text-[0.9375rem] leading-6 ${typing ? 'text-link' : unread ? 'text-ink' : 'text-muted'}`}>
            {typing ? 'Typing…' : last ? previewText(last, myUid) : 'Say hello'}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end self-stretch text-muted">
          <span className="text-[0.8125rem] leading-6 tabular-nums">{last && formatListTime(last.createdAt, now)}</span>
          {unread > 0 ? (
            <span key={unread} className="pop-in count">
              {unread > 99 ? '99+' : unread}
              <span className="sr-only"> unread</span>
            </span>
          ) : (
            last?.uid === myUid && <MessageStatus message={last} className="h-6" />
          )}
        </span>
      </button>
    </li>
  );
};

const ChatList: React.FC<ChatListProps> = ({ myUid, conversations, rooms, selectedId, now, search, onSelect, onNewChat }) => {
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
        {visible.map((conversation) => (
          <Row
            key={conversation.contact.id}
            conversation={conversation}
            myUid={myUid}
            typingAt={rooms[roomIdFor(myUid, conversation.contact.id)]?.typing[conversation.contact.id]}
            selected={conversation.contact.id === selectedId}
            now={now}
            onSelect={onSelect}
          />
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

export default ChatList;
