import React, { useEffect, useRef, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { useFriends } from '../hooks/useFriends';
import { useNow } from '../hooks/useNow';
import { findPerson } from '../services/account';
import { ApiError } from '../services/api';
import type { Contact } from '../types';
import { formatPresence, isActive } from '../utils';
import Avatar from './Avatar';
import Dialog from './Dialog';

interface FindPeopleProps {
  myUsername: string;
  onClose: () => void;
  onSelect: (contact: Contact) => void;
  onNewGroup: () => void;
}

const FindPeople: React.FC<FindPeopleProps> = ({ myUsername, onClose, onSelect, onNewGroup }) => {
  const now = useNow();
  const friends = useFriends();
  const inputRef = useRef<HTMLInputElement>(null);
  // On a phone the keyboard would cover the list of chats.
  useEffect(() => {
    if (matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }, []);
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<Contact | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const query = search.trim();
  const matches = friends.filter((c) => `${c.displayName} ${c.username}`.toLowerCase().includes(query.toLowerCase().replace(/^@/, '')));

  const find = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    setBusy(true);
    setError('');
    setFound(null);
    try {
      setFound(await findPerson(query));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      setError(
        code === 'no-such-user'
          ? `Nobody on Hike uses “${query}”. Check it, or ask your friend for their username.`
          : code === 'yourself'
            ? 'That’s you! Try a friend’s username.'
            : code === 'too-many-requests'
              ? 'That’s a lot of searches. Wait a few minutes, then try again.'
              : 'Search didn’t work. Check your connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const row = (contact: Contact, detail: string) => (
    <li key={contact.id}>
      <button
        type="button"
        onClick={() => onSelect(contact)}
        className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-soft"
      >
        <Avatar name={contact.displayName} photoURL={contact.photoURL} active={isActive(contact, now)} />
        <span className="min-w-0">
          <span className="block truncate font-medium">{contact.displayName}</span>
          <span className="block truncate text-sm text-muted">{detail}</span>
        </span>
      </button>
    </li>
  );

  return (
    <Dialog title="New chat" onClose={onClose}>
      <form onSubmit={find}>
        <label htmlFor="find" className="mb-2 block text-sm text-muted">
          Username, mobile number or email
        </label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id="find"
            enterKeyHint="search"
            className="field min-w-0"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setFound(null);
              setError('');
            }}
            maxLength={254}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className="primary-button px-4" disabled={busy || !query} aria-label="Find">
            <Search size={20} />
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="-mx-2 mt-3 h-72 max-h-[45vh] overflow-y-auto">
        {!query && (
          <button type="button" onClick={onNewGroup} className="flex w-full items-center gap-3 rounded-xl p-2 text-left font-medium transition-colors hover:bg-soft">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white">
              <Users size={22} aria-hidden />
            </span>
            New group
          </button>
        )}
        {found ? (
          <ul className="pop-in">{row(found, found.username ? `@${found.username}` : 'On Hike')}</ul>
        ) : (
          matches.length > 0 && (
            <>
              <h3 className="px-2 pb-1 pt-2 text-sm font-semibold">Your chats</h3>
              <ul>{matches.map((contact) => row(contact, formatPresence(contact, now) || `@${contact.username}`))}</ul>
            </>
          )
        )}
      </div>
      {myUsername && (
        <p className="mt-3 text-center text-sm text-muted">
          Friends can find you as <span className="select-all font-semibold text-ink">@{myUsername}</span>
        </p>
      )}
    </Dialog>
  );
};

export default FindPeople;
