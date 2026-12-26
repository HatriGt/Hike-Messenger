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
type Look = [font: keyof typeof FONTS, ink: keyof typeof INKS];

const LOOKS: Record<StickerId, Look> = {
  newyear: ['Lilita One', 'gold'], xmas: ['Lilita One', 'red'], kite: ['Bangers', 'orange'], holi: ['Chewy', 'pink'], eid: ['Lilita One', 'green'], diya: ['Lilita One', 'orange'],
  purr: ['Chewy', 'orange'], meow: ['Chewy', 'pink'], nap: ['Chewy', 'blue'], judge: ['Lilita One', 'purple'], hiss: ['Bangers', 'red'], feed: ['Chewy', 'blue'],
  samosa: ['Lilita One', 'orange'], auto: ['Bangers', 'green'], cooker: ['Bangers', 'red'], laddoo: ['Lilita One', 'pink'], mirchi: ['Bangers', 'red'], mango: ['Chewy', 'green'],
  howzat: ['Bangers', 'red'], six: ['Bangers', 'gold'], champion: ['Lilita One', 'purple'], out: ['Bangers', 'red'], toss: ['Lilita One', 'blue'], batting: ['Bangers', 'blue'],
  hi: ['Lilita One', 'gold'], thanks: ['Chewy', 'pink'], done: ['Lilita One', 'green'], chai: ['Chewy', 'brown'], sorry: ['Chewy', 'blue'], night: ['Chewy', 'purple'],
  lol: ['Lilita One', 'orange'], cool: ['Lilita One', 'blue'], party: ['Bangers', 'pink'], omg: ['Bangers', 'teal'], angry: ['Bangers', 'red'], cry: ['Chewy', 'blue'],
  love: ['Pacifico', 'pink'], kiss: ['Pacifico', 'red'], hug: ['Chewy', 'orange'], miss: ['Pacifico', 'purple'], rose: ['Pacifico', 'red'], broken: ['Chewy', 'purple'],
  study: ['Lilita One', 'green'], bunk: ['Bangers', 'orange'], late: ['Bangers', 'orange'], hungry: ['Chewy', 'red'], notes: ['Lilita One', 'teal'], chill: ['Lilita One', 'blue'],
  dogyes: ['Bangers', 'green'], dogthanks: ['Chewy', 'purple'], dogsorry: ['Chewy', 'blue'], dogmiss: ['Pacifico', 'pink'], dogsleepy: ['Chewy', 'purple'], doghungry: ['Lilita One', 'red'],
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

/** Chunky letters that bend around the drawing. */
const StickerWords: React.FC<{ id: StickerId; label: string; edge?: boolean }> = ({ id, label, edge }) => {
  const key = useId().replace(/:/g, '');
  const [font, ink] = LOOKS[id];
  const [light, deep, dark] = INKS[ink];
  const script = font === 'Pacifico';
  return twoLines(label).map((words, i) => {
    if (!words) return null;
    const bottom = i === 1;
    const alone = label === words;
    const size = Math.min(alone ? 46 : 41, (alone ? 150 : 146) / (words.length * FONTS[font])) * (script ? 0.9 : 1);
    const line = `${key}${i}`;
    const text = (props: React.SVGProps<SVGTextElement>) => (
      <text fontFamily={`'${font}'`} fontSize={size} textAnchor="middle" rotate={script ? undefined : WOBBLE} letterSpacing={font === 'Bangers' ? 2 : undefined} strokeLinejoin="round" {...props}>
        <textPath href={`#${line}`} startOffset="50%">
          {words}
        </textPath>
      </text>
    );
    return (
      <g key={i}>
        <defs>
          <path id={line} d={bottom ? (script ? 'M-24 134Q80 156 184 134' : 'M-24 138Q80 160 184 138') : 'M-24 40Q80 17 184 40'} />
        </defs>
        {edge ? (
          text({ className: 'words-edge' })
        ) : (
          <>
            <linearGradient id={`${line}g`} x1="0" y1="0" x2="0" y2="1">
              <stop offset=".54" stopColor={light} />
              <stop offset=".54" stopColor={deep} />
            </linearGradient>
            {text({ fill: dark, stroke: dark, strokeWidth: 5.500, transform: 'translate(0 1.800)' })}
            {text({ fill: `url(#${line}g)` })}
          </>
        )}
      </g>
    );
  });
};

export default StickerWords;
