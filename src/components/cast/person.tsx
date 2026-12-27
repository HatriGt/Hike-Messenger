import React, { useId } from 'react';
import { BROWS, DARK, Heart, Inner, type Mood, Mouth, type MouthKind, type Point, Stroke, wide } from './parts';

/**
 * Everyone in the stickers: good-looking people of today, each with their own skin, hair and clothes.
 * The men have a square jaw, wide shoulders and no beard; the women a slim face, long lashes and full lips.
 */

type Cut = 'braid' | 'jasmine' | 'waves' | 'bun' | 'curls' | 'pony' | 'quiff' | 'volume' | 'messy' | 'curtain' | 'swept' | 'fade' | 'curly';
type Outfit = 'kurti' | 'saree' | 'gown' | 'top' | 'tee' | 'hoodie' | 'shirt' | 'veshti' | 'tux' | 'jacket' | 'sherwani' | 'hero';
type Extra = 'bindi' | 'jhumka' | 'hoops' | 'tikka' | 'nosepin' | 'pearls' | 'chain';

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
  meenu: { girl: true, skin: ['#ffe6cf', '#ffcda4', '#c98058'], hair: BLACK, eyes: BROWN, lip: '#dd3a60', cut: 'braid', wear: 'kurti', has: ['bindi', 'jhumka'] },
  bunty: { skin: ['#ffdcb8', '#f3b684', '#a9673c'], hair: ['#6b4436', '#2a1814'], eyes: BROWN, lip: '#a8483c', cut: 'messy', wear: 'tee', has: [] },
  // Kollywood
  malar: { girl: true, skin: ['#ffdfbb', '#f6bd8b', '#b57044'], hair: BLACK, eyes: ['#2e130c', '#9c5630'], lip: '#cf2f52', cut: 'jasmine', wear: 'saree', has: ['bindi', 'jhumka', 'nosepin'] },
  kathir: { skin: ['#edb88c', '#d6945f', '#8b512a'], hair: ['#4c3a3c', '#1c1216'], eyes: BROWN, lip: '#8f3b32', cut: 'volume', wear: 'shirt', has: [] },
  // Tollywood
  sitara: { girl: true, skin: ['#ffeada', '#ffd3b3', '#cc8866'], hair: ['#7a4a3f', '#33191a'], eyes: ['#43210f', '#c98240'], lip: '#e23b6d', cut: 'bun', wear: 'top', has: ['hoops', 'chain'] },
  arjun: { skin: ['#ffd9b2', '#eeae7a', '#a06134'], hair: ['#5f3d33', '#231412'], eyes: BROWN, lip: '#a0433a', cut: 'curtain', wear: 'jacket', has: [] },
  // Bollywood
  simi: { girl: true, skin: ['#ffeede', '#ffd8bb', '#d08d6c'], hair: ['#a5643c', '#4a2417'], eyes: ['#4a2a10', '#d39a4c'], lip: '#e5316b', cut: 'waves', wear: 'top', has: ['hoops', 'chain'] },
  rohan: { skin: ['#ffe3c8', '#fbc79c', '#b9784d'], hair: ['#6e4433', '#2c1713'], eyes: ['#3b2110', '#b3803f'], lip: '#b54c45', cut: 'swept', wear: 'jacket', has: [] },
  // Hollywood
  ruby: { girl: true, skin: ['#fff1e8', '#ffdfd0', '#d8947f'], hair: ['#ffd98a', '#d8913a'], eyes: ['#0f4f7d', '#5cc7ee'], lip: '#dd1f3f', cut: 'waves', wear: 'gown', has: ['pearls'] },
  max: { skin: ['#c98b62', '#a9693f', '#5f3219'], hair: ['#4b3734', '#19100f'], eyes: ['#2a120a', '#8f5a30'], lip: '#7a3029', cut: 'fade', wear: 'tux', has: [] },
  // Mollywood
  ammu: { girl: true, skin: ['#ffe2c4', '#f9c597', '#b8774a'], hair: ['#5a3a3c', '#24141a'], eyes: ['#2f1a10', '#8d6b3a'], lip: '#d93c58', cut: 'curls', wear: 'saree', has: ['bindi', 'jhumka'] },
  unni: { skin: ['#f8cba0', '#e3a572', '#965c33'], hair: ['#4f3a3c', '#1e1317'], eyes: BROWN, lip: '#97403a', cut: 'curly', wear: 'shirt', has: [] },
  // Sandalwood
  bhoomi: { girl: true, skin: ['#e8b48b', '#cd8d61', '#86502d'], hair: ['#6a3c3a', '#2a1418'], eyes: ['#2c140c', '#a2663a'], lip: '#bd2a4a', cut: 'pony', wear: 'jacket', has: ['hoops'] },
  kiran: { skin: ['#ffdcba', '#f2b98a', '#aa6d41'], hair: ['#5b4038', '#241614'], eyes: ['#33200f', '#a87a3c'], lip: '#a5483d', cut: 'quiff', wear: 'tee', has: [] },
} satisfies Record<string, Style>;
export type Name = keyof typeof PEOPLE;

const GOLD = '#ffc933';
const GOLD_DARK = '#c98500';

/* ---------- Faces ---------- */

const FACE = {
  man: 'M70 86C70 56 90 42 120 42s50 14 50 44l-1 24c-1 14-4 22-9 29-5 6-13 11-21 16q-7 4-19 4t-19-4c-8-5-16-10-21-16-5-7-8-15-9-29Z',
  girl: 'M70 88C70 56 90 42 120 42s50 14 50 46c0 25-10 42-24 55-10 9-18 14-26 14s-16-5-26-14C80 130 70 113 70 88Z',
};

/** The outer corner is always on the right in here; the left eye is a mirror of the right one. */
const EYE = {
  man: { white: 'M-13 2Q-6-9 2-9.500 11-9 14.500 0 8 8.500 0 8.500T-13 2Z', lash: 'M-14 3Q-7-12.500 3-12.500 13-11.500 17 1 11-7 3-8 -6-8-14 3Z', crease: 'M-8-15Q3-19 14-12' },
  girl: { white: 'M-14 4C-11-8-3-13 4-12.500 11-12 15-6 16-2 12 8 7 12 0 12S-12 9-14 4Z', lash: 'M-15.500 5C-12-12-3-17 5-16.500c7 .5 11 4 17 1.500-1.500 5-3 7-5 13C13-8 9-10.500 4-11-4-11.500-11-7-15.500 5Z', crease: 'M-10-17Q3-25 17-19' },
};
const BigEye: React.FC<{ side: 1 | -1; kind: Mood['eyes']; look: Point; girl?: boolean; iris: string; lid: string; line: string }> = ({ side, kind, look: [dx, dy], girl, iris, lid, line }) => {
  const id = useId().replace(/:/g, '');
  const at = `translate(${120 + side * 23} 102)`;
  const draw = (d: string, width = 5) => <path d={d} fill="none" stroke={DARK} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
  if (kind === 'hearts') return <Heart at={[120 + side * 23, 105]} size={1.3} color="#ff2f63" className="st-pop" />;
  if (kind === 'happy' || (kind === 'wink' && side > 0)) return <g transform={`${at} scale(${side} 1)`}>{draw('M-13 4Q0-11 13 3', girl ? 5 : 4.500)}{girl && draw('M12 2l7-5M9-3l5-6', 2.800)}</g>;
  if (kind === 'shut') return <g transform={`${at} scale(${side} 1)`}>{draw('M-13 0Q1 11 14-1', girl ? 5 : 4.500)}{girl && draw('M13 0l7 1M9 4l6 4M4 6l3 5', 2.800)}</g>;
  if (kind === 'squeeze') return <g transform={at}>{draw(side > 0 ? 'M10-8L-8 0 10 8' : 'M-10-8L8 0-10 8', 5)}</g>;
  const shape = EYE[girl ? 'girl' : 'man'];
  const small = kind === 'wide';
  const size = (girl ? 9.200 : 7.800) * (small ? 0.75 : 1);
  const [x, y] = kind === 'roll' ? [3, -6] : [dx * 0.8, dy * 0.6 + (kind === 'half' ? 3 : 0)];
  const open = ` scale(${(girl ? 1 : 0.92) * (kind === 'wide' || kind === 'teary' ? 1.1 : 1)} ${(girl ? 1 : 0.9) * (kind === 'wide' ? 1.25 : kind === 'teary' ? 1.12 : 1)})`;
  return (
    <g transform={at + open}>
      <clipPath id={id}><path d={shape.white} transform={`scale(${side} 1)`} /></clipPath>
      <path d={shape.white} fill="#fff" transform={`scale(${side} 1)`} />
      <g clipPath={`url(#${id})`}>
        <ellipse cx={x} cy={y} rx={size} ry={size * 1.12} fill={iris} stroke={DARK} strokeWidth="1.500" />
        <circle cx={x} cy={y} r={size * 0.48} fill={DARK} />
        <path d="M-18-16H18v8Q0-13-18-6Z" fill={DARK} opacity=".18" />
        {kind === 'teary' && <path d="M-16 5q16 6 32 0v10h-32Z" fill="#a9e2ff" opacity=".9" />}
        {kind === 'half' && <path d="M-18-18H18V0Q0-4-18 1Z" fill={lid} />}
      </g>
      <circle cx={x + 3} cy={y - 3.500} r={size * 0.34} fill="#fff" /><circle cx={x - 3} cy={y + 4} r={size * 0.17} fill="#fff" />
      <g transform={`scale(${side} 1)`}>
        {kind === 'half' ? draw('M-14 2Q0-4 15 0', girl ? 5 : 4) : <path d={shape.lash} fill={DARK} stroke={DARK} strokeWidth="1" strokeLinejoin="round" />}
        <path d={shape.crease} fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" opacity=".6" />
        {girl && <path d="M5 13.500Q12 10 15 4" fill="none" stroke={DARK} strokeWidth="1.600" strokeLinecap="round" opacity=".6" />}
      </g>
    </g>
  );
};

/** Full lips for her, a clean line for him, and good teeth for both. */
const Lips: React.FC<{ kind: MouthKind; lip: string; girl?: boolean }> = ({ kind, lip, girl }) => {
  if (kind === 'grin')
    return (
      <g>
        <path d="M-18-6Q0-1 18-6 15 14 0 14T-18-6Z" fill="#6b1326" />
        <path d="M-16.500-5Q0-.5 16.500-5 15 4 11 6 0 9-11 6-15 4-16.500-5Z" fill="#fff" />
        <path d="M-18-6Q0-1 18-6 15 14 0 14T-18-6Z" fill="none" stroke={lip} strokeWidth={girl ? 4 : 2.800} strokeLinejoin="round" />
      </g>
    );
  if (kind !== 'smile' && kind !== 'smirk' && kind !== 'flat' && kind !== 'sad') return <Mouth kind={kind} lip={lip} />;
  const turn = kind === 'smirk' ? 'rotate(-9)' : undefined;
  if (!girl) {
    const line = { smile: 'M-15-4Q0 9 15-4', smirk: 'M-12 0Q3 6 14-4', flat: 'M-11 0H11', sad: 'M-12 4Q0-6 12 4' }[kind];
    return <g transform={turn}><path d={line} fill="none" stroke={lip} strokeWidth="3.800" strokeLinecap="round" /><path d="M-5 10Q0 12.500 5 10" fill="none" stroke={lip} strokeWidth="2.500" strokeLinecap="round" opacity=".45" /></g>;
  }
  // How far the corners go up.
  const c = { smile: -5, smirk: -4, flat: 0, sad: 5 }[kind];
  return (
    <g transform={turn}>
      <path d={`M-14 ${c}Q-8-5-4-5.500 0-3.500 4-5.500 8-5 14 ${c}Q8 9.500 0 9.500T-14 ${c}Z`} fill={lip} />
      <path d={`M-14 ${c}Q0 ${3 - c * 0.5} 14 ${c}`} fill="none" stroke="#7c1230" strokeWidth="1.900" strokeLinecap="round" />
      <path d="M-3 6Q0 7 4 5.500" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".6" />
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
const Hand: React.FC<{ at: Point; kind: HandKind; turn?: number; flip?: boolean; skin: string; line: string; bangles?: boolean; size: number }> = ({ at: [x, y], kind, turn = 0, flip, skin, line, bangles, size }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -size : size} ${size})`}>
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

const Arm: React.FC<ArmPose & { skin: string; line: string; cloth: string; fold: string; sleeve: 'long' | 'short' | 'none'; bangles?: boolean; girl?: boolean }> = ({ bones: [start, b, end], hand, turn, flip, className, skin, line, cloth, fold, sleeve, bangles, girl }) => {
  const a: Point = [start[0] < 120 ? (girl ? 74 : 52) : girl ? 166 : 188, 205];
  // Hands near the face were placed for a bigger head.
  const c: Point = end[1] < 182 && end[0] > 50 && end[0] < 190 ? [120 + (end[0] - 120) * 0.86, 155 + (end[1] - 158) * 0.86] : end;
  const thick = girl ? 16 : 23;
  const mid: Point = [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3];
  const cuff: Point = [(b[0] + c[0] * 3) / 4, (b[1] + c[1] * 3) / 4];
  const whole = `M${a}L${b}L${c}`;
  const covered = sleeve === 'long' ? `M${a}L${b}L${cuff}` : `M${a}L${mid}`;
  return (
    <g className={className} style={{ transformOrigin: a[0] < 120 ? '90% 90%' : '10% 90%' }}>
      <Stroke d={whole} color={line} width={thick + 3} />
      <Stroke d={whole} color={skin} width={thick} />
      {sleeve !== 'none' && <Stroke d={covered} color={fold} width={thick + 11} />}
      {sleeve !== 'none' && <Stroke d={covered} color={cloth} width={thick + 7.500} />}
      <Hand at={c} kind={hand} turn={turn} flip={flip} skin={skin} line={line} bangles={bangles} size={girl ? 0.95 : 1.12} />
    </g>
  );
};

/* ---------- Hair ---------- */

const puffs = (list: [number, number, number][], fill: string) => list.map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill={fill} />);

/** Behind the neck and shoulders. */
const HairBack: React.FC<{ cut: Cut; fill: string; dark: string }> = ({ cut, fill, dark }) => {
  switch (cut) {
    case 'waves':
    case 'jasmine':
      return <path d="M66 74C58 32 88 15 120 15s62 17 54 59c4 26 14 50 14 78 0 24-10 42-24 48H76c-14-6-24-24-24-48 0-28 10-52 14-78Z" fill={fill} />;
    case 'curls':
      return (
        <g>
          <path d="M70 60C60 28 92 12 120 12s60 16 50 48c13 6 14 20 7 29 13 8 14 23 6 32 13 9 13 25 3 34 9 13 1 30-15 31-9 9-22 7-29-1H98c-7 8-20 10-29 1-16-1-24-18-15-31-10-9-10-25 3-34-8-9-7-24 6-32-7-9-6-23 7-29Z" fill={fill} />
          <path d="M64 92q12 10 2 28M60 126q12 10 3 28M66 160q10 6 6 18M176 92q-12 10-2 28M180 126q-12 10-3 28M174 160q-10 6-6 18" fill="none" stroke={dark} strokeWidth="3" strokeLinecap="round" className="inner" />
        </g>
      );
    case 'bun':
      return <g><circle cx="122" cy="8" r="20" fill={fill} /><path d="M108 8q12-14 26-4M112 17q12-8 22-3" fill="none" stroke={dark} strokeWidth="2.500" strokeLinecap="round" className="inner" opacity=".6" /><path d="M67 90C62 40 88 18 120 18s58 22 53 72c-2 26-8 42-18 52H85c-10-10-16-26-18-52Z" fill={fill} /></g>;
    case 'pony':
      return <g><path d="M146 16c36-14 62 16 54 58-4 26 14 48 0 78-6 14-24 18-34 8 10-14 4-30-2-48-8-26-4-58-18-96Z" fill={fill} /><path d="M67 90C62 40 88 18 120 18s58 22 53 72c-2 26-8 42-18 52H85c-10-10-16-26-18-52Z" fill={fill} /></g>;
    case 'braid':
      return <path d="M67 90C62 40 88 18 120 18s58 22 53 72c-2 30-8 48-22 58H89c-14-10-20-28-22-58Z" fill={fill} />;
    case 'curtain':
      return <path d="M68 86C60 40 88 18 120 18s60 22 52 68c2 20 10 36 14 54-7 3-13 2-18-2 0 6-2 11-6 15H78c-4-4-6-9-6-15-5 4-11 5-18 2 4-18 12-34 14-54Z" fill={fill} />;
    default:
      return null;
  }
};

/** Long hair that falls in front of the shoulders. */
const LOCKS: Partial<Record<Cut, string>> = {
  waves: 'M76 92C58 116 76 140 60 164c-8 14-4 30 8 38 14-4 22-18 20-34-2-18 6-30-2-50ZM164 92c18 24 0 48 16 72 8 14 4 30-8 38-14-4-22-18-20-34 2-18-6-30 2-50Z',
  jasmine: 'M76 92C64 120 64 150 58 196c10 8 24 4 28-10 4-22 2-46 0-70ZM164 92c12 28 12 58 18 104-10 8-24 4-28-10-4-22-2-46 0-70Z',
};

/** What falls over the forehead. */
const PARTED = 'M120 36C112 58 92 68 79 94 76 104 76 114 78 126 62 106 60 74 67 54 76 30 98 17 120 17s44 13 53 37c7 20 5 52-11 72 2-12 2-22-1-32C148 68 128 58 120 36Z';
const FRONT: Record<Cut, string> = {
  braid: PARTED,
  jasmine: PARTED,
  bun: 'M120 36C110 54 86 60 75 92 66 80 64 66 69 53 77 31 98 20 120 20s43 11 51 33c5 13 3 27-6 39C154 60 130 54 120 36Z',
  waves: 'M148 34C138 62 100 70 80 102 77 110 77 118 79 128 62 108 59 74 67 52 76 29 98 16 122 16c26 0 44 15 52 38 6 24 3 52-12 74C166 98 158 62 148 34Z',
  pony: 'M92 34C104 60 142 66 163 104 174 88 176 68 170 52 162 31 142 18 118 18S78 31 70 52c-5 16-3 32 6 46C80 74 88 56 92 34Z',
  curls: 'M136 38C130 58 112 62 104 72 96 74 92 84 86 88 84 98 78 104 78 114 64 100 60 74 68 53 77 30 98 18 122 18s43 13 50 35c6 20 4 40-8 58 0-10-4-14-4-22-8-6-6-14-12-20-8-8-10-20-12-31Z',
  quiff: 'M76 76C64 58 70 38 86 32 86 14 112 2 138 9c28-1 42 24 35 48-1 8-4 14-7 19-2-10-6-16-13-19-18 6-44 5-59-4-8 5-14 12-18 23Z',
  volume: 'M75 82C62 60 62 34 82 25 92 8 118 1 138 6c27 0 45 21 38 47 0 11-4 20-9 29-1-12-5-19-12-24-4-6-9-10-15-11-14 4-34 4-47 0-8 4-12 8-14 15-2 6-3 12-4 20Z',
  messy: 'M75 88C60 62 64 28 98 16c38-12 83 8 76 49-1 8-4 16-7 23-2-10-5-16-10-21-2 5-6 8-10 9 0-6-2-10-5-13-4 8-12 13-20 14 2-5 2-9 1-13-8 9-20 14-32 14-8 0-12 5-16 12Z',
  curtain: 'M108 32C104 52 90 58 82 72 78 84 78 98 72 114 60 98 56 68 66 46 76 20 98 6 124 10c26-2 44 14 52 38 7 22 4 48-8 68-4-16-2-28-10-42C148 58 118 56 108 32Z',
  swept: 'M75 84C62 60 68 24 104 14c36-10 74 12 68 52 0 8-3 14-6 19-2-12-8-20-17-26-8-4-14-10-16-18-8 16-26 24-42 25-8 4-13 10-16 18Z',
  fade: 'M76 78C68 48 84 25 120 24c36 1 52 24 44 54-1-9-4-15-8-19-22-5-50-5-72 0-4 4-7 10-8 19Z',
  curly: 'M77 76C70 62 74 46 88 38h64c14 8 18 24 11 38-2-8-5-12-10-15-20 3-46 3-66 0-5 3-8 7-10 15Z',
};
/** Short at the sides, for him. */
const SIDES = 'M70 102L69 70C70 56 77 46 88 44v18c-6 8-9 20-10 36ZM170 102l1-32C170 56 163 46 152 44v18c6 8 9 20 10 36Z';
const SHINE: Record<Cut, string> = {
  braid: 'M76 68Q86 42 108 32M164 68Q154 42 132 32', jasmine: 'M76 68Q86 42 108 32M164 68Q154 42 132 32', bun: 'M80 62Q90 42 108 34M160 62Q150 42 132 34',
  waves: 'M74 78Q88 46 134 30M162 46q8 12 9 28', pony: 'M164 74Q150 46 106 30M78 46q-6 10-6 22', curls: 'M78 70Q88 42 112 32M162 66Q154 44 138 32',
  quiff: 'M92 46C96 28 116 18 142 20M112 50C120 36 138 28 160 34', volume: 'M84 44C90 26 108 15 130 16M98 44C106 32 122 25 140 26M124 43q18-8 32-2M150 18q14 8 15 24', messy: 'M80 60C82 40 98 26 120 22M104 60C114 52 120 44 122 36M140 26q22 8 24 30', curtain: 'M76 66Q82 42 100 28M166 70Q154 44 118 28M164 50Q154 30 134 20',
  swept: 'M84 60C86 40 104 26 128 24M106 56C120 48 126 38 130 30M142 32q16 6 20 22', fade: 'M96 36q24-8 48 0', curly: 'M88 34q6-8 14-7M116 20q8-5 15-1M146 30q7 2 8 8M106 44q7-6 14-2M132 44q7-5 13 0',
};

const Flowers: React.FC<{ line: Point[]; size?: number }> = ({ line, size = 7 }) => (
  <g>
    {line.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={size} fill={i % 3 === 2 ? '#fff1c4' : '#fffdf6'} stroke="#c7c08e" strokeWidth="1.600" />)}
    <Inner>{line.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.800" fill="#e5b93c" />)}</Inner>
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
    case 'top':
      return (
        <>
          <path d={body} fill={skin} stroke={line} strokeWidth="2.500" />
          <path d={`M61 ${low}C60 208 62 198 68 193Q94 206 120 199 146 206 172 193C178 198 180 208 179 ${low}Z`} fill={paint} />
          <Inner><path d="M97 186q9 5 16 1M143 186q-9 5-16 1" fill="none" stroke={line} strokeWidth="2.500" strokeLinecap="round" opacity=".6" /><path d="M68 196Q94 209 120 202 146 209 172 196" fill="none" stroke={fold} strokeWidth="3" strokeLinecap="round" /></Inner>
        </>
      );
    case 'tee':
      return (
        <>
          <path d={body} fill={paint} />
          <Inner>
            <path d="M99 168q3 20 21 20t21-20Z" fill={skin} /><path d="M98 170q3 21 22 21t22-21" fill="none" stroke={fold} strokeWidth="5" strokeLinecap="round" />
            <path d="M72 204q22 18 45 8M168 204q-22 18-45 8" fill="none" stroke={fold} strokeWidth="3" strokeLinecap="round" opacity=".6" />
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

const SLEEVES: Record<Outfit, 'long' | 'short' | 'none'> = { kurti: 'short', saree: 'short', gown: 'none', hoodie: 'long', shirt: 'short', veshti: 'short', top: 'short', tee: 'short', tux: 'long', jacket: 'long', sherwani: 'long', hero: 'long' };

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
  const face = FACE[girl ? 'girl' : 'man'];
  const has = new Set<Extra>([...style.has, ...plus]);
  const url = (name: string) => `url(#${id}-${name})`;
  const hair = url('hair');
  const white = outfit === 'veshti';
  const drawArm = (pose: ArmPose, i: number) => (
    <Arm key={i} {...pose} skin={skin} line={line} cloth={white ? '#fffaf0' : cloth} fold={white ? '#d9c7a4' : fold} sleeve={SLEEVES[outfit]} bangles={girl && (outfit === 'saree' || outfit === 'kurti')} girl={girl} />
  );
  const turn = `translate(120 155) rotate(${tilt}) scale(.86) translate(-120 -158)`;
  // Clothes leave the throat open; bare shoulders run straight into the neck.
  const collar = (width: number) => (outfit === 'top' || outfit === 'gown' ? `h${width}` : `q${width / 2} ${width / 2} ${width} 0`);
  const body = girl
    ? `M62 ${low}C59 208 66 192 86 185 98 181 107 178 109 172${collar(22)}c2 6 11 9 23 13 20 7 27 23 24 ${low - 185}Z`
    : `M32 ${low}C30 208 42 191 64 184 82 179 96 176 102 166${collar(36)}c6 10 20 13 38 18 22 7 34 24 32 ${low - 184}Z`;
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
        <path d={girl ? 'M110 132h20v40q-2 10-10 10t-10-10Z' : 'M101 124h38v46q-6 14-19 14t-19-14Z'} fill={skin} stroke={line} strokeWidth="2" />
        <Clothes wear={outfit} cloth={cloth} fold={fold} paint={url('cloth')} skin={skin} line={line} low={low} body={body} />
        <Inner>
          <path d={girl ? 'M110 142h20v12q-8 10-20 2Z' : 'M101 138h38v16q-18 14-38 2Z'} fill={line} opacity=".5" />
          {has.has('chain') && <g><path d="M109 176q11 26 22 0" fill="none" stroke={GOLD} strokeWidth="2.200" /><circle cx="120" cy="190" r="3.200" fill={GOLD} /></g>}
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
          {LOCKS[cut] && <path d={LOCKS[cut]} fill={hair} />}
          {[70, 170].map((x) => <ellipse key={x} cx={x} cy="106" rx="7" ry="11" fill={skin} stroke={line} strokeWidth="2.500" />)}
          <path d={face} fill={url('skin')} stroke={line} strokeWidth="2.500" />
          <clipPath id={`${id}-face`}><path d={face} /></clipPath>
          <g className="inner" clipPath={`url(#${id}-face)`}>
            {!girl && <path d="M71 104c4 20 14 34 29 44l20 12H70ZM169 104c-4 20-14 34-29 44l-20 12h50Z" fill={line} opacity=".16" />}
            <path d={FRONT[cut]} transform="translate(0 6)" fill={line} opacity=".35" />
            {[-1, 1].map((side) => <ellipse key={side} cx={120 + side * 33} cy="123" rx="13" ry="8" fill="#ff5470" opacity={girl ? 0.28 : 0.1} />)}
          </g>
          {!girl && cut !== 'curtain' && <path d={SIDES} fill={dark} />}
          {girl && cut === 'bun' && <Inner><path d="M76 82q-8 24 0 48M164 82q8 24 0 48" fill="none" stroke={dark} strokeWidth="3.500" strokeLinecap="round" /></Inner>}
          {cut === 'curly' && <ellipse cx="120" cy="42" rx="38" ry="20" fill={dark} />}
          {cut === 'curly' && puffs([[84, 46, 13], [92, 31, 14], [108, 21, 14], [128, 19, 14], [146, 27, 14], [157, 44, 13]], hair)}
          <path d={FRONT[cut]} fill={hair} stroke={dark} strokeWidth="1.500" strokeLinejoin="round" />
          {cut === 'curly' && puffs([[96, 50, 11], [114, 44, 12], [133, 46, 12], [149, 54, 9], [82, 60, 8]], hair)}
          <Inner>
            <path d={SHINE[cut]} fill="none" stroke="#fff" strokeWidth={girl ? 5 : 3.500} strokeLinecap="round" opacity=".25" />
            <path d={girl ? 'M116 118q4 3 8 0' : 'M124 100q1 8 4 13 0 5-6 5h-5'} fill="none" stroke={line} strokeWidth={girl ? 2.800 : 3} strokeLinecap="round" strokeLinejoin="round" />
            {has.has('bindi') && <circle cx="120" cy="80" r="2.800" fill="#e01b45" />}
            {has.has('nosepin') && <circle cx="126" cy="116" r="1.900" fill={GOLD} />}
            <BigEye side={-1} kind={eyes} look={look} girl={girl} iris={url('iris')} lid={skin} line={line} />
            <BigEye side={1} kind={eyes} look={look} girl={girl} iris={url('iris')} lid={skin} line={line} />
            {BROWS[brows].map((d, i) => <path key={i} d={d} transform={`translate(${i ? 144 : 96} ${girl ? 80 : 84})`} fill="none" stroke={dark} strokeWidth={girl ? 3.800 : 6} strokeLinecap="round" />)}
            <g transform={`translate(120 ${girl ? 134 : 135}) scale(${girl ? 0.8 : 0.92})`}><Lips kind={mouth} lip={lip} girl={girl} /></g>
          </Inner>
          {cut === 'jasmine' && <Flowers line={[[167, 96], [173, 107], [170, 119], [177, 130], [173, 142], [180, 153], [176, 165], [182, 176], [177, 188]]} size={7.500} />}
          {has.has('tikka') && <g><path d="M120 30v26" stroke={GOLD} strokeWidth="3.500" className="inner" /><circle cx="120" cy="60" r="6.500" fill={GOLD} stroke={GOLD_DARK} strokeWidth="2" className="inner" /><circle cx="120" cy="60" r="2.600" fill="#e01b45" className="inner" /></g>}
          {has.has('jhumka') && [70, 170].map((x) => (
            <g key={x}>
              <circle cx={x} cy="117" r="3.500" fill={GOLD} />
              <path d={`M${x - 8.500} 130q0-10 8.500-10t8.500 10Z`} fill={GOLD} stroke={GOLD_DARK} strokeWidth="2" strokeLinejoin="round" />
              <path d={`M${x - 5} 134v1M${x} 135v1M${x + 5} 134v1`} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
          {has.has('hoops') && [70, 170].map((x) => <circle key={x} cx={x} cy="126" r="9" fill="none" stroke={GOLD} strokeWidth="3" />)}
          {extra}
        </g>
        {front.map(drawArm)}
        {over}
      </g>
    </g>
  );
};
