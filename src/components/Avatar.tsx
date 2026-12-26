import React, { useEffect, useState } from 'react';

interface AvatarProps {
  name: string;
  photoURL?: string;
  active?: boolean;
  className?: string;
}

const COLORS = ['#1a73e8', '#0b7a5c', '#c2410c', '#7c3aed', '#be185d', '#4d6675'];

/** Lit from the top left, so that it doesn't look flat. */
const shade = (color: string) =>
  `linear-gradient(145deg, color-mix(in oklab, ${color}, white 20%), ${color} 55%, color-mix(in oklab, ${color}, black 16%))`;

const colorFor = (name: string) =>
  COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => [...word][0]).join('').toUpperCase() || '?';
};

/** Falls back to the person's initials when their photo is missing or fails to load. */
const Avatar: React.FC<AvatarProps> = ({ name, photoURL, active, className = 'h-12 w-12 text-lg' }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photoURL]);

  return (
    <span data-face className={`relative inline-block shrink-0 ${className}`}>
      {photoURL && !failed ? (
        <img
          src={photoURL}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden
          style={{ backgroundColor: colorFor(name), backgroundImage: shade(colorFor(name)) }}
          className="flex h-full w-full items-center justify-center rounded-full font-semibold text-white"
        >
          {initials(name)}
        </span>
      )}
      {active && (
        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-emerald-500">
          <span className="sr-only">Active now</span>
        </span>
      )}
    </span>
  );
};

export default Avatar;
