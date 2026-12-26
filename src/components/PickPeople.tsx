import React, { useState } from 'react';
import { Check, Search } from 'lucide-react';
import type { Contact } from '../types';
import Avatar from './Avatar';

interface PickPeopleProps {
  people: Contact[];
  picked: string[];
  onPicked: (ids: string[]) => void;
  /** Shown when there is nobody to pick from. */
  none: string;
  detail?: (contact: Contact) => string;
  most?: number;
}

/** A list of people, or chats, to tick. */
const PickPeople: React.FC<PickPeopleProps> = ({ people, picked, onPicked, none, detail, most = Infinity }) => {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const shown = people.filter((person) => `${person.displayName} ${person.username}`.toLowerCase().includes(term));
  if (!people.length) return <p className="py-8 text-center text-muted">{none}</p>;
  return (
    <>
      {people.length > 6 && (
        <span className="relative mb-2 block">
          <Search size={18} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search" className="field rounded-full py-2.5 pl-10" />
        </span>
      )}
      <ul className="-mx-2 max-h-[min(22rem,42dvh)] overflow-y-auto overscroll-contain">
        {shown.map((person) => {
          const on = picked.includes(person.id);
          return (
            <li key={person.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                disabled={!on && picked.length >= most}
                onClick={() => onPicked(on ? picked.filter((id) => id !== person.id) : [...picked, person.id])}
                className="flex min-h-[3.75rem] w-full items-center gap-3 rounded-xl px-2 text-left transition-colors hover:bg-soft disabled:opacity-50"
              >
                <Avatar name={person.displayName} photoURL={person.photoURL} className="h-11 w-11 text-base" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{person.displayName}</span>
                  {detail && <span className="block truncate text-sm text-muted">{detail(person)}</span>}
                </span>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition duration-200 ${on ? 'border-accent bg-accent text-white' : 'border-[color-mix(in_srgb,var(--muted)_55%,transparent)]'}`}>
                  {on && <Check size={15} strokeWidth={3} className="pop-in" />}
                </span>
              </button>
            </li>
          );
        })}
        {!shown.length && <li className="py-8 text-center text-muted">Nobody matches “{search.trim()}”</li>}
      </ul>
    </>
  );
};

export default PickPeople;
