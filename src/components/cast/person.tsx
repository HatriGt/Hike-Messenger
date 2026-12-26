import React, { useId } from 'react';
import { BROWS, DARK, Heart, Inner, type Mood, Mouth, type Point, Stroke, wide } from './parts';

/**
 * Everyone in the stickers: one way of drawing a face, with their own skin, hair and clothes.
 * The head is big and the shoulders are small, so a mood still reads when the sticker is tiny.
 */

type Cut = 'braid' | 'jasmine' | 'waves' | 'bun' | 'curls' | 'pony' | 'fringe' | 'quiff' | 'mass' | 'mane' | 'floppy' | 'slick' | 'curly';
type Outfit = 'kurti' | 'saree' | 'gown' | 'hoodie' | 'shirt' | 'veshti' | 'tux' | 'jacket' | 'sherwani' | 'hero';
type Extra = 'bindi' | 'jhumka' | 'tikka' | 'nosepin' | 'marigold' | 'rose' | 'sandal' | 'pearls' | 'beard' | 'moustache' | 'twirl';

interface Style {
  girl?: boolean;
  /** Where the light falls, the skin itself, and its outline. */
  skin: [string, string, string];
  hair: [light: string, dark: string];
  eyes: [dark: string, light: string];
  lip: string;
  cut: Cut;
  wear: Outfit;
  has: Extra[];
}

const BLACK: Style['hair'] = ['#5b3a4d', '#23131f'];
const BROWN: Style['eyes'] = ['#3b1a10', '#b0683a'];

const PEOPLE = {
  meenu: { girl: true, skin: ['#ffe6cf', '#ffcda4', '#d18a5f'], hair: BLACK, eyes: BROWN, lip: '#e0365c', cut: 'braid', wear: 'kurti', has: ['bindi', 'jhumka', 'marigold'] },
  bunty: { skin: ['#ffdcb8', '#f3b684', '#b97546'], hair: ['#6b4436', '#2a1814'], eyes: BROWN, lip: '#b0483a', cut: 'quiff', wear: 'hoodie', has: [] },
  // Kollywood
  malar: { girl: true, skin: ['#ffdfbb', '#f6bd8b', '#bd7a4a'], hair: BLACK, eyes: ['#2e130c', '#9c5630'], lip: '#d62f50', cut: 'jasmine', wear: 'saree', has: ['bindi', 'jhumka', 'nosepin'] },
  kathir: { skin: ['#edb88c', '#d6945f', '#96592f'], hair: ['#4c3a3c', '#1c1216'], eyes: BROWN, lip: '#9c3f36', cut: 'mass', wear: 'shirt', has: ['twirl'] },
  // Tollywood
  sitara: { girl: true, skin: ['#ffeada', '#ffd3b3', '#d69270'], hair: ['#7a4a3f', '#33191a'], eyes: ['#43210f', '#c98240'], lip: '#e23b6d', cut: 'bun', wear: 'saree', has: ['bindi', 'jhumka', 'tikka'] },
  arjun: { skin: ['#ffd9b2', '#eeae7a', '#b06e3e'], hair: ['#5f3d33', '#231412'], eyes: BROWN, lip: '#a8443a', cut: 'mane', wear: 'shirt', has: ['beard'] },
  // Bollywood
  simi: { girl: true, skin: ['#ffeede', '#ffd8bb', '#d99877'], hair: ['#a5643c', '#4a2417'], eyes: ['#4a2a10', '#d39a4c'], lip: '#e5316b', cut: 'waves', wear: 'saree', has: ['jhumka'] },
  rohan: { skin: ['#ffe3c8', '#fbc79c', '#c5865b'], hair: ['#6e4433', '#2c1713'], eyes: ['#3b2110', '#b3803f'], lip: '#c0504a', cut: 'floppy', wear: 'jacket', has: [] },
  // Hollywood
  ruby: { girl: true, skin: ['#fff1e8', '#ffdfd0', '#dfa08c'], hair: ['#ffd98a', '#d8913a'], eyes: ['#0f4f7d', '#5cc7ee'], lip: '#dd1f3f', cut: 'waves', wear: 'gown', has: ['pearls'] },
  max: { skin: ['#c98b62', '#a9693f', '#6d3d21'], hair: ['#4b3734', '#19100f'], eyes: ['#2a120a', '#8f5a30'], lip: '#7e3029', cut: 'slick', wear: 'tux', has: ['moustache'] },
  // Mollywood
  ammu: { girl: true, skin: ['#ffe2c4', '#f9c597', '#c08053'], hair: ['#5a3a3c', '#24141a'], eyes: ['#2f1a10', '#8d6b3a'], lip: '#d93c58', cut: 'curls', wear: 'saree', has: ['sandal', 'jhumka'] },
  unni: { skin: ['#f8cba0', '#e3a572', '#a3683d'], hair: ['#4f3a3c', '#1e1317'], eyes: BROWN, lip: '#9f4238', cut: 'curly', wear: 'veshti', has: ['moustache'] },
  // Sandalwood
  bhoomi: { girl: true, skin: ['#e8b48b', '#cd8d61', '#8f5733'], hair: ['#6a3c3a', '#2a1418'], eyes: ['#2c140c', '#a2663a'], lip: '#c42b4c', cut: 'pony', wear: 'kurti', has: ['bindi', 'jhumka', 'rose'] },
  kiran: { skin: ['#ffdcba', '#f2b98a', '#b5794c'], hair: ['#5b4038', '#241614'], eyes: ['#33200f', '#a87a3c'], lip: '#a94a3e', cut: 'quiff', wear: 'hoodie', has: ['beard'] },
} satisfies Record<string, Style>;
export type Name = keyof typeof PEOPLE;

const GOLD = '#ffc933';
const GOLD_DARK = '#c98500';

/* ---------- Eyes ---------- */

const BigEye: React.FC<{ side: 1 | -1; kind: Mood['eyes']; look: Point; girl?: boolean; iris: string; lid: string }> = ({ side, kind, look: [dx, dy], girl, iris, lid }) => {
  const at = `translate(${120 + side * 25} 101)`;
  const line = (d: string, width = 5) => <path d={d} fill="none" stroke={DARK} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
  if (kind === 'hearts') return <Heart at={[120 + side * 25, 104]} size={1.45} color="#ff2f63" className="st-pop" />;
  if (kind === 'happy' || (kind === 'wink' && side > 0)) return <g transform={at}>{line('M-14 5Q0-15 14 5', 5.5)}{girl && line(`M${side * 14} 4l${side * 6}-4M${side * 11}-3l${side * 5}-5`, 3)}</g>;
  if (kind === 'shut') return <g transform={at}>{line('M-14 0Q0 14 14 0', 5.5)}{girl ? line(`M${side * 13} 2l${side * 6} 3M${side * 9} 6l${side * 4} 5M${side * 3} 8l${side} 5`, 3) : null}</g>;
  if (kind === 'squeeze') return <g transform={at}>{line(side > 0 ? 'M11-10L-8 0 11 10' : 'M-11-10L8 0-11 10', 5.5)}</g>;
  const small = kind === 'wide';
  const [x, y] = kind === 'roll' ? [3, -8] : [dx * 0.8, dy * 0.8 + 1 + (kind === 'half' ? 3 : 0)];
  return (
    <g transform={`${at}${kind === 'wide' || kind === 'teary' ? ' scale(1.12)' : ''}`}>
      <ellipse rx="14" ry="16.500" fill="#fff" />
      <ellipse cx={x} cy={y} rx={small ? 7 : 10.8} ry={small ? 8.5 : 13.5} fill={iris} stroke={DARK} strokeWidth="1.500" />
      <ellipse cx={x} cy={y - 1} rx={small ? 3.6 : 5.4} ry={small ? 4.4 : 7} fill={DARK} />
      <circle cx={x + 3.8} cy={y - 5} r={small ? 2.6 : 4.3} fill="#fff" />
      <circle cx={x - 4} cy={y + 6} r={small ? 1.4 : 2.3} fill="#fff" opacity=".9" />
      {kind === 'teary' && <><path d="M-13 7q13 11 26 0-2 9.500-13 9.500T-13 7Z" fill="#a9e2ff" /><circle cx={x + 1} cy={y + 7} r="2.500" fill="#fff" /></>}
      {kind === 'half' && <path d="M-16 0Q-16-19 0-19T16 0Z" fill={lid} />}
      {line(kind === 'half' ? 'M-15 0H15' : 'M-15-3Q-13-17.500 0-17.500T15-3', girl ? 5.5 : 4.5)}
      {girl && line(kind === 'half' ? `M${side * 15} 0l${side * 6}-3` : `M${side * 13}-9l${side * 7}-5M${side * 15}-3l${side * 7}-2`, 3.4)}
    </g>
  );
};

/* ---------- Hands and arms ---------- */

export type HandKind = 'palm' | 'fist' | 'point' | 'thumb' | 'two' | 'call' | 'grip';
const FINGERS: Record<HandKind, string> = {
  palm: 'M-9-18L-14-33M-3-20L-5-39M4-20L5-39M10-18L15-32M10-7L22-15',
  fist: '',
  point: 'M-6-18V-43',
  thumb: 'M-2-20L-5-40',
  two: 'M-5-18L-12-42M4-18L10-42',
  call: 'M-9-16L-19-34M9-12L24-19',
  grip: '',
};
const Hand: React.FC<{ at: Point; kind: HandKind; turn?: number; flip?: boolean; skin: string; line: string; bangles?: boolean }> = ({ at: [x, y], kind, turn = 0, flip, skin, line, bangles }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -1.1 : 1.1} 1.1)`}>
    <rect x="-13" y="-24" width="26" height="27" rx="11" fill={line} />
    {FINGERS[kind] && <Stroke d={FINGERS[kind]} color={line} width={12} />}
    {FINGERS[kind] && <Stroke d={FINGERS[kind]} color={skin} width={9} />}
    <rect x="-11.500" y="-22.500" width="23" height="24" rx="9.500" fill={skin} />
    <Inner>
      {kind !== 'palm' && (
        <g fill="none" stroke={line} strokeWidth="2" strokeLinecap="round">
          <path d={kind === 'thumb' ? 'M2-17h8M2-11h8M2-5h7' : 'M-4-21v8M2-21v8M7-20v7'} />
          {kind !== 'thumb' && kind !== 'call' && <path d="M-11-7Q0-13 5-7T-7-1" />}
        </g>
      )}
      {bangles && <path d="M-11 5H11M-11 10H11" stroke={GOLD} strokeWidth="3.500" strokeLinecap="round" />}
    </Inner>
  </g>
);

export interface ArmPose {
  /** Shoulder, elbow and wrist. */
  bones: [Point, Point, Point];
  hand: HandKind;
  turn?: number;
  flip?: boolean;
  className?: string;
}
export const arm = (side: 'l' | 'r', elbow: Point, wrist: Point, hand: HandKind, turn = 0, more: Partial<ArmPose> = {}): ArmPose => ({
  bones: [side === 'l' ? [80, 203] : [160, 203], elbow, wrist], hand, turn, flip: side === 'l', ...more,
});

const Arm: React.FC<ArmPose & { skin: string; line: string; cloth: string; fold: string; sleeve: 'long' | 'short' | 'none'; bangles?: boolean }> = ({ bones: [a, b, c], hand, turn, flip, className, skin, line, cloth, fold, sleeve, bangles }) => {
  const mid: Point = [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3];
  const cuff: Point = [(b[0] + c[0] * 3) / 4, (b[1] + c[1] * 3) / 4];
  const whole = `M${a}L${b}L${c}`;
  const covered = sleeve === 'long' ? `M${a}L${b}L${cuff}` : `M${a}L${mid}`;
  return (
    <g className={className} style={{ transformOrigin: a[0] < 120 ? '90% 90%' : '10% 90%' }}>
      <Stroke d={whole} color={line} width={20} />
      <Stroke d={whole} color={skin} width={17} />
      {sleeve !== 'none' && <Stroke d={covered} color={fold} width={28} />}
      {sleeve !== 'none' && <Stroke d={covered} color={cloth} width={24.500} />}
      <Hand at={c} kind={hand} turn={turn} flip={flip} skin={skin} line={line} bangles={bangles} />
    </g>
  );
};

/* ---------- Hair ---------- */

const puffs = (list: [number, number, number][], fill: string) => list.map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill={fill} />);

/** Behind the neck and shoulders. */
const HairBack: React.FC<{ cut: Cut; fill: string; dark: string }> = ({ cut, fill, dark }) => {
  switch (cut) {
    case 'waves':
      return <path d="M56 84C50 38 84 18 120 18s70 20 64 66c2 18 14 26 12 44-2 14 8 24 4 40-4 18-22 26-40 22H80c-18 4-36-4-40-22-4-16 6-26 4-40-2-18 10-26 12-44Z" fill={fill} />;
    case 'jasmine':
      return <path d="M56 84C50 40 84 20 120 20s70 20 64 64c0 36 10 62 8 92-1 14-14 20-28 18H76c-14 2-27-4-28-18-2-30 8-56 8-92Z" fill={fill} />;
    case 'curls':
      return <g>{puffs([[72, 50, 26], [100, 32, 26], [138, 31, 26], [168, 50, 26], [54, 82, 25], [186, 82, 25], [48, 118, 25], [192, 118, 25], [54, 154, 25], [186, 154, 25], [74, 178, 22], [166, 178, 22]], fill)}<path d="M60 50h120v120H60Z" fill={fill} /></g>;
    case 'bun':
      return <g><circle cx="120" cy="14" r="22" fill={fill} /><path d="M106 16q14-14 27-3M110 24q12-8 21-3" fill="none" stroke={dark} strokeWidth="3" strokeLinecap="round" className="inner" opacity=".6" /><path d="M57 90C54 44 84 22 120 22s66 22 63 68c-2 32-12 52-28 62H85C69 142 59 122 57 90Z" fill={fill} /></g>;
    case 'pony':
      return <g><path d="M168 44c30-14 52 10 48 48-2 26 12 40-2 62-6 10-22 14-32 4 8-8 6-22 0-38-8-22-14-46-14-76Z" fill={fill} /><path d="M57 90C54 44 84 22 120 22s66 22 63 68c-2 32-12 52-28 62H85C69 142 59 122 57 90Z" fill={fill} /></g>;
    case 'braid':
    case 'fringe':
      return <path d="M57 90C54 44 84 22 120 22s66 22 63 68c-2 36-10 58-26 70H83C67 148 59 126 57 90Z" fill={fill} />;
    case 'mane':
      return <path d="M60 84C56 40 84 20 120 20s64 20 60 64c0 30 8 50 2 74-14 6-26 2-34-6H92c-8 8-20 12-34 6-6-24 2-44 2-74Z" fill={fill} />;
    default:
      return null;
  }
};

/** What falls over the forehead. */
const FRONT: Record<Cut, string> = {
  braid: 'M120 41C112 66 88 80 67 110 54 96 51 76 57 60 66 34 92 21 120 21s54 13 63 39c6 16 3 36-10 50C152 80 128 66 120 41Z',
  jasmine: 'M120 41C112 66 88 80 67 110 54 96 51 76 57 60 66 34 92 21 120 21s54 13 63 39c6 16 3 36-10 50C152 80 128 66 120 41Z',
  bun: 'M120 41C110 60 84 70 66 104 54 92 51 74 57 60 66 34 92 21 120 21s54 13 63 39c6 14 3 32-9 44C156 70 130 60 120 41Z',
  waves: 'M150 38C138 64 100 74 66 112 50 96 48 72 57 54 68 29 94 19 122 19c30 0 54 14 62 41 5 18 2 36-11 52C170 84 158 62 150 38Z',
  pony: 'M92 38C104 64 142 72 174 108 188 92 190 72 183 56 172 32 148 20 118 20c-30 0-54 14-61 40-5 18-2 34 10 48C70 84 82 62 92 38Z',
  curls: 'M112 42C106 60 98 64 90 70c-2 10-10 14-14 20 0 8-4 12-10 18C52 94 50 74 57 58 66 34 92 21 120 21s54 13 63 37c7 16 5 36-9 50-6-6-8-12-8-20-8-4-12-10-14-18-12-4-32-12-40-28Z',
  fringe: 'M61 106C54 50 84 21 120 21s66 29 59 85c-4-8-8-16-12-22-6 4-12 4-16 0-6 6-14 6-20 0-6 6-16 6-22 0-6 6-12 6-18 2-10 4-18 12-30 20Z',
  quiff: 'M62 102C50 62 60 42 78 36 84 12 126 6 148 21c28-2 42 28 30 81-3-14-8-25-15-33-22 9-60 7-83-5-8 9-14 22-18 38Z',
  mass: 'M62 100C52 68 54 42 78 30 96 8 142 6 162 25c24 8 28 40 16 75-3-13-8-23-14-31-8-8-13-14-15-21-16 13-44 17-64 15-11 9-19 21-23 37Z',
  mane: 'M63 108C50 70 58 32 96 22c50-14 92 18 80 86-3-14-8-24-14-32-12-6-20-16-24-28-10 16-28 26-50 28-12 8-20 18-25 32Z',
  floppy: 'M63 106C48 62 64 26 106 18c46-8 84 20 71 88-3-12-7-20-12-27-6-4-10-12-11-20-8 14-24 24-42 26 5-5 7-10 7-15-14 13-30 13-38 18-9 5-14 11-18 18Z',
  slick: 'M65 92C54 56 70 24 118 20c46-3 70 26 58 72-4-10-8-17-14-22-22 2-44-3-62-16-6 11-15 16-22 20-7 4-10 10-13 18Z',
  curly: 'M65 104C54 84 56 40 90 28c20-8 42-8 62 0 34 12 36 54 24 76-3-12-7-20-12-26-26 6-62 6-85-2-7 7-10 16-14 28Z',
};
const SHINE: Record<Cut, string> = {
  braid: 'M72 72Q82 44 108 34M168 72Q158 44 132 34', jasmine: 'M72 72Q82 44 108 34M168 72Q158 44 132 34', bun: 'M72 70Q82 44 108 34M168 70Q158 44 132 34',
  waves: 'M66 82Q82 48 134 32M166 48q8 10 9 24', pony: 'M174 80Q158 48 106 32M74 48q-8 10-9 24', curls: 'M70 72Q80 44 104 34M170 72Q158 46 134 34',
  fringe: 'M74 66q12-28 42-32M134 34q22 6 30 24', quiff: 'M86 48q16-24 48-22M146 34q18 2 21 18', mass: 'M78 56q10-24 36-32M130 20q26 2 36 24', mane: 'M76 60q12-22 38-28M150 36q14 6 19 20',
  floppy: 'M74 64q10-24 38-34M136 30q24 4 32 26', slick: 'M96 36q28-14 56 0M112 46q22-6 46 6', curly: 'M76 42q8-10 18-12M116 26q12-6 22-2M156 34q8 4 12 10',
};

const Flowers: React.FC<{ line: Point[]; size?: number }> = ({ line, size = 7 }) => (
  <g>
    {line.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={size} fill={i % 3 === 2 ? '#fff1c4' : '#fffdf6'} stroke="#c7c08e" strokeWidth="1.600" />)}
    <Inner>{line.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.800" fill="#e5b93c" />)}</Inner>
  </g>
);
const Blossom: React.FC<{ at: Point; colors: [string, string, string]; size?: number }> = ({ at: [x, y], colors: [a, b, middle], size = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {[0, 60, 120, 180, 240, 300].map((turn) => <circle key={turn} cy="-9" r="7.500" fill={turn % 120 ? a : b} transform={`rotate(${turn})`} />)}
    <circle r="6.500" fill={middle} />
  </g>
);

/* ---------- Clothes ---------- */

const Buttons: React.FC<{ from?: number; color?: string }> = ({ from = 200, color = GOLD }) => <path d={`M120 ${from}v36`} stroke={color} strokeWidth="5" strokeDasharray=".1 13" strokeLinecap="round" />;

const Clothes: React.FC<{ wear: Outfit; cloth: string; fold: string; paint: string; skin: string; line: string; low: number; body: string }> = ({ wear, cloth, fold, paint, skin, line, low, body }) => {
  const scoop = <path d="M100 173q2 26 20 26t20-26l-8-6h-24Z" fill={skin} />;
  switch (wear) {
    case 'saree':
      return (
        <>
          <path d={body} fill={fold} />
          <Inner>
            {scoop}
            <path d="M97 175q3 29 23 29t23-29" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
          </Inner>
          <path d={`M140 174c20 6 40 22 39 ${low - 174}H62c0-14 4-22 14-26 34-4 58-20 64-${low - 200}Z`} fill={paint} />
          <Inner>
            <path d="M141 176c-8 24-30 40-66 44" fill="none" stroke={GOLD_DARK} strokeWidth="9" />
            <path d="M141 176c-8 24-30 40-66 44" fill="none" stroke={GOLD} strokeWidth="6" />
            <path d="M141 176c-8 24-30 40-66 44" fill="none" stroke="#e8364f" strokeWidth="2.400" strokeDasharray="1 7" strokeLinecap="round" />
            <path d="M158 192q-6 26-38 46M168 208q-4 18-20 32" fill="none" stroke={fold} strokeWidth="2.500" strokeLinecap="round" opacity=".55" />
          </Inner>
        </>
      );
    case 'gown':
      return (
        <>
          <path d={body} fill={skin} stroke={line} strokeWidth="2.500" />
          <path d={`M74 ${low}C70 214 80 200 92 198q16-4 28 10 12-14 28-10c12 2 22 16 18 ${low - 198}Z`} fill={paint} />
          <Inner><path d="M92 198l12-26M148 198l-12-26" stroke={cloth} strokeWidth="5" /><path d="M92 214h.1M108 222h.1M132 222h.1M148 214h.1M100 232h.1M140 232h.1" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".75" /></Inner>
        </>
      );
    case 'tux':
      return (
        <>
          <path d={body} fill={paint} stroke={fold} strokeWidth="2" />
          <Inner>
            <path d="M102 172l18 60 18-60Z" fill="#fff" />
            <path d="M103 171l-15 12 8 8-6 8 30 41M137 171l15 12-8 8 6 8-30 41" fill={fold} stroke={fold} strokeWidth="2" strokeLinejoin="round" />
            <path d="M120 180l-17-9v18ZM120 180l17-9v18Z" fill="#d8203f" stroke="#8f0f2a" strokeWidth="2" strokeLinejoin="round" /><circle cx="120" cy="180" r="5" fill="#ff4b66" />
          </Inner>
        </>
      );
    case 'jacket':
      return (
        <>
          <path d={body} fill={paint} stroke={fold} strokeWidth="2" />
          <Inner>
            <path d={`M100 172q20 20 40 0l6 ${low - 172}H94Z`} fill="#fff" />
            <path d="M110 176q10 10 20 0l-10-6Z" fill={skin} />
            <path d="M102 170l-18 10 6 20 12 4-2 36M138 170l18 10-6 20-12 4 2 36" fill="none" stroke={fold} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
          </Inner>
        </>
      );
    case 'shirt':
      return (
        <>
          <path d={body} fill={paint} />
          <Inner>
            <path d="M104 171l16 40 16-40Z" fill={skin} />
            <path d="M105 174q15 38 30 0" fill="none" stroke={GOLD} strokeWidth="3" /><path d="M120 194v7" stroke={GOLD} strokeWidth="7" strokeLinecap="round" />
            <path d="M103 169l-15 9 14 20 18 14ZM137 169l15 9-14 20-18 14Z" fill={cloth} stroke={fold} strokeWidth="2.500" strokeLinejoin="round" />
            <path d="M120 212v32" stroke={fold} strokeWidth="2.500" />
          </Inner>
        </>
      );
    case 'veshti':
      return (
        <>
          <path d={body} fill="#fffaf0" stroke="#d9c7a4" strokeWidth="2.500" />
          <Inner>
            <path d="M106 171l14 26 14-26Z" fill={skin} />
            <path d="M104 169l-13 9 13 15 16 5ZM136 169l13 9-13 15-16 5Z" fill="#fff" stroke="#d9c7a4" strokeWidth="2.500" strokeLinejoin="round" />
            <Buttons from={210} color="#d9c7a4" />
            <path d={`M88 176Q78 200 80 ${low}M152 176q10 24 8 ${low - 176}`} fill="none" stroke={cloth} strokeWidth="17" />
            <path d={`M95 178Q86 202 88 ${low}M145 178q9 24 7 ${low - 178}`} fill="none" stroke={GOLD} strokeWidth="4" />
          </Inner>
        </>
      );
    case 'sherwani':
      return (
        <>
          <path d={body} fill={paint} />
          <Inner>
            <path d="M103 168h34l3 12q-20 10-40 0Z" fill={cloth} stroke={GOLD} strokeWidth="3.500" strokeLinejoin="round" />
            <path d={`M112 186V${low}M128 186V${low}`} stroke={GOLD} strokeWidth="2.500" /><Buttons from={194} />
            <path d="M84 200q10 0 10 12M156 200q-10 0-10 12" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
          </Inner>
        </>
      );
    case 'hero':
      return (
        <>
          <path d={`M88 172C54 180 40 210 34 ${low - 6}q20-8 32 6h108q12-14 32-6c-6-30-20-60-54-68Z`} fill="#ff3b4e" stroke="#b3142b" strokeWidth="2.500" strokeLinejoin="round" />
          <path d={body} fill={paint} stroke={fold} strokeWidth="2" />
          <Inner><path d="M96 174q24 18 48 0" fill="none" stroke="#ff3b4e" strokeWidth="9" /><path d="M120 190l20 8-4 20-16 14-16-14-4-20Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="2.500" /></Inner>
          <Heart at={[120, 213]} size={0.8} className="inner" />
        </>
      );
    case 'hoodie':
      return (
        <>
          <path d={body} fill={paint} />
          <Inner>
            <path d="M96 172q24 30 48 0l8 6q-32 42-64 0Z" fill={fold} /><path d="M110 200v22M130 200v22" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" />
          </Inner>
        </>
      );
    default:
      return (
        <>
          <path d={body} fill={paint} />
          <Inner>
            <path d="M103 173q3 20 17 20t17-20l-5-6h-24Z" fill={skin} />
            <path d="M102 172q2 23 18 23t18-23" fill="none" stroke={GOLD} strokeWidth="5.500" strokeLinecap="round" /><Buttons from={204} />
            <path d="M82 206h.1M90 222h.1M158 206h.1M150 222h.1" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".45" />
          </Inner>
        </>
      );
  }
};

const SLEEVES: Record<Outfit, 'long' | 'short' | 'none'> = { kurti: 'short', saree: 'short', gown: 'none', hoodie: 'long', shirt: 'short', veshti: 'short', tux: 'long', jacket: 'long', sherwani: 'long', hero: 'long' };

/* ---------- A whole person ---------- */

export interface PersonProps extends Mood {
  who: Name;
  /** The colour of the clothes, and of their folds. */
  cloth: [string, string];
  wear?: Outfit;
  /** More to wear for this one sticker. */
  plus?: Extra[];
  /** Arms behind the head and in front of it. */
  back?: ArmPose[];
  front?: ArmPose[];
  tilt?: number;
  /** Over the face, and moving with it: tears, glasses. */
  extra?: React.ReactNode;
  over?: React.ReactNode;
  move?: string;
  place?: string;
  /** Where the body ends. Further down for someone who is drawn smaller. */
  low?: number;
}

export const Person: React.FC<PersonProps> = ({ who, cloth: [cloth, fold], wear, plus = [], back = [], front = [], tilt = 0, extra, over, move, place, low = 240, eyes = 'open', brows = 'calm', mouth = 'smile', look = [0, 0] }) => {
  const id = useId().replace(/:/g, '');
  const style: Style = PEOPLE[who];
  const { girl, cut, lip, skin: [glow, skin, line], hair: [light, dark] } = style;
  const outfit = wear ?? style.wear;
  const has = new Set<Extra>([...style.has, ...plus]);
  const url = (name: string) => `url(#${id}-${name})`;
  const hair = url('hair');
  const white = outfit === 'veshti';
  const drawArm = (pose: ArmPose, i: number) => (
    <Arm key={i} {...pose} skin={skin} line={line} cloth={white ? '#fffaf0' : cloth} fold={white ? '#d9c7a4' : fold} sleeve={SLEEVES[outfit]} bangles={girl && (outfit === 'saree' || outfit === 'kurti')} />
  );
  // The head sits low, so there is hardly any neck.
  const turn = `translate(0 9) rotate(${tilt} 120 152)`;
  return (
    <g transform={place}>
      <defs>
        <radialGradient id={`${id}-skin`} cx=".42" cy=".34" r=".72"><stop offset=".15" stopColor={glow} /><stop offset=".8" stopColor={skin} /></radialGradient>
        <linearGradient id={`${id}-hair`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={light} /><stop offset=".62" stopColor={dark} /></linearGradient>
        <linearGradient id={`${id}-iris`} x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stopColor={style.eyes[0]} /><stop offset="1" stopColor={style.eyes[1]} /></linearGradient>
        <linearGradient id={`${id}-cloth`} x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stopColor={cloth} /><stop offset="1" stopColor={fold} /></linearGradient>
      </defs>
      <g className={move}>
        {back.map(drawArm)}
        <g transform={turn}><HairBack cut={cut} fill={hair} dark={dark} /></g>
        <path d="M107 138h26v32q-3 12-13 12t-13-12Z" fill={skin} stroke={line} strokeWidth="2" />
        <Clothes wear={outfit} cloth={cloth} fold={fold} paint={url('cloth')} skin={skin} line={line} low={low} body={`M62 ${low}C58 204 74 184 106 173h28c32 11 48 31 44 ${low - 173}Z`} />
        <Inner>
          <path d="M107 146h26v8q-13 18-26 6Z" fill={line} opacity=".55" />
          {has.has('pearls') && <path d="M103 176q17 20 34 0" fill="none" stroke="#fff" strokeWidth="6" strokeDasharray=".1 7" strokeLinecap="round" />}
        </Inner>
        <g transform={turn}>
          {cut === 'braid' && (
            <g>
              <path d="M170 126q16 14 12 34t-10 34" fill="none" stroke={dark} strokeWidth="21" strokeLinecap="round" style={wide(21)} />
              <Inner><path d="M172 138l14 8M190 152l-17 6M172 166l17 4M186 180l-17 4M166 188l16 4" stroke={light} strokeWidth="3.500" strokeLinecap="round" /></Inner>
              <path d="M163 198h18" stroke="#ff3d6e" strokeWidth="9" strokeLinecap="round" style={wide(9)} />
              <path d="M172 204l-8 15h17Z" fill={dark} stroke={dark} strokeWidth="4" strokeLinejoin="round" />
            </g>
          )}
          {cut === 'curly' && puffs([[72, 58, 17], [84, 38, 18], [108, 26, 19], [134, 25, 19], [157, 37, 18], [169, 58, 17]], hair)}
          {[66, 174].map((x) => <circle key={x} cx={x} cy="106" r="10" fill={skin} stroke={line} strokeWidth="2.500" />)}
          <path d="M66 94C66 58 88 42 120 42s54 16 54 52c0 33-26 56-54 56S66 127 66 94Z" fill={url('skin')} stroke={line} strokeWidth="2.500" />
          <Inner>
            {has.has('beard') && (
              <path d="M67 100C68 130 92 149.500 120 149.500s52-19.500 53-49.500c-5 14-11 20-21 19-10-5-20-7-32-7s-22 2-32 7c-10 1-16-5-21-19Z" fill={dark} opacity=".94" />
            )}
            {[-1, 1].map((side) => (
              <g key={side} transform={`translate(${120 + side * 38} 122)`}>
                <ellipse rx="11" ry="7" fill="#ff5470" opacity={girl ? 0.42 : 0.28} />
                <path d="M-5 2l3-5M1 2l3-5" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".65" />
              </g>
            ))}
          </Inner>
          {girl && cut !== 'braid' && cut !== 'waves' && cut !== 'curls' && <Inner><path d="M67 104q-3 12 2 24M173 104q3 12-2 24" fill="none" stroke={dark} strokeWidth="4" strokeLinecap="round" /></Inner>}
          <path d={FRONT[cut]} fill={hair} stroke={dark} strokeWidth="1.500" />
          <Inner>
            <path d={SHINE[cut]} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".28" />
            <path d="M117 115q3 3.500 6.500 0" fill="none" stroke={line} strokeWidth="3" strokeLinecap="round" />
            {has.has('sandal') && <path d="M113 62h14M114 67h12" stroke="#fff0c2" strokeWidth="3.500" strokeLinecap="round" />}
            {has.has('sandal') && <circle cx="120" cy="74" r="2.800" fill="#d8203f" />}
            {has.has('bindi') && <circle cx="120" cy="74" r="4" fill="#e01b45" />}
            {has.has('nosepin') && <circle cx="125.500" cy="114" r="2.400" fill={GOLD} />}
            <BigEye side={-1} kind={eyes} look={look} girl={girl} iris={url('iris')} lid={skin} />
            <BigEye side={1} kind={eyes} look={look} girl={girl} iris={url('iris')} lid={skin} />
            {BROWS[brows].map((d, i) => <path key={i} d={d} transform={`translate(${i ? 146 : 94} 78)`} fill="none" stroke={dark} strokeWidth={girl ? 4 : 6.500} strokeLinecap="round" />)}
            <g transform="translate(120 131) scale(.92)"><Mouth kind={mouth} lip={lip} /></g>
            {has.has('moustache') && <path d="M120 119c-6-4-18-4-24 5 9 3 18 3 24-1 6 4 15 4 24 1-6-9-18-9-24-5Z" fill={dark} />}
            {has.has('twirl') && <path d="M120 118c-8-6-19-4-25 2-4 4-9 3-11-2 0 11 11 15 21 11 6-2 11-4 15-7 4 3 9 5 15 7 10 4 21 0 21-11-2 5-7 6-11 2-6-6-17-8-25-2Z" fill={dark} />}
          </Inner>
          {cut === 'jasmine' && <Flowers line={[[60, 118], [55, 129], [59, 141], [53, 152], [58, 164], [52, 175], [58, 187], [180, 118], [185, 129], [181, 141], [187, 152], [182, 164], [188, 175], [182, 187]]} size={7.500} />}
          {cut === 'bun' && <Flowers line={[[97, 25], [105, 31], [115, 34], [126, 34], [136, 31], [144, 25]]} size={7} />}
          {has.has('tikka') && <g><path d="M120 30v26" stroke={GOLD} strokeWidth="3.500" className="inner" /><circle cx="120" cy="60" r="6.500" fill={GOLD} stroke={GOLD_DARK} strokeWidth="2" className="inner" /><circle cx="120" cy="60" r="2.600" fill="#e01b45" className="inner" /></g>}
          {has.has('marigold') && <Blossom at={[68, 62]} colors={['#ff8a00', '#ffa726', '#ffd23f']} />}
          {has.has('rose') && <Blossom at={[172, 58]} colors={['#ff4d7d', '#ff7da0', '#ffd23f']} />}
          {has.has('jhumka') && [64, 176].map((x) => (
            <g key={x}>
              <circle cx={x} cy="117" r="3.500" fill={GOLD} />
              <path d={`M${x - 8.500} 130q0-10 8.500-10t8.500 10Z`} fill={GOLD} stroke={GOLD_DARK} strokeWidth="2" strokeLinejoin="round" />
              <path d={`M${x - 5} 134v1M${x} 135v1M${x + 5} 134v1`} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
          {extra}
        </g>
        {front.map(drawArm)}
        {over}
      </g>
    </g>
  );
};
