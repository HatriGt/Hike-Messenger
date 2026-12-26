import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { Contact } from '../types';
import { formatPresence, isActive } from '../utils';
import Avatar from './Avatar';
import Dialog from './Dialog';

interface NewChatPopupProps {
  contacts: Contact[];
  now: Date;
  onClose: () => void;
  onSelect: (id: string) => void;
}

const NewChatPopup: React.FC<NewChatPopupProps> = ({ contacts, now, onClose, onSelect }) => {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const matches = contacts
    .filter((c) => c.displayName.toLowerCase().includes(term))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));

  return (
    <Dialog title="New chat" onClose={onClose}>
      <div className="relative mb-3">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          className="field pl-12"
          placeholder="Search people"
          aria-label="Search people"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
      </div>
      <ul className="-mx-2 h-80 max-h-[50vh] overflow-y-auto">
        {matches.map((contact) => (
          <li key={contact.id}>
            <button
              type="button"
              onClick={() => onSelect(contact.id)}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-soft"
            >
              <Avatar
                name={contact.displayName}
                photoURL={contact.photoURL}
                active={isActive(contact, now)}
              />
              <span className="min-w-0">
                <span className="block truncate font-medium">{contact.displayName}</span>
                <span className="block text-sm text-muted">{formatPresence(contact, now)}</span>
              </span>
            </button>
          </li>
        ))}
        {matches.length === 0 && (
          <li className="py-10 text-center text-muted">
            {term ? `No one called “${search.trim()}”` : 'No one else has joined yet'}
          </li>
        )}
      </ul>
    </Dialog>
  );
};

export default NewChatPopup;
