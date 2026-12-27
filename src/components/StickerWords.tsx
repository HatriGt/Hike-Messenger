import React, { useId } from 'react';
import type { StickerId } from '../stickers';

/** How wide a letter is on average, for its height. */
const FONTS = {
  Chewy: 0.5,
  'Lilita One': 0.53,
  Bangers: 0.5,
  Pacifico: 0.5,
} as const;
/** The upper and lower half of the letters, and their thick edge. */
const INKS = {
  red: ['#ff5a63', '#e8233f', '#8f0f2a'],
  orange: ['#ff9a2e', '#f56b0c', '#983400'],
  gold: ['#ffd23f', '#ffae00', '#8a4300'],
  green: ['#5bd769', '#1fae4f', '#0a5a2c'],
  teal: ['#36dcc0', '#0cae97', '#04594f'],
  blue: ['#4cc4ff', '#0f97f2', '#0a4c94'],
  purple: ['#a974ff', '#7d3cf0', '#3d1391'],
  pink: ['#ff83bd', '#f43f90', '#911152'],
  brown: ['#c98a4e', '#9a5a26', '#4d2708'],
} as const;
export type Look = [font: keyof typeof FONTS, ink: keyof typeof INKS];

const LOOKS: Partial<Record<StickerId, Look>> = {
  newyear: ['Lilita One', 'gold'], xmas: ['Lilita One', 'red'], kite: ['Bangers', 'orange'], holi: ['Chewy', 'pink'], eid: ['Lilita One', 'green'], diya: ['Lilita One', 'orange'],
  purr: ['Chewy', 'orange'], meow: ['Chewy', 'pink'], nap: ['Chewy', 'blue'], judge: ['Lilita One', 'purple'], hiss: ['Bangers', 'red'], feed: ['Chewy', 'blue'],
  samosa: ['Lilita One', 'orange'], auto: ['Bangers', 'green'], cooker: ['Bangers', 'red'], laddoo: ['Lilita One', 'pink'], mirchi: ['Bangers', 'red'], mango: ['Chewy', 'green'],
  howzat: ['Bangers', 'red'], six: ['Bangers', 'gold'], champion: ['Lilita One', 'purple'], out: ['Bangers', 'red'], toss: ['Lilita One', 'blue'], batting: ['Bangers', 'blue'],
  hi: ['Lilita One', 'gold'], thanks: ['Chewy', 'pink'], done: ['Lilita One', 'green'], chai: ['Chewy', 'brown'], sorry: ['Chewy', 'blue'], night: ['Chewy', 'purple'],
  lol: ['Lilita One', 'orange'], cool: ['Lilita One', 'blue'], party: ['Bangers', 'pink'], omg: ['Bangers', 'teal'], angry: ['Bangers', 'red'], cry: ['Chewy', 'blue'],
  love: ['Pacifico', 'pink'], kiss: ['Pacifico', 'red'], hug: ['Chewy', 'orange'], miss: ['Pacifico', 'purple'], rose: ['Pacifico', 'red'], broken: ['Chewy', 'purple'],
  study: ['Lilita One', 'green'], bunk: ['Bangers', 'orange'], late: ['Bangers', 'orange'], hungry: ['Chewy', 'red'], notes: ['Lilita One', 'teal'], chill: ['Lilita One', 'blue'],
  morning: ['Lilita One', 'blue'], wakeup: ['Bangers', 'pink'], howru: ['Lilita One', 'orange'], whatever: ['Pacifico', 'purple'], gossip: ['Lilita One', 'pink'], letsgo: ['Bangers', 'red'],
  jaan: ['Pacifico', 'pink'], bunny: ['Chewy', 'pink'], hero: ['Bangers', 'red'], cutie: ['Chewy', 'orange'], queen: ['Pacifico', 'purple'], shona: ['Pacifico', 'orange'],
};

/** "Happy New Year" becomes a line above the drawing and one below. A single word goes below. */
export function twoLines(label: string): [string, string] {
  const words = label.split(' ');
  if (words.length < 2) return ['', label];
  let best = 1;
  const uneven = (at: number) => Math.abs(words.slice(0, at).join(' ').length - words.slice(at).join(' ').length);
  for (let at = 2; at < words.length; at++) if (uneven(at) < uneven(best)) best = at;
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/** Letters don't stand quite straight when they are drawn by hand. */
const WOBBLE = '-5 4 -3 5 -4 3 -5 4 -3 5 -4 3 -5 4';

interface LineProps {
  words: string;
  look: Look;
  size: number;
  /** The line the letters stand on. */
  path: string;
  edge?: boolean;
}

/** Chunky two-coloured letters along a bent line. */
export const Lettering: React.FC<LineProps> = ({ words, look: [font, ink], size, path, edge }) => {
  const line = useId().replace(/:/g, '');
  const [light, deep, dark] = INKS[ink];
  const text = (props: React.SVGProps<SVGTextElement>) => (
    <text fontFamily={`'${font}'`} fontSize={size} textAnchor="middle" rotate={font === 'Pacifico' ? undefined : WOBBLE} letterSpacing={font === 'Bangers' ? 2 : undefined} strokeLinejoin="round" {...props}>
      <textPath href={`#${line}`} startOffset="50%">
        {words}
      </textPath>
    </text>
  );
  return (
    <g>
      <defs>
        <path id={line} d={path} />
        <linearGradient id={`${line}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".54" stopColor={light} />
          <stop offset=".54" stopColor={deep} />
        </linearGradient>
      </defs>
      {edge ? (
        text({ className: 'words-edge' })
      ) : (
        <>
          {text({ fill: dark, stroke: dark, strokeWidth: size * 0.13, transform: `translate(0 ${size * 0.045})` })}
          {text({ fill: `url(#${line}-fill)` })}
        </>
      )}
    </g>
  );
};

/** One line above the drawing and one below it. */
const StickerWords: React.FC<{ id: StickerId; label: string; edge?: boolean }> = ({ id, label, edge }) => {
  const look = LOOKS[id];
  if (!look) return null;
  const script = look[0] === 'Pacifico';
  return twoLines(label).map((words, i) => {
    if (!words) return null;
    const alone = label === words;
    const size = Math.min(alone ? 46 : 41, (alone ? 150 : 146) / (words.length * FONTS[look[0]])) * (script ? 0.9 : 1);
    const path = i === 0 ? 'M-24 40Q80 17 184 40' : script ? 'M-24 134Q80 156 184 134' : 'M-24 138Q80 160 184 138';
    return <Lettering key={i} words={words} look={look} size={size} path={path} edge={edge} />;
  });
};

export default StickerWords;
