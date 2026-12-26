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
  most?: number;
}

/** Faces of people, or chats, to tap. */
const PickPeople: React.FC<PickPeopleProps> = ({ people, picked, onPicked, none, most = Infinity }) => {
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
      <ul className="-mx-2 grid max-h-[min(23rem,46dvh)] grid-cols-4 content-start gap-y-1 overflow-y-auto overscroll-contain pb-1">
        {shown.map((person) => {
          const on = picked.includes(person.id);
          return (
            <li key={person.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                title={person.username && `@${person.username}`}
                disabled={!on && picked.length >= most}
                onClick={() => onPicked(on ? picked.filter((id) => id !== person.id) : [...picked, person.id])}
                className="pick flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 pb-1.5 pt-2 disabled:opacity-50"
              >
                <span className="pick-face relative">
                  <Avatar name={person.displayName} photoURL={person.photoURL} className="block h-[3.75rem] w-[3.75rem] text-xl" />
                  {on && (
                    <span className="pop-in absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white ring-2 ring-surface">
                      <Check size={14} strokeWidth={3.5} />
                    </span>
                  )}
                </span>
                <span className={`line-clamp-2 w-full text-center text-[0.8125rem] leading-tight [overflow-wrap:anywhere] ${on ? 'font-semibold' : ''}`}>{person.displayName}</span>
              </button>
            </li>
          );
        })}
        {!shown.length && <li className="col-span-4 py-8 text-center text-muted">Nobody matches “{search.trim()}”</li>}
      </ul>
    </>
  );
};

export default PickPeople;
