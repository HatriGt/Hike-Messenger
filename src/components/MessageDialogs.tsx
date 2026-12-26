import React, { useEffect, useMemo, useState } from 'react';
import { useNow } from '../hooks/useNow';
import { contactIn, forward, listStars, nameOf, type FoundMessage } from '../services/chat';
import { live } from '../services/live';
import type { Chat, Message } from '../types';
import { formatDay, formatTime } from '../utils';
import Avatar from './Avatar';
import Dialog from './Dialog';
import PickPeople from './PickPeople';
import { Preview } from './Quote';

/** Sends messages on to other chats. */
export const ForwardDialog: React.FC<{ messages: Message[]; onClose: () => void; onSent: (ids: string[]) => void; onError: () => void }> = ({ messages, onClose, onSent, onError }) => {
  const chats = live.use((state) => state.chats);
  const contacts = live.use((state) => state.contacts);
  const [picked, setPicked] = useState<string[]>([]);
  const people = useMemo(() => {
    const last = (chat: Chat) => chat.messages[chat.messages.length - 1]?.createdAt.getTime() ?? 0;
    return Object.entries(chats ?? {})
      .filter(([, chat]) => !chat.blocked)
      .sort(([, a], [, b]) => last(b) - last(a))
      .map(([id]) => contactIn({ contacts, found: {} }, id));
  }, [chats, contacts]);
  return (
    <Dialog title={messages.length > 1 ? `Forward ${messages.length} messages` : 'Forward message'} onClose={onClose}>
      <PickPeople people={people} picked={picked} onPicked={setPicked} none="No other chats yet" detail={(person) => (chats?.[person.id]?.group ? 'Group' : person.username && `@${person.username}`)} most={10} />
      <button
        type="button"
        className="primary-button mt-4 w-full"
        disabled={!picked.length}
        onClick={() => {
          forward(picked, messages).catch(onError);
          onSent(picked);
        }}
      >
        {picked.length > 1 ? `Send to ${picked.length} chats` : 'Send'}
      </button>
    </Dialog>
  );
};

export const DeleteDialog: React.FC<{ count: number; everyone: boolean; onClose: () => void; onDelete: (everyone: boolean) => void }> = ({ count, everyone, onClose, onDelete }) => (
  <Dialog title={count > 1 ? `Delete ${count} messages?` : 'Delete message?'} onClose={onClose}>
    <p className="-mt-1 text-muted">{everyone ? 'Deleting for everyone leaves a note that a message was deleted.' : 'It disappears for you. Others can still see it.'}</p>
    <div className="mt-5 flex flex-col gap-2.5">
      {everyone && (
        <button type="button" className="quiet-button text-danger" onClick={() => onDelete(true)}>
          Delete for everyone
        </button>
      )}
      <button type="button" className="quiet-button text-danger" onClick={() => onDelete(false)}>
        Delete for me
      </button>
      <button type="button" className="quiet-button" onClick={onClose}>
        Cancel
      </button>
    </div>
  </Dialog>
);

/** Who in a group has seen a message. */
export const InfoDialog: React.FC<{ message: Message; chat: Chat; onClose: () => void }> = ({ message, chat, onClose }) => {
  const contacts = live.use((state) => state.contacts);
  const others = chat.group?.members.filter(({ id }) => id !== message.uid) ?? [];
  const read = others.filter((member) => member.read >= message.seq);
  const delivered = others.filter((member) => member.read < message.seq && member.delivered >= message.seq);
  const waiting = others.filter((member) => member.delivered < message.seq);
  const now = useNow();
  return (
    <Dialog title="Message info" onClose={onClose}>
      <p className="-mt-2 truncate text-muted">
        <Preview message={message} myUid={message.uid} /> · {formatDay(message.createdAt, now)}, {formatTime(message.createdAt)}
      </p>
      <div className="mt-2 max-h-[55dvh] overflow-y-auto">
        {(
          [
            ['Read by', read],
            ['Delivered to', delivered],
            ['Not delivered yet', waiting],
          ] as const
        ).map(
          ([title, members]) =>
            members.length > 0 && (
              <section key={title}>
                <h3 className="pb-1 pt-4 text-sm font-semibold text-muted">{title}</h3>
                <ul>
                  {members.map(({ id }) => {
                    const person = contactIn({ contacts, found: {} }, id);
                    return (
                      <li key={id} className="flex min-h-13 items-center gap-3 py-1.5">
                        <Avatar name={person.displayName} photoURL={person.photoURL} className="h-10 w-10 text-base" />
                        <span className="truncate font-medium">{person.displayName}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )
        )}
      </div>
    </Dialog>
  );
};

/** A message outside its chat: where it is, who wrote it, and what it says. Goes there. */
export const FoundRow: React.FC<{ message: FoundMessage; myUid: string; term?: string; onOpen: (contactId: string, messageId: string) => void }> = ({ message, myUid, term, onOpen }) => {
  const now = useNow();
  const contact = live.use((state) => contactIn(state, message.contactId));
  const group = live.use((state) => !!state.chats?.[message.contactId]?.group);
  const at = term ? message.text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  return (
    <button type="button" onClick={() => onOpen(message.contactId, message.id)} className="flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition duration-200 ease-out-expo hover:bg-soft active:scale-[0.985] active:bg-soft">
      <Avatar name={contact.displayName} photoURL={contact.photoURL} className="h-11 w-11 text-base" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate font-medium leading-6">{contact.displayName}</span>
          <span className="shrink-0 text-[0.8125rem] text-muted">{formatDay(message.createdAt, now)}</span>
        </span>
        <span className="line-clamp-2 text-[0.9375rem] leading-[1.375rem] text-muted [overflow-wrap:anywhere]">
          {(message.uid === myUid || group) && `${nameOf(message.uid).split(' ')[0]}: `}
          {at >= 0 && term ? (
            <>
              {/* Long messages start a little before the word that was found. */}
              {at > 40 && '…'}
              {message.text.slice(at > 40 ? at - 30 : 0, at)}
              <mark className="rounded bg-yellow-300 text-black">{message.text.slice(at, at + term.length)}</mark>
              {message.text.slice(at + term.length, at + 200)}
            </>
          ) : (
            <Preview message={message} myUid={myUid} />
          )}
        </span>
      </span>
    </button>
  );
};

export const StarredDialog: React.FC<{ myUid: string; onClose: () => void; onOpen: (contactId: string, messageId: string) => void }> = ({ myUid, onClose, onOpen }) => {
  const starred = live.use((state) => state.starred);
  const [items, setItems] = useState<FoundMessage[] | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [failed, setFailed] = useState(false);
  const load = (after: FoundMessage[]) => {
    setFailed(false);
    listStars(after[after.length - 1]?.seq).then(
      (page) => {
        setItems([...after, ...page.messages]);
        setHasOlder(page.hasOlder);
      },
      () => setFailed(true)
    );
  };
  useEffect(() => load([]), []);
  const shown = items?.filter((message) => starred.has(message.id));
  return (
    <Dialog title="Starred messages" onClose={onClose}>
      <div className="-mx-3 max-h-[65dvh] min-h-40 overflow-y-auto overscroll-contain">
        {shown?.map((message) => <FoundRow key={message.id} message={message} myUid={myUid} onOpen={onOpen} />)}
        {shown && !shown.length && <p className="px-6 py-10 text-center text-muted">Hold a message and choose Star to keep it here.</p>}
        {(failed || hasOlder) && (
          <p className="py-3 text-center">
            <button type="button" className="quiet-button min-h-11 text-sm" onClick={() => load(items ?? [])}>
              {failed ? 'Didn’t load. Try again' : 'Show more'}
            </button>
          </p>
        )}
      </div>
    </Dialog>
  );
};
