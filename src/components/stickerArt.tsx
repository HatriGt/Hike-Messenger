import React from 'react';
import type { StickerId } from '../stickers';

export const INK = '#12303f';
const HEART = 'M0 6C-9-1-7-9-2.5-9 0-9 0-6 0-6S0-9 2.5-9C7-9 9-1 0 6Z';

export const line = { fill: 'none', stroke: INK, strokeWidth: 4.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const Eyes = () => (
  <g className="st-blink">
    {[63, 97].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="70" rx="6" ry="8" fill={INK} />
        <circle cx={x + 2} cy="67" r="2.4" fill="#fff" />
      </g>
    ))}
  </g>
);
export const HappyEyes = () => <path d="M55 72q8-10 16 0M89 72q8-10 16 0" {...line} />;
export const SleepyEyes = () => <path d="M54 70q8 8 16 0M90 70q8 8 16 0" {...line} />;
export const Smile = () => <path d="M69 84q11 11 22 0" {...line} />;
export const Grin = () => (
  <>
    <path d="M65 82h30q-1 20-15 20T65 82Z" fill={INK} />
    <path d="M71 96q9-7 18 0-4 6-9 6t-9-6Z" fill="#ff7d8c" />
  </>
);
export const Blush = () => (
  <g fill="#f43f6b" opacity=".35">
    <ellipse cx="50" cy="84" rx="7" ry="4.5" />
    <ellipse cx="110" cy="84" rx="7" ry="4.5" />
  </g>
);
export const Heart: React.FC<{ x: number; y: number; size?: number; className?: string }> = ({ x, y, size = 1, className }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d={HEART} fill="#f43f6b" className={className} />
  </g>
);
export const Arm: React.FC<{ d: string; className?: string }> = ({ d, className }) => (
  <path d={d} className={className} fill="none" stroke="var(--limb)" strokeWidth="10" strokeLinecap="round" />
);
/** Faces are drawn around (80, 80). This moves one somewhere else, at another size. */
export const At: React.FC<{ x: number; y: number; s?: number; children: React.ReactNode }> = ({ x, y, s = 1, children }) => (
  <g transform={`translate(${x - 80 * s} ${y - 80 * s}) scale(${s})`}>{children}</g>
);
export const Spark: React.FC<{ x: number; y: number; s?: number; fill?: string }> = ({ x, y, s = 1, fill = '#ffd23f' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z" fill={fill} className="st-pop" />
  </g>
);

export interface Art {
  body: string;
  limb: string;
  /** How the whole character moves. */
  move?: string;
  behind?: React.ReactNode;
  /** Replaces the usual round character. */
  shape?: React.ReactNode;
  face: React.ReactNode;
}

const CAT = { body: '#ffb454', limb: '#e48f22' };
const CatHead: React.FC<{ fill?: string; stripe?: string }> = ({ fill = CAT.body, stripe = CAT.limb }) => (
  <>
    <path d="M41 46 35 16q-1-6 5-3l25 15q15-3 30 0l25-15q6-3 5 3l-6 30q12 14 11 33-3 39-50 39T30 79q-1-19 11-33Z" fill={fill} />
    <path d="M45 38 42 22l14 9ZM115 38l3-16-14 9Z" fill="#ff8d9c" />
    <path d="M80 30v14M68 32l3 11M92 32l-3 11M33 72h11M32 84h10M127 72h-11M128 84h-10" stroke={stripe} strokeWidth="5" strokeLinecap="round" />
  </>
);
const CatNose = () => (
  <>
    <path d="M75 80h10l-5 6Z" fill="#e2495b" stroke="#e2495b" strokeWidth="2" strokeLinejoin="round" />
    <path d="M44 88 26 85M44 95l-17 3M116 88l18-3M116 95l17 3" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
  </>
);
const CatMouth = () => <path d="M80 87q-1 8-10 7M80 87q1 8 10 7" {...line} strokeWidth="4" />;

const BALL = { body: '#d93a3a', limb: '#a82424' };
const Ball: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 80, y = 78, r = 44 }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 44})`}>
    <circle r="44" fill={BALL.body} />
    <path d="M-30-31Q-12 0-30 31M30-31Q12 0 30 31" fill="none" stroke="#fff" strokeWidth="3" />
    <path d="M-32-22l9-3M-28-10l9-1M-27 2h9M-28 13l9 2M32-22l-9-3M28-10l-9-1M27 2h-9M28 13l-9 2" stroke="#ffd0c9" strokeWidth="2.5" strokeLinecap="round" />
  </g>
);

export const PACK_ART = {
  // Billi, the cat
  purr: {
    ...CAT,
    move: 'st-breathe',
    behind: <><Heart x={22} y={34} size={1.3} className="st-float" /><Heart x={142} y={26} size={1.7} className="st-float" /></>,
    shape: <CatHead />,
    face: <><HappyEyes /><CatNose /><CatMouth /><Blush /></>,
  },
  meow: {
    ...CAT,
    move: 'st-bob',
    shape: <CatHead />,
    face: (
      <>
        <g className="st-blink">
          {[60, 100].map((x) => (
            <g key={x}><ellipse cx={x} cy="66" rx="12" ry="13" fill={INK} /><circle cx={x + 4} cy="61" r="4.5" fill="#fff" /><circle cx={x - 4} cy="71" r="2.4" fill="#fff" /></g>
          ))}
        </g>
        <CatNose /><ellipse cx="80" cy="96" rx="5" ry="6" fill={INK} />
        <path d="M52 124q0-14 12-14t12 14M84 124q0-14 12-14t12 14" fill="#fff3e0" stroke={CAT.limb} strokeWidth="3" />
      </>
    ),
  },
  nap: {
    body: '#a9b4cf',
    limb: '#7c89aa',
    move: 'st-breathe',
    shape: <CatHead fill="#a9b4cf" stripe="#7c89aa" />,
    face: (
      <>
        <SleepyEyes /><CatNose /><CatMouth />
        <path d="M22 96h116q8 0 8 8v14q0 10-10 10H24q-10 0-10-10v-14q0-8 8-8Z" fill="#5aa9f0" /><path d="M14 106h132" stroke="#fff" strokeWidth="5" />
        <path d="M124 40h12l-12 13h12M140 18h9l-9 10h9" {...line} stroke="#4a5b8c" className="st-float" />
      </>
    ),
  },
  judge: {
    body: '#6d7489',
    limb: '#474d61',
    shape: <CatHead fill="#6d7489" stripe="#474d61" />,
    face: (
      <>
        {[62, 98].map((x) => (<g key={x}><path d={`M${x - 11} 68h22q-1 12-11 12t-11-12Z`} fill="#e9f56a" /><path d={`M${x - 3} 68h6v10h-6Z`} fill={INK} /></g>))}
        <path d="M50 67h24M86 67h24M88 52q9-6 18-1" {...line} className="st-float" />
        <CatNose /><path d="M71 94h18" {...line} />
      </>
    ),
  },
  hiss: {
    body: '#ff8a5c',
    limb: '#cf4c1f',
    move: 'st-shake',
    behind: <path d="M80 2 92 18l18-10 2 20 21-2-7 19 20 6-13 16 16 13-18 10 8 18-20 1-2 20-18-9-19 14-19-14-18 9-2-20-20-1 8-18L1 82l16-13L4 53l20-6-7-19 21 2 2-20 18 10Z" fill="#e2495b" opacity=".85" />,
    shape: <CatHead fill="#ff8a5c" stripe="#cf4c1f" />,
    face: (
      <>
        <path d="M50 56l20 10M110 56 90 66" {...line} strokeWidth="6" /><circle cx="64" cy="73" r="5" fill={INK} /><circle cx="96" cy="73" r="5" fill={INK} />
        <CatNose /><path d="M64 91h32q0 18-16 18T64 91Z" fill={INK} /><path d="M68 91l4 8 4-8M84 91l4 8 4-8" fill="#fff" />
      </>
    ),
  },
  feed: {
    ...CAT,
    move: 'st-bob',
    shape: <CatHead />,
    face: (
      <>
        <Eyes /><CatNose /><CatMouth /><path d="M88 96q1 11 6 10t3-11" fill="#ff7d8c" />
        <g className="st-shake"><path d="M46 116q18-18 42-8l14-9v30l-14-9q-24 12-42-4Z" fill="#4cb3e8" stroke="#1f7fb5" strokeWidth="3" strokeLinejoin="round" /><circle cx="58" cy="114" r="3" fill={INK} /><path d="M72 108q5 6 0 13" fill="none" stroke="#1f7fb5" strokeWidth="3" /></g>
        <Arm d="M36 112l10 6" /><Arm d="M122 112l-12 6" />
      </>
    ),
  },

  // Desi Tadka
  samosa: {
    body: '#e9a13b',
    limb: '#b8741c',
    move: 'st-bob',
    behind: <path d="M56 22q-8-8 0-16M80 18q-8-8 0-16M104 22q-8-8 0-16" fill="none" stroke="#b9c6cf" strokeWidth="5" strokeLinecap="round" className="st-float" />,
    shape: <><path d="M80 28q6 0 10 7l44 74q6 12-8 14-46 7-92 0-14-2-8-14l44-74q4-7 10-7Z" fill="#e9a13b" /><path d="M34 112q46 8 92 0M46 121l6-8M66 124l3-9M92 124l-2-9M113 121l-5-8" fill="none" stroke="#b8741c" strokeWidth="4" strokeLinecap="round" /><path d="M80 40 66 64" stroke="#ffd591" strokeWidth="6" strokeLinecap="round" /></>,
    face: <At x={80} y={86} s={0.82}><HappyEyes /><Grin /><Blush /></At>,
  },
  auto: {
    body: '#ffc928',
    limb: '#168a4a',
    move: 'st-shake',
    behind: <path d="M-2 66h18M-4 82h14M2 98h12" fill="none" stroke="#9fb4c2" strokeWidth="5" strokeLinecap="round" className="st-float" />,
    shape: (
      <>
        <circle cx="48" cy="118" r="13" fill={INK} /><circle cx="48" cy="118" r="5" fill="#cfd8de" /><circle cx="116" cy="118" r="13" fill={INK} /><circle cx="116" cy="118" r="5" fill="#cfd8de" />
        <path d="M30 60Q34 24 66 22h38q26 2 32 36Z" fill="#ffc928" /><path d="M26 58h112q4 0 4 5l-2 40q-1 12-12 12H40q-12 0-13-12l-5-40q0-5 4-5Z" fill="#168a4a" /><path d="M50 32h52q14 2 18 22H42q2-18 8-22Z" fill="#cdefff" />
      </>
    ),
    face: (
      <>
        <g className="st-blink">{[56, 108].map((x) => (<g key={x}><circle cx={x} cy="78" r="12" fill="#fff3b0" /><circle cx={x + 2} cy="78" r="6" fill={INK} /></g>))}</g>
        <path d="M68 92q14 13 28 0" {...line} stroke="#fff" /><path d="M70 40l-8 10M84 40 74 52" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  cooker: {
    body: '#c4ced8',
    limb: '#8796a5',
    move: 'st-shake',
    behind: <g className="st-float" fill="#dfe8ee"><circle cx="66" cy="8" r="9" /><circle cx="82" cy="1" r="12" /><circle cx="98" cy="9" r="8" /></g>,
    shape: (
      <>
        <path d="M74 18h12v16H74Z" fill="#5f6d7a" /><path d="M42 50q4-18 38-18t38 18Z" fill="#9dabb8" /><path d="M112 46h38q6 0 6 6t-6 6h-38Z" fill="#33424f" />
        <path d="M34 50h92v54q0 20-20 20H54q-20 0-20-20Z" fill="#c4ced8" /><path d="M30 50h100v8H30Z" fill="#8796a5" /><path d="M44 66v34" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
      </>
    ),
    face: <At x={82} y={88} s={0.86}><path d="M55 63l13 7-13 7M105 63l-13 7 13 7" {...line} /><ellipse cx="80" cy="94" rx="10" ry="11" fill={INK} /><Blush /></At>,
  },
  laddoo: {
    body: '#ffa02e',
    limb: '#d9730d',
    move: 'st-jump',
    behind: <><Spark x={22} y={30} /><Spark x={140} y={26} s={1.3} fill="#f43f6b" /><Spark x={146} y={84} s={0.8} fill="#12b886" /><Spark x={12} y={82} s={0.8} fill="#2bb8ff" /></>,
    shape: <><circle cx="80" cy="74" r="45" fill="#ffa02e" /><path d="M52 48h.1M70 38h.1M94 40h.1M112 54h.1M40 70h.1M120 78h.1M50 104h.1M72 112h.1M98 110h.1M114 98h.1M82 50h.1" stroke="#d9730d" strokeWidth="8" strokeLinecap="round" /><path d="M66 32q14-10 26 1" stroke="#5bb84a" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M32 112h96l-10 14H42Z" fill="#f2e3d0" /></>,
    face: <At x={80} y={80} s={0.9}><HappyEyes /><Grin /><Blush /></At>,
  },
  mirchi: {
    body: '#e5262b',
    limb: '#a5141b',
    move: 'st-shake',
    behind: <path d="M38 40q-12 14-4 28 2-8 8-10 0 12 10 16M128 30q14 14 6 32-3-9-9-11 0 12-9 17" fill="#ff9a1f" className="st-pop" />,
    shape: <><path d="M58 40q26-16 50 2 14 14 8 40-8 36-52 46-10 1-5-7 12-16 3-34-14-30-4-47Z" fill="#e5262b" /><path d="M56 42q8-14 24-12 0-14 14-20l6 8q-8 4-8 13 14 2 18 13-28 8-54-2Z" fill="#3fae2a" /><path d="M66 56q-4 10 0 22" stroke="#ff8d86" strokeWidth="6" strokeLinecap="round" fill="none" /></>,
    face: <At x={88} y={76} s={0.66}><path d="M55 63l13 7-13 7M105 63l-13 7 13 7" {...line} strokeWidth="6" /><Grin /><path d="M84 98q0 16 8 15t5-15Z" fill="#ff7d8c" /></At>,
  },
  mango: {
    body: '#ffc02e',
    limb: '#e07a12',
    move: 'st-bob',
    shape: <><path d="M88 30q40 6 40 48-2 44-48 48-46-2-50-42-1-30 26-40 14-4 32-14Z" fill="#ffc02e" /><path d="M34 98q12 26 46 28 30-2 42-24-30 14-88-4Z" fill="#ff8f2e" opacity=".7" /><path d="M88 32q2-14 10-18" stroke="#8a5a2b" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M96 22q18-14 34 0-18 12-34 0Z" fill="#3fae2a" /></>,
    face: (
      <>
        <g className="st-drop"><path d="M46 66h68l-3 13q-2 8-11 8t-12-8l-3-6h-10l-3 6q-3 8-12 8t-11-8Z" fill={INK} /><path d="M56 71h8l-6 9ZM94 71h8l-6 9Z" fill="#fff" opacity=".45" /></g>
        <path d="M68 98q14 9 26-4" {...line} />
      </>
    ),
  },

  // Cricket Fever
  six: {
    ...BALL,
    move: 'st-jump',
    behind: <><path d="M2 128q26-6 40-34M14 134q30-4 48-26M0 108q18-6 28-24" fill="none" stroke="#ffb703" strokeWidth="6" strokeLinecap="round" className="st-shake" /><Spark x={140} y={26} s={1.3} /><Spark x={146} y={100} s={0.8} /></>,
    shape: <Ball x={88} y={66} />,
    face: <At x={88} y={68} s={0.72}><HappyEyes /><Grin /></At>,
  },
  howzat: {
    ...BALL,
    move: 'st-shake',
    behind: <><Arm d="M46 62Q26 44 28 16" /><Arm d="M114 62Q134 44 132 16" /><path d="M14 12 6 4M28 4V-6M146 12l8-8M132 4V-6" stroke="#ffb703" strokeWidth="5" strokeLinecap="round" className="st-pop" /></>,
    shape: <Ball y={80} />,
    face: <At x={80} y={80} s={0.78}><path d="M52 58l18 9M108 58l-18 9" {...line} strokeWidth="6" /><circle cx="64" cy="75" r="6" fill={INK} /><circle cx="96" cy="75" r="6" fill={INK} /><ellipse cx="80" cy="99" rx="14" ry="13" fill={INK} /><path d="M70 105q10-8 20 0-4 7-10 7t-10-7Z" fill="#ff7d8c" /></At>,
  },
  batting: {
    body: '#e8b877',
    limb: '#b98240',
    move: 'st-bob',
    behind: <g className="st-float"><Ball x={136} y={34} r={13} /></g>,
    shape: <><path d="M72 0h16v34H72Z" fill="#2f6bd6" /><path d="M72 8h16M72 17h16M72 26h16" stroke="#9cc0ff" strokeWidth="3" /><path d="M66 34h28q16 4 16 18v64q0 12-12 12H62q-12 0-12-12V52q0-14 16-18Z" fill="#e8b877" /><path d="M58 112h44" stroke="#d93a3a" strokeWidth="7" strokeLinecap="round" /><path d="M58 54v30" stroke="#ffe2b6" strokeWidth="5" strokeLinecap="round" /></>,
    face: <><At x={80} y={78} s={0.72}><Eyes /><Smile /><Blush /></At><Arm d="M50 88Q34 92 30 104" /><Arm d="M110 88Q126 84 130 70" className="st-wave" /></>,
  },
  out: {
    body: '#ffd9a0',
    limb: '#c98f45',
    behind: <g className="st-float" stroke="#c98f45" strokeWidth="7" strokeLinecap="round"><path d="M40 16 62 8M98 6l22 10" /></g>,
    shape: (
      <>
        <g stroke="#e9b365" strokeWidth="13" strokeLinecap="round"><path d="M80 44v82M50 48 36 122M110 48l14 74" /></g>
        <g className="st-shake"><Ball y={90} r={30} /></g>
      </>
    ),
    face: <At x={80} y={92} s={0.54}><path d="M54 62l12 12M66 62 54 74M94 62l12 12M106 62 94 74" {...line} strokeWidth="6.5" /><path d="M66 98q14-12 28 0" {...line} strokeWidth="6.5" /></At>,
  },
  champion: {
    body: '#ffc92e',
    limb: '#dd9a0a',
    move: 'st-jump',
    behind: <><Spark x={20} y={20} s={1.2} fill="#ffb703" /><Spark x={142} y={18} s={1.5} fill="#ffb703" /><Spark x={148} y={108} fill="#2bb8ff" /><Spark x={10} y={106} fill="#f43f6b" /></>,
    shape: <><path d="M44 40H26q-6 34 26 42M116 40h18q6 34-26 42" fill="none" stroke="#dd9a0a" strokeWidth="9" strokeLinecap="round" /><path d="M40 24h80q4 62-40 74Q36 86 40 24Z" fill="#ffc92e" /><path d="M72 94h16v14H72Z" fill="#dd9a0a" /><path d="M54 108h52v18H54Z" fill="#7a4a21" /><path d="M66 117h28" stroke="#ffc92e" strokeWidth="4" strokeLinecap="round" /><path d="M50 34q0 20 6 32" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".7" /></>,
    face: <At x={80} y={62} s={0.76}><HappyEyes /><Grin /><Blush /></At>,
  },
  toss: {
    body: '#f3c33c',
    limb: '#c28f12',
    move: 'st-float',
    behind: <path d="M26 122q-14-8-14-24M134 122q14-8 14-24" fill="none" stroke="#9fb4c2" strokeWidth="5" strokeLinecap="round" className="st-pop" />,
    shape: <><circle cx="80" cy="70" r="46" fill="#c28f12" /><circle cx="80" cy="66" r="46" fill="#f3c33c" /><circle cx="80" cy="66" r="37" fill="none" stroke="#c28f12" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" /></>,
    face: <At x={80} y={70} s={0.8}><Eyes /><path d="M70 90q10 6 20-4" {...line} /><path d="M54 54q8-7 17-2M90 50q9-4 17 3" {...line} /></At>,
  },

  // Festivals
  newyear: {
    body: '#f0476b',
    limb: '#b51f45',
    move: 'st-jump',
    behind: (
      <g className="st-pop" strokeWidth="5" strokeLinecap="round">
        <path d="M24 18v-12M24 42v12M12 30H0M36 30h12M15 21l-8-8M33 39l8 8M33 21l8-8M15 39l-8 8" stroke="#ffb703" /><path d="M138 24V12M138 48v12M126 36h-12M150 36h12M129 27l-8-8M147 45l8 8M147 27l8-8M129 45l-8 8" stroke="#2bb8ff" />
      </g>
    ),
    shape: <><path d="M66 118q-6 12-2 18 6-8 10-8 2 10 6 14 4-4 6-14 4 0 10 8 4-6-2-18Z" fill="#ff9a1f" /><path d="M54 84 38 112l22-4M106 84l16 28-22-4" fill="#ffb703" stroke="#ffb703" strokeWidth="5" strokeLinejoin="round" /><path d="M80 2q30 26 30 66 0 28-8 50H58q-8-22-8-50Q50 28 80 2Z" fill="#f0476b" /><path d="M80 2q14 12 22 28H58Q66 14 80 2Z" fill="#ffd23f" /><path d="M56 108h48" stroke="#fff" strokeWidth="6" /></>,
    face: <At x={80} y={74} s={0.74}><HappyEyes /><Grin /><Blush /></At>,
  },
  diya: {
    body: '#d9652b',
    limb: '#a8431a',
    move: 'st-breathe',
    behind: <><circle cx="80" cy="36" r="38" fill="#ffd772" opacity=".4" className="st-pop" /><Spark x={24} y={44} s={0.9} /><Spark x={136} y={40} s={1.1} /></>,
    shape: <><path d="M80-2q26 34 14 52-6 8-14 8t-14-8Q54 32 80-2Z" fill="#ff9a1f" className="st-shake" /><path d="M80 22q12 18 6 28-6 6-12 0-6-10 6-28Z" fill="#fff0a8" /><path d="M16 62q64 24 128 0-4 62-64 62T16 62Z" fill="#d9652b" /><path d="M28 76q52 18 104 0" fill="none" stroke="#ffd23f" strokeWidth="6" strokeLinecap="round" strokeDasharray=".1 13" /></>,
    face: <At x={80} y={98} s={0.7}><HappyEyes /><Smile /><Blush /></At>,
  },
  holi: {
    body: '#fff',
    limb: '#ff5d8f',
    move: 'st-jump',
    behind: <g className="st-pop"><circle cx="20" cy="36" r="13" fill="#ff5d8f" /><circle cx="6" cy="54" r="5" fill="#ff5d8f" /><circle cx="140" cy="28" r="15" fill="#4cc9f0" /><circle cx="154" cy="50" r="6" fill="#4cc9f0" /><circle cx="144" cy="104" r="12" fill="#ffd23f" /><circle cx="16" cy="104" r="11" fill="#57d36a" /></g>,
    shape: <><path d="M80 28c32 0 50 18 50 45s-19 45-50 45-50-18-50-45 19-45 50-45Z" fill="#fdf6ee" stroke="#e8d8c6" strokeWidth="2" /><path d="M36 50q14-20 38-21 4 16-10 20-8 12-28 1Z" fill="#ff5d8f" /><path d="M94 30q28 6 34 30-14 6-20-6-16-4-14-24Z" fill="#4cc9f0" /><path d="M34 92q12-8 20 2 12 2 8 20-20-4-28-22Z" fill="#57d36a" /><path d="M98 115q2-18 16-16 6-8 13-6-6 16-29 22Z" fill="#ffc21a" /></>,
    face: <><HappyEyes /><Grin /></>,
  },
  eid: {
    body: '#ffe08a',
    limb: '#d9a520',
    move: 'st-bob',
    behind: <><Spark x={134} y={22} s={1.2} /><Spark x={112} y={4} s={0.7} /></>,
    shape: <path d="M92 10Q40 14 32 66q-2 52 54 60 26 2 42-14-38 4-50-28-10-42 26-70 0-5-12-4Z" fill="#ffe08a" />,
    face: (
      <>
        <path d="M44 66q6-8 13 0M44 88q8 8 17-1" {...line} />
        <g className="st-wave"><path d="M118 34v18" stroke="#8a5a2b" strokeWidth="3" /><path d="M106 56h24l6 12-4 30h-28l-4-30Z" fill="#12a58a" /><path d="M110 70h16v20h-16Z" fill="#fff0a8" /><path d="M108 50h20l4 7h-28ZM104 98h28v7h-28Z" fill="#d9a520" /></g>
      </>
    ),
  },
  xmas: {
    body: '#2f9e55',
    limb: '#1c7440',
    move: 'st-bob',
    shape: <><path d="M70 112h20v16H70Z" fill="#8a5a2b" /><path d="m80 8 26 32H94l28 34h-14l24 42H28l24-42H38l28-34H54Z" fill="#2f9e55" stroke="#2f9e55" strokeWidth="7" strokeLinejoin="round" /><path d="M58 46q20 12 42 0M42 108q38 14 76 0" fill="none" stroke="#ffd23f" strokeWidth="4" strokeLinecap="round" /><path d="M46 100h.1M114 100h.1M64 40h.1M100 34h.1" stroke="#f43f6b" strokeWidth="11" strokeLinecap="round" /></>,
    face: <><g transform="translate(80 6) scale(1.5)"><path d="M0-10 3-3 10-3 5 2 7 9 0 5-7 9-5 2-10-3-3-3Z" fill="#ffc21a" className="st-pop" /></g><At x={80} y={84} s={0.7}><Eyes /><Smile /><Blush /></At></>,
  },
  kite: {
    body: '#4c7df0',
    limb: '#2b55c0',
    move: 'st-bob',
    behind: <path d="M86 112q18 10 4 20t10 18" fill="none" stroke="#f43f6b" strokeWidth="5" strokeLinecap="round" className="st-shake" />,
    shape: <><path d="M80 4 132 62 80 116 28 62Z" fill="#4c7df0" stroke="#4c7df0" strokeWidth="6" strokeLinejoin="round" /><path d="M80 4 28 62h104Z" fill="#ffc21a" stroke="#ffc21a" strokeWidth="6" strokeLinejoin="round" /><path d="M80 4v112M28 62q52-22 104 0" fill="none" stroke="#fff" strokeWidth="3" /></>,
    face: <At x={80} y={66} s={0.72}><Eyes /><Grin /><Blush /></At>,
  },
} satisfies Partial<Record<StickerId, Art>>;
