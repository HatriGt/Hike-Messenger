import React from 'react';
import type { StickerId } from '../stickers';
import { type Art, Arm, At, Blush, Eyes, Grin, HappyEyes, Heart, INK, line, SleepyEyes, Smile, Spark } from './stickerArt';

/** Three packs whose words matter as much as the drawing. */

const DOG = { body: '#fff6e8', limb: '#b8683a' };
const Dog: React.FC<{ ears?: 'down' | 'up' }> = ({ ears = 'down' }) => (
  <>
    {ears === 'down' ? (
      <path d="M46 34q-28 0-31 34-1 34 14 37 13 0 17-32ZM114 34q28 0 31 34 1 34-14 37-13 0-17-32Z" fill="#8f4a22" />
    ) : (
      <path d="M50 40Q30 4 14 14q-8 16 20 46ZM110 40q20-36 36-26 8 16-20 46Z" fill="#8f4a22" />
    )}
    <path d="M80 24c31 0 45 21 45 48 0 30-18 48-45 48S35 102 35 72c0-27 14-48 45-48Z" fill="#fff6e8" />
    <path d="M84 24q42 2 41 50-1 13-11 17-19 2-25-20-4-16-5-47Z" fill="#c9793f" />
    <path d="M59 92q0-15 21-15t21 15q0 23-21 23T59 92Z" fill="#fff" />
  </>
);
const Nose = () => (
  <>
    <path d="M69 80q0-6 11-6t11 6q-1 9-11 10-10-1-11-10Z" fill={INK} />
    <path d="M75 79q3-2 6-1" fill="none" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" />
  </>
);
const Muzzle = () => <path d="M80 90v5M66 95q7 9 14 0 7 9 14 0" {...line} strokeWidth="4" />;
const Paws = () => <path d="M44 126q-3-20 13-20t13 20M90 126q-3-20 13-20t13 20" fill="#fff6e8" stroke="#dcb894" strokeWidth="3" strokeLinecap="round" />;

const Cloud: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M-20 10a11 11 0 0 1-2-22 16 16 0 0 1 30-5 13 13 0 0 1 12 27Z" fill="#cfe9fb" />
);
const Sun = () => (
  <g className="st-spin">
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d="M71 24 80 4l9 20Z" fill={i % 2 ? '#ffb000' : '#ff8a1f'} stroke={i % 2 ? '#ffb000' : '#ff8a1f'} strokeWidth="4" strokeLinejoin="round" transform={`rotate(${i * 30} 80 76)`} />
    ))}
  </g>
);

export const LETTER_ART = {
  // Bruno, the dog
  dogyes: {
    ...DOG,
    move: 'st-jump',
    shape: <Dog ears="up" />,
    face: <><Eyes /><path d="M64 92h32q0 24-16 24T64 92Z" fill={INK} /><path d="M71 104q9-5 18 0v10q-9 9-18 0Z" fill="#ff7d8c" /><Nose /></>,
  },
  dogthanks: {
    ...DOG,
    move: 'st-bob',
    shape: <Dog />,
    face: <><HappyEyes /><Nose /><Muzzle /><path d="M52 116 80 126l28-10v20l-28-10-28 10Z" fill="#8b5cf6" stroke="#8b5cf6" strokeWidth="5" strokeLinejoin="round" /><circle cx="80" cy="126" r="7" fill="#6a3bd6" /></>,
  },
  dogsorry: {
    ...DOG,
    move: 'st-breathe',
    shape: <Dog />,
    face: (
      <>
        {[60, 100].map((x) => <g key={x}><ellipse cx={x} cy="66" rx="10" ry="11" fill={INK} /><circle cx={x + 3} cy="61" r="4" fill="#fff" /><circle cx={x - 3} cy="70" r="2" fill="#fff" /></g>)}
        <path d="M46 50q8-7 17-7M114 50q-8-7-17-7" {...line} /><Nose /><path d="M71 101q9-7 18 0" {...line} /><path d="M50 80q-6 9-1 13 7 1 6-6Z" fill="#38b6ff" className="st-drip" /><Paws />
      </>
    ),
  },
  dogmiss: {
    ...DOG,
    move: 'st-breathe',
    behind: <><Heart x={18} y={30} size={1.7} className="st-float" /><Heart x={144} y={24} size={2.1} className="st-float" /></>,
    shape: <Dog />,
    face: <><Eyes /><path d="M50 52l12-4M110 52l-12-4" {...line} /><Nose /><Muzzle /><g transform="translate(80 118) scale(2.900)"><path d="M0 6C-9-1-7-9-2.500-9 0-9 0-6 0-6S0-9 2.500-9C7-9 9-1 0 6Z" fill="#f43f6b" className="st-pop" /></g></>,
  },
  dogsleepy: {
    ...DOG,
    move: 'st-breathe',
    shape: <Dog />,
    face: <><SleepyEyes /><Nose /><ellipse cx="80" cy="102" rx="9" ry="10" fill={INK} /><path d="M126 34h14l-14 15h14M144 10h10l-10 11h10" {...line} stroke="#5a22b8" className="st-float" /></>,
  },
  doghungry: {
    ...DOG,
    move: 'st-bob',
    shape: <Dog />,
    face: <><Eyes /><Nose /><path d="M68 94h24v13q-12 13-24 0Z" fill="#ff7d8c" /><path d="M80 95v13" stroke="#d94c62" strokeWidth="3" strokeLinecap="round" /><path d="M38 114h84l-7 20q-1 4-5 4H50q-4 0-5-4Z" fill="#19a9ff" /><path d="M44 114q8-11 18-3 9-11 19 0 9-10 18 0 9-7 17 3Z" fill="#9a5526" /></>,
  },
  // Everyday phrases
  morning: {
    body: '#ffc21a',
    limb: '#ff8a1f',
    behind: <Sun />,
    shape: <circle cx="80" cy="76" r="44" fill="#ffd23f" />,
    face: <><HappyEyes /><Grin /><Blush /><Cloud x={132} y={112} s={1.1} /><Cloud x={30} y={116} s={0.8} /></>,
  },
  wakeup: {
    body: '#ff4b5c',
    limb: '#c81e3a',
    move: 'st-shake',
    behind: <><path d="M52 112 40 128M108 112l12 16" stroke="#c81e3a" strokeWidth="10" strokeLinecap="round" /><path d="M24 48Q22 20 54 20ZM136 48q2-28-30-28Z" fill="#ffc21a" stroke="#ffc21a" strokeWidth="6" strokeLinejoin="round" /><path d="M80 26V14" stroke="#c81e3a" strokeWidth="9" strokeLinecap="round" /></>,
    shape: <><circle cx="80" cy="76" r="50" fill="#ff4b5c" /><circle cx="80" cy="76" r="39" fill="#fff" /><path d="M80 42v5M80 105v5M46 76h5M109 76h5" stroke="#c9d3de" strokeWidth="4" strokeLinecap="round" /></>,
    face: <><Eyes /><ellipse cx="80" cy="93" rx="9" ry="10" fill={INK} /><path d="M10 78H0M14 98 6 104M150 78h10M146 98l8 6" stroke="#ff8a1f" strokeWidth="5" strokeLinecap="round" /></>,
  },
  howru: {
    body: '#22c7a9',
    limb: '#0b8f78',
    behind: <Arm d="M122 82q22-6 22-34" className="st-wave" />,
    face: <><path d="M54 54q9-8 18-2M90 48q9-5 18 3" {...line} /><Eyes /><Smile /></>,
  },
  whatever: {
    body: '#c084fc',
    limb: '#8b3fd1',
    move: 'st-bob',
    behind: <Arm d="M38 88Q16 78 20 50" />,
    face: <>{[62, 98].map((x) => <g key={x}><circle cx={x} cy="70" r="12" fill="#fff" /><circle cx={x + 2} cy="63" r="5" fill={INK} /><path d={`M${x - 13} 66q13-12 26 0Z`} fill="#8b3fd1" /></g>)}<path d="M70 95q12-6 22 1" {...line} /></>,
  },
  gossip: {
    body: '#ff7ab8',
    limb: '#d13b84',
    behind: <><path d="M122 6h22q14 0 14 13t-14 13h-3l-9 10-1-10h-9q-14 0-14-13t14-13Z" fill="#6a2fd0" /><path d="M122 19h.1M133 19h.1M144 19h.1" stroke="#fff" strokeWidth="6" strokeLinecap="round" className="st-pop" /></>,
    face: <><path d="M52 58q9-10 20-4M90 52q10-6 18 4" {...line} /><Eyes /><path d="M67 84q12 14 26-2" {...line} /></>,
  },
  letsgo: {
    body: '#ff8a1f',
    limb: '#c94f00',
    move: 'st-jump',
    behind: <><Arm d="M42 92Q22 104 18 122" /><Arm d="M118 74Q140 58 138 26" /><circle cx="138" cy="24" r="10" fill="#c94f00" /><path d="M118 10l-6-8M140 4V-6M158 14l8-6" stroke="#ffc21a" strokeWidth="5" strokeLinecap="round" className="st-pop" /></>,
    face: <><path d="M52 56l16 5M108 56l-16 5" {...line} /><Eyes /><Grin /></>,
  },
  // Pet names
  jaan: {
    body: '#f43f6b',
    limb: '#c81e4a',
    move: 'st-breathe',
    behind: <><Heart x={16} y={44} size={1.4} className="st-float" /><Heart x={146} y={36} size={1.7} className="st-float" /></>,
    shape: <><path d="M80 126C18 86 22 30 54 30c18 0 26 18 26 18s8-18 26-18c32 0 36 56-26 96Z" fill="#f43f6b" /><path d="M42 58q2-14 14-15" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".6" /></>,
    face: <><HappyEyes /><Smile /></>,
  },
  bunny: {
    body: '#ffd3e6',
    limb: '#f49ac1',
    move: 'st-bob',
    shape: <><path d="M58 50Q34-14 50-14 70-14 72 44ZM102 50q24-64 8-64Q90-14 88 44Z" fill="#fff" stroke="#f49ac1" strokeWidth="4" /><path d="M59 36Q46-2 53-3q9 2 11 37ZM101 36q13-38 6-39-9 2-11 37Z" fill="#ffb3d1" /><path d="M80 36c29 0 46 17 46 42s-18 42-46 42-46-17-46-42 17-42 46-42Z" fill="#fff" stroke="#f49ac1" strokeWidth="4" /></>,
    face: <><Eyes /><path d="M74 81h12l-6 7Z" fill="#f43f6b" stroke="#f43f6b" strokeWidth="2" strokeLinejoin="round" /><path d="M80 88v5M69 93q5 7 11 0 6 7 11 0" {...line} strokeWidth="4" /><Blush /></>,
  },
  hero: {
    body: '#2bb8ff',
    limb: '#0b8fdc',
    move: 'st-bob',
    behind: <><path d="M50 60 8 132q36-10 72-6 36-4 72 6L110 60Z" fill="#e11d48" stroke="#e11d48" strokeWidth="5" strokeLinejoin="round" className="st-shake" /><Arm d="M42 94Q28 92 24 80" /><Arm d="M118 94q14-2 18-14" /></>,
    face: <><path d="M44 62q18-9 36 1 18-10 36-1-1 22-19 21-12-1-17-10-5 9-17 10-18 1-19-21Z" fill="#12489c" /><path d="M56 70q7-6 14 0M90 70q7-6 14 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><path d="M68 94q14 9 26-4" {...line} /></>,
  },
  cutie: {
    body: '#ffc46b',
    limb: '#d98324',
    move: 'st-bob',
    shape: <><path d="M26 74h108l-11 42q-2 8-10 8H47q-8 0-10-8Z" fill="#e39a3b" /><path d="M46 80l5 42M66 80l2 44M94 80l-2 44M114 80l-5 42" stroke="#c97f22" strokeWidth="4" /><path d="M20 72q2-44 60-44t60 44q0 9-9 9-7 0-10-6-4 8-13 8-8 0-12-7-6 8-16 8t-16-8q-4 7-12 7-9 0-13-8-3 6-10 6-9 0-9-9Z" fill="#ffd58c" /><path d="M58 24q-8-9 0-17M80 20q-8-9 0-17M102 24q-8-9 0-17" fill="none" stroke="#b9c6d6" strokeWidth="5" strokeLinecap="round" className="st-steam" /></>,
    face: <At x={80} y={64} s={0.72}><Eyes /><Smile /><Blush /></At>,
  },
  queen: {
    body: '#ff8fc0',
    limb: '#d13b84',
    behind: <><Spark x={18} y={46} s={1.2} /><Spark x={146} y={56} s={1} fill="#ff5ca8" /><path d="M48 44 42 8l20 16L80 0l18 24 20-16-6 36Z" fill="#ffc21a" stroke="#ffc21a" strokeWidth="5" strokeLinejoin="round" /><circle cx="80" cy="24" r="5" fill="#f43f6b" /></>,
    face: <><SleepyEyes /><path d="M52 74l-7 3M57 79l-5 6M108 74l7 3M103 79l5 6" stroke={INK} strokeWidth="3.500" strokeLinecap="round" /><path d="M68 91q5-6 12-2 7-4 12 2-12 12-24 0Z" fill="#c81e4a" /></>,
  },
  shona: {
    body: '#ffd23f',
    limb: '#e0a100',
    move: 'st-breathe',
    behind: <><Spark x={20} y={40} s={1.3} /><Spark x={142} y={30} s={1.5} /><Spark x={144} y={112} s={1} /></>,
    face: <><Heart x={62} y={72} size={1.35} className="st-pop" /><Heart x={98} y={72} size={1.35} className="st-pop" /><Smile /></>,
  },
} satisfies Partial<Record<StickerId, Art>>;
