import React from 'react';
import type { StickerId } from '../stickers';
import type { Look } from './StickerWords';

/**
 * Three characters who act out everything: Meenu, Bunty and Bruno the dog. They are put together from the same
 * parts (eyes, mouths, hands, arms), so one character stays the same person in every sticker. Drawn on 240 x 240.
 */

export interface Words {
  text: string;
  look: Look;
  size: number;
  /** The middle of the line the letters stand on. */
  x?: number;
  y?: number;
  tilt?: number;
  /** How far the ends hang down. Below zero, the letters make a smile. */
  bend?: number;
}
export interface Scene {
  drawing: React.ReactNode;
  words: Words[];
}

type Point = [x: number, y: number];
const DARK = '#2a1520';

/** Strokes need to grow with their own width in the white edge. See .sticker-edge. */
const wide = (width: number) => ({ '--edge': `${width + 13}px` }) as React.CSSProperties;
const Stroke: React.FC<{ d: string; color: string; width: number; className?: string }> = ({ d, color, width, className }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={wide(width)} className={className} />
);
/** What is inside the outline adds nothing to the white edge. */
const Inner: React.FC<{ children: React.ReactNode }> = ({ children }) => <g className="inner">{children}</g>;

/* ---------- Faces ---------- */

type EyeKind = 'open' | 'happy' | 'shut' | 'half' | 'wide' | 'wink' | 'teary' | 'squeeze' | 'hearts' | 'roll';
type BrowKind = 'calm' | 'up' | 'angry' | 'sad' | 'doubt';
type MouthKind = 'smile' | 'grin' | 'o' | 'smirk' | 'sad' | 'wail' | 'kiss' | 'flat' | 'tongue' | 'teeth' | 'yawn';

const HEART = 'M0 9C-14-1-11-13-4.500-13-1-13 0-10 0-8 0-10 1-13 4.500-13 11-13 14-1 0 9Z';
const Heart: React.FC<{ at: Point; size?: number; color?: string; className?: string; tilt?: number }> = ({ at: [x, y], size = 1, color = '#ff3d6e', className, tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}>
    <g className={className}>
      <path d={HEART} fill={color} />
      <path d="M-7-5q0-4 3-4.500" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".7" className="inner" />
    </g>
  </g>
);

const Eye: React.FC<{ x: number; y: number; kind: EyeKind; side: 1 | -1; look: Point; lashes?: boolean }> = ({ x, y, kind, side, look: [dx, dy], lashes }) => {
  const lid = (d: string, width = 4.5) => <path d={d} fill="none" stroke={DARK} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
  const flick = lashes && <path d={`M${side * 11}-5l${side * 6}-4M${side * 12} 0l${side * 6}-1`} stroke={DARK} strokeWidth="3" strokeLinecap="round" />;
  const at = `translate(${x} ${y})`;
  if (kind === 'hearts') return <Heart at={[x, y + 2]} size={1.15} className="st-pop" />;
  if (kind === 'happy' || (kind === 'wink' && side > 0)) return <g transform={at}>{lid('M-12 4Q0-13 12 4', 5)}{lashes && <path d={`M${side * 12} 2l${side * 5}-3`} stroke={DARK} strokeWidth="3" strokeLinecap="round" />}</g>;
  if (kind === 'shut') return <g transform={at}>{lid('M-12-1Q0 11 12-1', 5)}{lashes && <path d={`M${side * 11} 2l${side * 5} 3M${side * 6} 6l${side * 3} 4`} stroke={DARK} strokeWidth="3" strokeLinecap="round" />}</g>;
  if (kind === 'squeeze') return <g transform={at}>{lid(side > 0 ? 'M10-9L-7 0 10 9' : 'M-10-9L7 0-10 9', 5)}</g>;
  const big = kind === 'wide' || kind === 'teary' ? 1.16 : 1;
  const [px, py] = kind === 'roll' ? [side * -1 + 3, -6] : [dx, dy];
  const clip = kind === 'half' || kind === 'roll';
  return (
    <g transform={`${at} scale(${big})`}>
      <ellipse rx="12" ry="13" fill="#fff" />
      <circle cx={px} cy={py + (clip && kind === 'half' ? 2 : 0)} r={kind === 'wide' ? 6 : 8.5} fill="#5a2d17" />
      <circle cx={px} cy={py + (clip && kind === 'half' ? 2 : 0)} r={kind === 'wide' ? 3.500 : 5} fill={DARK} />
      <circle cx={px + 3} cy={py - 3.500} r="2.900" fill="#fff" />
      {kind === 'teary' && <><circle cx={px - 3} cy={py + 4} r="2" fill="#fff" /><path d="M-11 6q11 9 22 0-2 7-11 7T-11 6Z" fill="#8fd6ff" /></>}
      {clip && <path d={kind === 'half' ? 'M-13-1Q-13-14 0-14T13-1Z' : 'M-13-6Q-9-14 0-14T13-6Z'} fill="var(--lid)" />}
      {lid(kind === 'half' ? 'M-13-1H13' : 'M-13-4Q-9-14 0-14T13-4')}
      {flick}
    </g>
  );
};

const BROWS: Record<BrowKind, [left: string, right: string]> = {
  calm: ['M-11 1Q-2-6 10-1', 'M11 1Q2-6-10-1'],
  up: ['M-11-3Q-1-12 10-6', 'M11-3Q1-12-10-6'],
  angry: ['M-12-7L10 4', 'M12-7L-10 4'],
  sad: ['M-11 3Q0-2 9-9', 'M11 3Q0-2-9-9'],
  doubt: ['M-11 4Q0 0 10 4', 'M11-6Q0-15-10-7'],
};

const Mouth: React.FC<{ kind: MouthKind; lip: string }> = ({ kind, lip }) => {
  const curve = (d: string) => <path d={d} fill="none" stroke={lip} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />;
  switch (kind) {
    case 'smile': return curve('M-14-3Q0 12 14-3');
    case 'smirk': return curve('M-12 2Q4 7 14-7');
    case 'sad': return curve('M-13 5Q0-8 13 5');
    case 'flat': return curve('M-11 1H11');
    case 'o': return <><ellipse rx="9" ry="11" cy="2" fill={lip} /><ellipse rx="5.500" ry="7.500" cy="2" fill="#5c0f22" /></>;
    case 'yawn': return <><ellipse rx="13" ry="15" cy="4" fill="#5c0f22" stroke={lip} strokeWidth="3.500" /><ellipse rx="8" ry="6" cy="12" fill="#ff7d8c" /></>;
    case 'kiss': return <path d="M-8-6Q-2-10 0-5 2-10 8-6 9-1 3 0 9 3 5 8 0 11-5 8-9 3-3 0-9-1-8-6Z" fill={lip} />;
    case 'teeth': return <><path d="M-15-6H15Q17 9 10 9H-10Q-17 9-15-6Z" fill="#fff" stroke={lip} strokeWidth="3.500" strokeLinejoin="round" /><path d="M-15 1.500H15M-8-5V8M0-5V8M8-5V8" stroke="#cbbcc4" strokeWidth="1.800" /></>;
    case 'wail': return <><path d="M-19 13Q-19-10 0-10T19 13Q0 4-19 13Z" fill="#5c0f22" stroke={lip} strokeWidth="3.500" strokeLinejoin="round" /><path d="M-11 8Q0-3 11 8 0 3-11 8Z" fill="#ff7d8c" /></>;
    case 'tongue': return <><path d="M-15-6Q0-1 15-6 14 7 0 7T-15-6Z" fill="#5c0f22" stroke={lip} strokeWidth="3.500" strokeLinejoin="round" /><path d="M-6 3H8V12Q8 19 1 19T-6 12Z" fill="#ff7d8c" /><path d="M1 5v8" stroke="#d94c62" strokeWidth="2" strokeLinecap="round" /></>;
    default: return <><path d="M-18-8Q0-3 18-8 18 15 0 15T-18-8Z" fill="#5c0f22" /><path d="M-9 11Q0 3 9 11 5 15 0 15T-9 11Z" fill="#ff7d8c" /><path d="M-16-7Q0-2 16-7L14-1Q0 4-14-1Z" fill="#fff" /><path d="M-18-8Q0-3 18-8 18 15 0 15T-18-8Z" fill="none" stroke={lip} strokeWidth="3.500" strokeLinejoin="round" /></>;
  }
};

interface Mood {
  eyes?: EyeKind;
  brows?: BrowKind;
  mouth?: MouthKind;
  look?: Point;
}

/* ---------- Hands and arms ---------- */

type HandKind = 'palm' | 'fist' | 'point' | 'thumb' | 'two' | 'call' | 'grip';
const FINGERS: Record<HandKind, string> = {
  palm: 'M-9-18L-14-35M-3-20L-5-42M4-20L5-42M10-18L15-34M10-7L23-16',
  fist: '',
  point: 'M-6-18V-45',
  thumb: 'M-2-20L-5-42',
  two: 'M-5-18L-12-44M4-18L10-44',
  call: 'M-9-16L-19-36M9-12L25-19',
  grip: '',
};
const Hand: React.FC<{ at: Point; kind: HandKind; turn?: number; flip?: boolean; skin: string; line: string }> = ({ at: [x, y], kind, turn = 0, flip, skin, line }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -1.1 : 1.1} 1.1)`}>
    <rect x="-13" y="-24" width="26" height="27" rx="11" fill={line} />
    {FINGERS[kind] && <Stroke d={FINGERS[kind]} color={line} width={11.500} />}
    {FINGERS[kind] && <Stroke d={FINGERS[kind]} color={skin} width={8.500} />}
    <rect x="-11.500" y="-22.500" width="23" height="24" rx="9.500" fill={skin} />
    {kind !== 'palm' && (
      <g fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" className="inner">
        <path d={kind === 'thumb' ? 'M2-17h8M2-11h8M2-5h7' : 'M-4-21v8M2-21v8M7-20v7'} />
        {kind !== 'thumb' && kind !== 'call' && <path d="M-11-7Q0-13 5-7T-7-1" />}
      </g>
    )}
  </g>
);

interface ArmPose {
  /** Shoulder, elbow and wrist. */
  bones: [Point, Point, Point];
  hand: HandKind;
  turn?: number;
  flip?: boolean;
  className?: string;
}

/* ---------- Meenu and Bunty ---------- */

const MEENU = { skin: '#e0a071', line: '#b56f45', lip: '#cf2646', lid: '#8e5fc7' };
const BUNTY = { skin: '#c98a5c', line: '#97592f', lip: '#8d3426', lid: '#b57648' };

const Arm: React.FC<ArmPose & { skin: string; line: string; cloth: string; fold: string; long?: boolean }> = ({ bones: [a, b, c], hand, turn, flip, className, skin, line, cloth, fold, long }) => {
  const mid: Point = [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3];
  const cuff: Point = [(b[0] + c[0] * 3) / 4, (b[1] + c[1] * 3) / 4];
  const whole = `M${a}L${b}L${c}`;
  const sleeve = long ? `M${a}L${b}L${cuff}` : `M${a}L${mid}`;
  return (
    <g className={className} style={{ transformOrigin: a[0] < 120 ? '90% 90%' : '10% 90%' }}>
      <Stroke d={whole} color={line} width={22} />
      <Stroke d={whole} color={skin} width={18.500} />
      <Stroke d={sleeve} color={fold} width={31} />
      <Stroke d={sleeve} color={cloth} width={27.500} />
      <Hand at={c} kind={hand} turn={turn} flip={flip} skin={skin} line={line} />
    </g>
  );
};

interface PersonProps extends Mood {
  who: 'meenu' | 'bunty';
  /** The colour of the clothes, and of their folds. */
  cloth: [string, string];
  /** Arms behind the head and in front of it. */
  back?: ArmPose[];
  front?: ArmPose[];
  tilt?: number;
  /** Over the face, and moving with it: tears, glasses. */
  extra?: React.ReactNode;
  over?: React.ReactNode;
  move?: string;
  place?: string;
}

const Person: React.FC<PersonProps> = ({ who, cloth: [cloth, fold], back = [], front = [], tilt = 0, extra, over, move, place, eyes = 'open', brows = 'calm', mouth = 'smile', look = [0, 0] }) => {
  const girl = who === 'meenu';
  const { skin, line, lip, lid } = girl ? MEENU : BUNTY;
  const hair = girl ? '#33182b' : '#2a1b18';
  const shine = girl ? '#7a3f63' : '#6b4636';
  const arm = (pose: ArmPose, i: number) => <Arm key={i} {...pose} skin={skin} line={line} cloth={cloth} fold={fold} long={!girl} />;
  return (
    <g transform={place}>
      <g className={move} style={{ '--lid': lid } as React.CSSProperties}>
        {back.map(arm)}
        {girl && (
          // The braid, over the shoulder.
          <g>
            <path d="M62 104C54 52 84 28 120 28s66 24 58 76c-3 30-10 44-24 52H86C72 148 65 134 62 104Z" fill={hair} />
          </g>
        )}
        <path d="M58 236C56 194 76 174 104 169h32c28 5 48 25 46 67Z" fill={fold} />
        <path d="M62 236C60 197 78 178 105 172.500h30c27 5.500 45 24.500 43 63.500Z" fill={cloth} />
        <path d="M106 140h28v32q-4 15-14 15t-14-15Z" fill={skin} />
        <Inner>
          <path d="M106 150q14 10 28 0v9q-14 10-28 0Z" fill={line} opacity=".6" />
          {girl ? (
            <>
              <path d="M104 172q2 18 16 18t16-18" fill="none" stroke="#ffc933" strokeWidth="5.500" strokeLinecap="round" />
              <path d="M120 192v44" stroke="#ffc933" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M100 172q20 26 40 0l7 5q-27 36-54 0Z" fill={fold} />
              <path d="M110 194v20M130 194v20" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" />
            </>
          )}
        </Inner>
        <g transform={`rotate(${tilt} 120 150)`}>
          {girl && (
            <g>
              <path d="M160 126q18 12 15 32t-8 34" fill="none" stroke={hair} strokeWidth="19" strokeLinecap="round" style={wide(19)} />
              <Inner><path d="M167 132l12 8M180 146l-15 5M166 159l15 4M178 172l-15 4M161 184l14 3" stroke={shine} strokeWidth="3" strokeLinecap="round" /></Inner>
              <path d="M158 192h17" stroke="#ff3d6e" strokeWidth="9" strokeLinecap="round" style={wide(9)} />
              <path d="M166 199l-7 14h16Z" fill={hair} stroke={hair} strokeWidth="4" strokeLinejoin="round" />
            </g>
          )}
          {[76, 164].map((x) => <circle key={x} cx={x} cy="104" r="10" fill={skin} stroke={line} strokeWidth="2.500" />)}
          <path d="M78 92C78 60 96 46 120 46s42 14 42 46c0 32-18 58-42 58S78 124 78 92Z" fill={skin} stroke={line} strokeWidth="2.500" />
          <Inner>
            <ellipse cx="91" cy="120" rx="9" ry="6" fill="#f2545b" opacity=".38" />
            <ellipse cx="149" cy="120" rx="9" ry="6" fill="#f2545b" opacity=".38" />
          </Inner>
          {girl ? (
            <>
              <path d="M120 44C104 62 84 72 76 106 58 66 80 30 120 30s62 36 44 76C156 72 136 62 120 44Z" fill={hair} />
              <Inner>
                <path d="M84 68Q92 48 110 40M156 68Q148 48 130 40" fill="none" stroke={shine} strokeWidth="5" strokeLinecap="round" />
                <circle cx="120" cy="71" r="4" fill="#e01b45" />
                <path d="M118 114q3 4 7 0" fill="none" stroke={line} strokeWidth="3" strokeLinecap="round" />
                <circle cx="127" cy="113" r="2.200" fill="#ffc933" />
              </Inner>
              {/* A marigold behind the ear, and earrings that swing. */}
              <g transform="translate(76 70)">
                {[0, 60, 120, 180, 240, 300].map((turn) => <circle key={turn} cy="-9" r="7.500" fill={turn % 120 ? '#ff8a00' : '#ffa726'} transform={`rotate(${turn})`} />)}
                <circle r="6.500" fill="#ffd23f" />
              </g>
              {[73, 167].map((x) => (
                <g key={x}>
                  <path d={`M${x - 8} 126q0-10 8-10t8 10Z`} fill="#ffc933" stroke="#d98a00" strokeWidth="2" strokeLinejoin="round" />
                  <path d={`M${x - 5} 130v1M${x} 131v1M${x + 5} 130v1`} stroke="#e01b45" strokeWidth="4" strokeLinecap="round" />
                </g>
              ))}
            </>
          ) : (
            <>
              <path d="M78 100C76 138 98 154 120 154s44-16 42-54c-4 14-8 18-17 16-10-4-15-4-25-4s-15 0-25 4c-9 2-13-2-17-16Z" fill={hair} />
              <path d="M74 92C64 52 78 36 96 34c6-16 34-22 50-10 22-2 32 28 20 68-3-14-6-20-12-26-18 4-46 4-62-6-8 6-14 16-18 32Z" fill={hair} />
              <Inner>
                <path d="M92 50q12-20 42-16M142 38q14 0 17 16" fill="none" stroke={shine} strokeWidth="5" strokeLinecap="round" />
                <path d="M114 107q6 6 12 0" fill="none" stroke={line} strokeWidth="3.500" strokeLinecap="round" />
              </Inner>
            </>
          )}
          <Inner>
            <Eye x={102} y={98} kind={eyes} side={-1} look={look} lashes={girl} />
            <Eye x={138} y={98} kind={eyes} side={1} look={look} lashes={girl} />
            {BROWS[brows].map((d, i) => <path key={i} d={d} transform={`translate(${i ? 139 : 101} ${girl ? 78 : 77})`} fill="none" stroke={hair} strokeWidth={girl ? 4.500 : 7} strokeLinecap="round" />)}
            <g transform="translate(120 130)"><Mouth kind={mouth} lip={lip} /></g>
          </Inner>
          {extra}
        </g>
        {front.map(arm)}
        {over}
      </g>
    </g>
  );
};

/* ---------- Bruno ---------- */

const FUR = { cream: '#fff3df', edge: '#dcae82', brown: '#b9652f', dark: '#8a4420' };
const Leg: React.FC<{ from: Point; to: Point; via?: Point; brown?: boolean; className?: string }> = ({ from, to, via, brown, className }) => {
  const d = `M${from}${via ? `Q${via} ${to}` : `L${to}`}`;
  const [x, y] = to;
  return (
    <g className={className} style={{ transformOrigin: from[0] < 120 ? '90% 90%' : '10% 90%' }}>
      <Stroke d={d} color={brown ? FUR.dark : FUR.edge} width={25} />
      <circle cx={x} cy={y} r="15.500" fill={brown ? FUR.dark : FUR.edge} />
      <Stroke d={d} color={brown ? FUR.brown : FUR.cream} width={21} />
      <circle cx={x} cy={y} r="13.500" fill={brown ? FUR.brown : FUR.cream} />
      <path d={`M${x - 4} ${y - 11}v6M${x + 4} ${y - 11}v6`} stroke={brown ? FUR.dark : FUR.edge} strokeWidth="2.500" strokeLinecap="round" className="inner" />
    </g>
  );
};

interface DogProps extends Mood {
  ears?: 'down' | 'up';
  tilt?: number;
  behind?: React.ReactNode;
  left?: { to: Point; via?: Point; className?: string };
  right?: { to: Point; via?: Point; className?: string };
  /** Held in front of the chest, under the paws. */
  held?: React.ReactNode;
  over?: React.ReactNode;
  extra?: React.ReactNode;
  move?: string;
  place?: string;
}
const DogHead: React.FC<Pick<DogProps, 'ears' | 'extra'> & Mood> = ({ ears = 'down', extra, eyes = 'open', brows = 'calm', mouth = 'smile', look = [0, 0] }) => (
  <>
    {ears === 'down' ? (
      <path d="M82 44C56 34 38 58 36 92c-1 20 8 32 20 30 14-3 18-22 26-44ZM158 44c26-10 44 14 46 48 1 20-8 32-20 30-14-3-18-22-26-44Z" fill={FUR.dark} />
    ) : (
      <><path d="M88 52C70 14 44-2 32 8c-10 12 2 52 32 76ZM152 52c18-38 44-54 56-44 10 12-2 52-32 76Z" fill={FUR.dark} /><Inner><path d="M74 50C62 26 48 14 42 18c-4 8 4 30 20 46ZM166 50c12-24 26-36 32-32 4 8-4 30-20 46Z" fill="#e79a72" /></Inner></>
    )}
    <path d="M120 26c38 0 60 24 60 58 0 38-24 60-60 60s-60-22-60-60c0-34 22-58 60-58Z" fill={FUR.cream} stroke={FUR.edge} strokeWidth="2.500" />
    <Inner>
      <path d="M126 27.500c33 2 53 25 53 56.500 0 10-4 18-12 20-22 2-34-10-38-28-3-16-4-32-3-48.500Z" fill={FUR.brown} />
      <path d="M92 114c0-17 11-24 28-24s28 7 28 24-12 28-28 28-28-11-28-28Z" fill="#fff" />
      <ellipse cx="80" cy="106" rx="9" ry="6" fill="#f2545b" opacity=".35" />
      <ellipse cx="161" cy="106" rx="9" ry="6" fill="#ff6b6b" opacity=".5" />
      <Eye x={98} y={80} kind={eyes} side={-1} look={look} />
      <Eye x={144} y={80} kind={eyes} side={1} look={look} />
      {BROWS[brows].map((d, i) => <path key={i} d={d} transform={`translate(${i ? 145 : 97} 57)`} fill="none" stroke={DARK} strokeWidth="5" strokeLinecap="round" />)}
      <g transform="translate(120 124)"><Mouth kind={mouth} lip={DARK} /></g>
      <path d="M107 97q0-7 13-7t13 7q-1 11-13 12-12-1-13-12Z" fill={DARK} />
      <path d="M113 95q4-2.500 8-1.500" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </Inner>
    {extra}
  </>
);
const Bruno: React.FC<DogProps> = ({ tilt = 0, behind, left = { to: [98, 214] }, right = { to: [142, 214] }, held, over, move, place, ...head }) => (
  <g transform={place}>
    <g className={move} style={{ '--lid': '#e8cfae' } as React.CSSProperties}>
      {behind}
      <g className="st-wave" style={{ transformOrigin: '0% 100%' }}><Stroke d="M160 206Q196 206 200 172" color={FUR.dark} width={17} /></g>
      <path d="M120 120c34 0 52 34 52 66 0 30-20 44-52 44s-52-14-52-44c0-32 18-66 52-66Z" fill={FUR.cream} stroke={FUR.edge} strokeWidth="2.500" />
      <Inner><path d="M170 186c0-26-11-48-30-58-8 24 4 56 28 74 1-5 2-10 2-16Z" fill={FUR.brown} /></Inner>
      {[78, 162].map((x) => <g key={x}><ellipse cx={x} cy="222" rx="24" ry="14" fill={FUR.cream} stroke={FUR.edge} strokeWidth="2.500" /><path d={`M${x - 6} 212v7M${x + 6} 212v7`} stroke={FUR.edge} strokeWidth="2.500" strokeLinecap="round" className="inner" /></g>)}
      <path d="M86 146q34 20 68 0" fill="none" stroke="#1ea7ff" strokeWidth="10" strokeLinecap="round" style={wide(10)} />
      <circle cx="120" cy="164" r="9" fill="#ffc933" stroke="#d98a00" strokeWidth="2.500" />
      <g transform={`rotate(${tilt} 120 130)`}><DogHead {...head} /></g>
      {held}
      <Leg from={[86, 170]} {...left} />
      <Leg from={[154, 170]} brown {...right} />
      {over}
    </g>
  </g>
);

/* ---------- Things ---------- */

const Tears: React.FC<{ y?: number }> = ({ y = 112 }) => (
  <g className="st-tear">
    {[-1, 1].map((side) => (
      <path key={side} d={`M${120 + side * 20} ${y}q${side * 10} 14 ${side * 9} 34q-${side > 0 ? 6 : -6} 9-${side > 0 ? 12 : -12} 0Q${120 + side * 14} ${y + 16} ${120 + side * 20} ${y}Z`} fill="#5cc8ff" stroke="#2a9fe0" strokeWidth="2" strokeLinejoin="round" />
    ))}
  </g>
);
/** Short lines that burst out from a point. */
const Burst: React.FC<{ at: Point; from?: number; to?: number; near?: number; far?: number; count?: number; color?: string; width?: number }> = ({ at: [x, y], from = 0, to = 360, near = 30, far = 46, count = 5, color = '#ffb300', width = 7 }) => (
  <g className="st-pop">
    {Array.from({ length: count }, (_, i) => {
      const turn = ((from + ((to - from) * i) / (count - (to - from === 360 ? 0 : 1)) - 90) * Math.PI) / 180;
      const p = (r: number) => `${(x + Math.cos(turn) * r).toFixed(1)} ${(y + Math.sin(turn) * r).toFixed(1)}`;
      return <Stroke key={i} d={`M${p(near)}L${p(far)}`} color={color} width={width} />;
    })}
  </g>
);
const Star: React.FC<{ at: Point; size?: number; color?: string }> = ({ at: [x, y], size = 1, color = '#ffc21a' }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}><path className="st-pop" d="M0-14Q2-2 14 0 2 2 0 14-2 2-14 0-2-2 0-14Z" fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" /></g>
);
const Cup: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="st-steam"><Stroke d="M-9-26q-7-8 0-16M6-26q-7-8 0-16" color="#a9bccf" width={5} /></g>
    <path d="M-20-18H18L13 18Q12 23 7 23H-9Q-14 23-15 18Z" fill="#ff7a3d" stroke="#c94a12" strokeWidth="3" strokeLinejoin="round" />
    <Inner><ellipse cy="-17" cx="-1" rx="18" ry="5.500" fill="#8a4a1f" stroke="#c94a12" strokeWidth="3" /><path d="M-13-4L-10 14" stroke="#ffb48c" strokeWidth="5" strokeLinecap="round" /></Inner>
  </g>
);
const Zs: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`} className="st-float"><Stroke d="M0 0h15L0 17h15M20-26h20L20-4h20" color="#5b3fd6" width={6} /></g>
);
const PartyHat: React.FC<{ at: Point; tilt?: number }> = ({ at: [x, y], tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <path d="M-24 8L0-46 24 8Q0 16-24 8Z" fill="#8b4dff" stroke="#8b4dff" strokeWidth="4" strokeLinejoin="round" />
    <Inner><path d="M-17-8L12-19M-9-25L6-32M-22 6L21-3" stroke="#ffd23f" strokeWidth="6" /></Inner>
    <circle cy="-48" r="9" fill="#ff3d6e" />
  </g>
);
const Confetti = () => (
  <g className="st-float">
    {([[22, 60, '#ff3d6e'], [44, 26, '#ffc21a'], [206, 34, '#1ea7ff'], [224, 74, '#2fbf71'], [14, 104, '#8b4dff'], [186, 12, '#ff8a00']] as const).map(([x, y, color], i) => (
      <rect key={i} x={x - 6} y={y - 5} width="12" height="10" rx="2.500" fill={color} transform={`rotate(${i * 37} ${x} ${y})`} />
    ))}
  </g>
);
const Glasses: React.FC<{ y?: number; gap?: number }> = ({ y = 98, gap = 19 }) => (
  <g transform={`translate(120 ${y})`}>
    <path d={`M${-gap - 21}-13H${gap + 21}l-4 20q-3 9-12 9h-8q-9 0-12-10L3-2H-3L${-gap + 15} 6q-3 10-12 10h-8q-9 0-12-9Z`} fill="#1b1524" stroke="#1b1524" strokeWidth="4" strokeLinejoin="round" />
    <path d={`M${-gap - 9}-5l-6 12M${-gap + 1}-5l-6 12M${gap - 1}-5l-6 12M${gap + 9}-5l-6 12`} stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" className="inner" />
  </g>
);

const arm = (side: 'l' | 'r', elbow: Point, wrist: Point, hand: HandKind, turn = 0, more: Partial<ArmPose> = {}): ArmPose => ({
  bones: [side === 'l' ? [78, 200] : [162, 200], elbow, wrist], hand, turn, flip: side === 'l', ...more,
});
const at = (text: string, look: Look, size: number, y = 245, more: Partial<Words> = {}): Words => ({ text, look, size, y, ...more });

const PINK: [string, string] = ['#f0378a', '#b51a63'];
const TEAL: [string, string] = ['#0fb5a6', '#077a72'];
const VIOLET: [string, string] = ['#8450e8', '#5a2cb8'];
const ORANGE: [string, string] = ['#ff8a2b', '#cc5a05'];
const BLUE: [string, string] = ['#1ea7ff', '#0a75c2'];
const RED: [string, string] = ['#f04444', '#b01f2c'];
const GREEN: [string, string] = ['#35b765', '#1a8042'];

export const CAST = {
  /* Meenu */
  meenuhi: {
    drawing: <Person who="meenu" cloth={PINK} eyes="happy" brows="up" mouth="grin" tilt={-5} front={[arm('r', [208, 168], [200, 112], 'palm', 12, { className: 'st-wave' })]} />,
    words: [at('Hey!', ['Chewy', 'orange'], 60, 245, { x: 104 })],
  },
  meenuyes: {
    drawing: <Person who="meenu" cloth={TEAL} eyes="wink" brows="up" mouth="grin" tilt={6} front={[arm('l', [40, 186], [48, 132], 'thumb', -6, { className: 'st-bob' })]} />,
    words: [at('Haan ji!', ['Chewy', 'pink'], 47, 245)],
  },
  meenuno: {
    drawing: <Person who="meenu" cloth={ORANGE} eyes="half" brows="doubt" mouth="flat" tilt={-6} move="st-shake" front={[arm('r', [206, 176], [204, 118], 'point', 4, { className: 'st-wave' })]} />,
    words: [at('Nahi!', ['Lilita One', 'red'], 52, 245, { x: 108 })],
  },
  meenunamaste: {
    drawing: (
      <Person who="meenu" cloth={VIOLET} eyes="shut" brows="calm" mouth="smile" move="st-breathe" place="translate(0 -4)"
        front={[arm('l', [62, 216], [112, 206], 'grip', 62), arm('r', [178, 216], [128, 206], 'grip', -62)]}
        over={<g><path d="M120 144q-13 14-13 34v22q0 8 13 8t13-8v-22q0-20-13-34Z" fill={MEENU.skin} stroke={MEENU.line} strokeWidth="2.500" strokeLinejoin="round" /><path d="M120 150v50" stroke={MEENU.line} strokeWidth="2.500" className="inner" /></g>} />
    ),
    words: [at('Namaste', ['Pacifico', 'pink'], 41, 245)],
  },
  meenuhaww: {
    drawing: (
      <><Burst at={[120, 112]} from={-58} to={58} near={96} far={112} count={5} color="#ff3d6e" /><Person who="meenu" cloth={BLUE} eyes="wide" brows="up" mouth="yawn" move="st-pop" place="translate(12 22) scale(.9)"
        front={[arm('l', [50, 190], [70, 152], 'palm', 12), arm('r', [190, 190], [170, 152], 'palm', -12)]} /></>
    ),
    words: [at('Hai Rabba!', ['Bangers', 'purple'], 45, 245)],
  },
  meenulol: {
    drawing: <Person who="meenu" cloth={ORANGE} eyes="squeeze" brows="up" mouth="grin" tilt={-12} move="st-jump" front={[arm('l', [46, 214], [92, 214], 'palm', 70), arm('r', [208, 180], [190, 142], 'palm', -30)]} extra={<g className="st-drop"><path d="M74 96q-16 6-15 15 1 7 8 6 8-2 7-21ZM166 96q16 6 15 15-1 7-8 6-8-2-7-21Z" fill="#5cc8ff" /></g>} />,
    words: [at('Hahaha', ['Chewy', 'teal'], 52, 245)],
  },
  meenucry: {
    drawing: <Person who="meenu" cloth={VIOLET} eyes="shut" brows="sad" mouth="wail" tilt={4} move="st-breathe" extra={<Tears />} front={[arm('l', [40, 190], [64, 140], 'fist', 24), arm('r', [200, 190], [176, 140], 'fist', -24)]} />,
    words: [at('Kyuuun?', ['Chewy', 'blue'], 49, 245)],
  },
  meenuangry: {
    drawing: (
      <><g className="st-steam"><Stroke d="M52 58q-18-6-14-22 4-14 20-8M188 58q18-6 14-22-4-14-20-8" color="#b8c6d6" width={10} /></g><Person who="meenu" cloth={RED} eyes="open" brows="angry" mouth="teeth" move="st-shake" front={[arm('l', [36, 206], [86, 222], 'fist', 82), arm('r', [204, 206], [154, 222], 'fist', -82)]} extra={<g className="inner"><ellipse cx="120" cy="116" rx="40" ry="16" fill="#ff2b2b" opacity=".16" /></g>} /></>
    ),
    words: [at('Gussa!', ['Bangers', 'red'], 52, 245)],
  },
  meenulove: {
    drawing: <><Heart at={[30, 64]} size={1.5} tilt={-16} className="st-float" /><Heart at={[212, 46]} size={1.9} tilt={14} className="st-float" /><Person who="meenu" cloth={PINK} eyes="hearts" brows="up" mouth="grin" move="st-bob" front={[arm('l', [46, 210], [86, 204], 'palm', 58), arm('r', [194, 210], [154, 204], 'palm', -58)]} /></>,
    words: [at('Love you', ['Pacifico', 'red'], 40, 245)],
  },
  meenukiss: {
    drawing: <><Person who="meenu" cloth={TEAL} eyes="wink" brows="up" mouth="kiss" tilt={-7} front={[arm('r', [204, 196], [176, 158], 'palm', -8)]} /><Heart at={[196, 88]} size={1.4} tilt={12} className="st-float" /><Heart at={[218, 50]} size={2} tilt={18} className="st-float" /></>,
    words: [at('Mwaah!', ['Pacifico', 'pink'], 43, 245, { x: 112 })],
  },
  meenuslay: {
    drawing: <><Star at={[28, 60]} size={1.4} /><Star at={[214, 40]} size={1.8} /><Star at={[222, 112]} /><Person who="meenu" cloth={VIOLET} mouth="smirk" tilt={8} extra={<Glasses />} front={[arm('l', [34, 196], [58, 140], 'two', -14)]} /></>,
    words: [at('Ekdum hit', ['Bangers', 'gold'], 45, 245)],
  },
  meenuchai: {
    drawing: <Person who="meenu" cloth={GREEN} eyes="happy" brows="up" mouth="smile" tilt={-4} front={[arm('r', [206, 212], [180, 178], 'grip', -10)]} over={<><Cup at={[196, 150]} /><g className="inner"><Stroke d="M176 156h16M177 165h15" color={MEENU.skin} width={8.500} /></g></>} />,
    words: [at('Chai?', ['Chewy', 'brown'], 54, 245, { x: 98 })],
  },
  meenunight: {
    drawing: (
      <><Zs at={[186, 58]} /><Person who="meenu" cloth={BLUE} eyes="shut" brows="calm" mouth="smile" tilt={-9} move="st-breathe"
        front={[arm('l', [40, 208], [58, 172], 'palm', 34)]}
        extra={<g><path d="M78 62Q120 40 162 62L160 78Q120 58 80 78Z" fill="#ffd23f" stroke="#e0a100" strokeWidth="2.500" strokeLinejoin="round" /><path d="M96 60v8M108 56v8M132 56v8M144 60v8" stroke="#e0a100" strokeWidth="3" strokeLinecap="round" className="inner" /></g>} /></>
    ),
    words: [at('Good night', ['Chewy', 'purple'], 41, 245)],
  },
  meenucall: {
    drawing: <><Burst at={[190, 104]} from={0} to={90} near={36} far={49} count={4} color="#1ea7ff" /><Person who="meenu" cloth={ORANGE} eyes="wink" brows="up" mouth="grin" tilt={5} front={[arm('r', [212, 182], [184, 132], 'call', -20, { className: 'st-shake' })]} /></>,
    words: [at('Call me!', ['Lilita One', 'teal'], 45, 245, { x: 112 })],
  },
  meenushh: {
    drawing: <Person who="meenu" cloth={PINK} eyes="open" look={[4, 0]} brows="angry" mouth="o" tilt={-3} front={[arm('r', [186, 212], [130, 178], 'point', -4)]} />,
    words: [at('Chup!', ['Bangers', 'pink'], 54, 245, { x: 110 })],
  },
  meenuplease: {
    drawing: (
      <Person who="meenu" cloth={TEAL} eyes="teary" brows="sad" mouth="sad" tilt={5} move="st-breathe" place="translate(0 -4)"
        front={[arm('l', [62, 216], [110, 200], 'fist', 42), arm('r', [178, 216], [130, 200], 'fist', -42)]} />
    ),
    words: [at('Pleeease', ['Chewy', 'purple'], 45, 245)],
  },

  /* Bunty */
  buntyhi: {
    drawing: <Person who="bunty" cloth={BLUE} eyes="open" brows="up" mouth="grin" tilt={5} front={[arm('l', [34, 172], [42, 116], 'palm', -10, { className: 'st-wave' })]} />,
    words: [at('Oye!', ['Bangers', 'gold'], 59, 245, { x: 130 })],
  },
  buntybro: {
    drawing: <><Burst at={[196, 118]} from={-40} to={50} near={34} far={48} count={4} /><Person who="bunty" cloth={ORANGE} eyes="wink" brows="up" mouth="grin" tilt={-5} front={[arm('r', [212, 194], [196, 142], 'fist', 14, { className: 'st-pop' })]} /></>,
    words: [at('Bhaaai!', ['Lilita One', 'blue'], 49, 245, { x: 108 })],
  },
  buntydone: {
    drawing: <Person who="bunty" cloth={GREEN} eyes="happy" brows="up" mouth="grin" move="st-bob" front={[arm('l', [30, 196], [44, 142], 'thumb', -8), arm('r', [210, 196], [196, 142], 'thumb', 8)]} />,
    words: [at('Ho gaya!', ['Lilita One', 'orange'], 43, 245)],
  },
  buntyno: {
    drawing: <Person who="bunty" cloth={RED} eyes="shut" brows="angry" mouth="flat" move="st-shake" front={[arm('l', [70, 226], [150, 168], 'palm', 36), arm('r', [170, 226], [90, 168], 'palm', -36)]} />,
    words: [at('Bilkul nahi', ['Bangers', 'red'], 43, 245)],
  },
  buntywhat: {
    drawing: <><Person who="bunty" cloth={VIOLET} eyes="wide" brows="doubt" mouth="flat" tilt={9} front={[arm('l', [30, 208], [34, 160], 'palm', -34), arm('r', [210, 208], [206, 160], 'palm', 34)]} /></>,
    words: [at('Matlab?', ['Chewy', 'gold'], 50, 245)],
  },
  buntylol: {
    drawing: <Person who="bunty" cloth={ORANGE} eyes="squeeze" brows="up" mouth="grin" tilt={12} move="st-jump" front={[arm('l', [42, 212], [88, 214], 'palm', 70), arm('r', [202, 176], [184, 138], 'fist', -20)]} extra={<g className="st-drop"><path d="M74 96q-16 6-15 15 1 7 8 6 8-2 7-21ZM166 96q16 6 15 15-1 7-8 6-8-2-7-21Z" fill="#5cc8ff" /></g>} />,
    words: [at('Mar gaya', ['Bangers', 'teal'], 49, 245)],
  },
  buntycry: {
    drawing: <Person who="bunty" cloth={BLUE} eyes="teary" brows="sad" mouth="wail" move="st-breathe" extra={<Tears />} />,
    words: [at('Kat gaya', ['Chewy', 'blue'], 49, 245)],
  },
  buntymoney: {
    drawing: (
      <Person who="bunty" cloth={GREEN} eyes="half" brows="sad" mouth="sad" tilt={-6}
        front={[arm('r', [212, 204], [190, 156], 'grip', 6)]}
        over={<g transform="translate(192 118) rotate(10)"><path d="M-22-14h40q6 0 6 6v26q0 6-6 6h-40q-6 0-6-6V-8q0-6 6-6Z" fill="#9a5a26" stroke="#6b3a12" strokeWidth="3" /><path d="M-26-2h48" stroke="#6b3a12" strokeWidth="3" className="inner" /><circle cx="14" cy="8" r="4" fill="#ffc933" className="inner" /><g className="st-float"><Stroke d="M-10-22q-8-8 0-14M8-24q8-8 2-14" color="#a9bccf" width={4} /></g></g>} />
    ),
    words: [at('Paise nahi', ['Lilita One', 'green'], 40, 245)],
  },
  buntycool: {
    drawing: <><Star at={[30, 52]} size={1.4} /><Star at={[212, 64]} size={1.6} /><Person who="bunty" cloth={VIOLET} mouth="smirk" tilt={-6} extra={<Glasses />} front={[arm('l', [60, 224], [148, 208], 'palm', 78), arm('r', [180, 226], [96, 204], 'palm', -78)]} /></>,
    words: [at('Apna time', ['Bangers', 'gold'], 45, 245)],
  },
  buntyparty: {
    drawing: <><Confetti /><Person who="bunty" cloth={RED} eyes="happy" brows="up" mouth="grin" move="st-jump" place="translate(12 24) scale(.9)" back={[arm('l', [28, 170], [30, 104], 'fist', -10), arm('r', [212, 170], [210, 104], 'fist', 10)]} extra={<PartyHat at={[122, 30]} tilt={6} />} /></>,
    words: [at('Party!', ['Chewy', 'pink'], 56, 245)],
  },
  buntysleep: {
    drawing: <><Zs at={[186, 60]} /><Person who="bunty" cloth={TEAL} eyes="half" brows="sad" mouth="yawn" tilt={-7} move="st-breathe" front={[arm('l', [32, 196], [66, 154], 'palm', 26)]} /></>,
    words: [at('Neend…', ['Chewy', 'purple'], 52, 245)],
  },
  buntyrespect: {
    drawing: <Person who="bunty" cloth={ORANGE} eyes="open" brows="angry" mouth="smirk" front={[arm('r', [222, 172], [176, 92], 'palm', -52, { className: 'st-pop' })]} />,
    words: [at('Salute!', ['Lilita One', 'red'], 50, 245, { x: 112 })],
  },

  /* Bruno */
  dogyes: {
    drawing: <Bruno ears="up" eyes="happy" brows="up" mouth="grin" move="st-jump" place="translate(14 18) scale(.88)" left={{ to: [40, 120], via: [54, 160] }} right={{ to: [200, 120], via: [186, 160] }} />,
    words: [at('Yes!', ['Bangers', 'green'], 63, 245)],
  },
  dogthanks: {
    drawing: (
      <Bruno eyes="happy" mouth="smile" tilt={-5} move="st-bob" left={{ to: [108, 184] }} right={{ to: [134, 186] }}
        held={<g transform="translate(152 150)"><Stroke d="M-26 42Q-10 20 0 0" color="#2f9e4f" width={6} /><g>{[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cy="-13" r="10.500" fill="#ff5c93" transform={`rotate(${turn} 0 0)`} />)}<circle r="8" fill="#ffd23f" /></g></g>} />
    ),
    words: [at('Thank you', ['Chewy', 'purple'], 43, 245)],
  },
  dogsorry: {
    drawing: (
      <Bruno eyes="teary" brows="sad" mouth="sad" tilt={7} move="st-breathe" left={{ to: [62, 180], via: [60, 172] }} right={{ to: [178, 180], via: [180, 172] }}
        held={<><rect x="48" y="178" width="144" height="54" rx="10" fill="#fff8e6" stroke="#e2a24c" strokeWidth="5" transform="rotate(-3 120 200)" /></>} />
    ),
    words: [at('I’m sorry', ['Chewy', 'blue'], 37, 217, { tilt: -3, bend: 0 })],
  },
  dogmiss: {
    drawing: <Bruno eyes="teary" brows="sad" mouth="smile" tilt={-6} move="st-breathe" left={{ to: [94, 184] }} right={{ to: [146, 184] }} held={<Heart at={[120, 190]} size={3.3} className="st-pop" />} />,
    words: [at('Miss you', ['Pacifico', 'pink'], 40, 245)],
  },
  dogsleepy: {
    drawing: (
      <><Zs at={[190, 62]} />
        <path d="M60 180q74-34 128 4 28 22 12 44H54Q22 206 60 180Z" fill={FUR.brown} stroke={FUR.dark} strokeWidth="3" />
        <path d="M30 206q-8 26 14 28h160q22-4 12-28Z" fill="#4c7dff" stroke="#2f56c9" strokeWidth="3" strokeLinejoin="round" />
        <g className="st-breathe"><g transform="translate(-2 58) scale(.92)" style={{ '--lid': '#e8cfae' } as React.CSSProperties}><DogHead eyes="shut" mouth="o" /></g></g></>
    ),
    words: [at('So sleepy', ['Chewy', 'purple'], 43, 245)],
  },
  doghungry: {
    drawing: (
      <Bruno ears="up" eyes="open" look={[0, 4]} brows="up" mouth="tongue" move="st-bob" place="translate(14 18) scale(.88)" left={{ to: [70, 182], via: [66, 178] }} right={{ to: [170, 182], via: [174, 178] }}
        held={<g><path d="M74 180q8-20 24-10 10-18 26-2 14-14 24 0 14-8 20 12Z" fill="#9a5526" stroke="#6b3a12" strokeWidth="3" strokeLinejoin="round" /><path d="M66 180h108l-10 34q-2 8-10 8H86q-8 0-10-8Z" fill="#ff5a4d" stroke="#c22a24" strokeWidth="3" strokeLinejoin="round" /></g>} />
    ),
    words: [at('Khana?', ['Lilita One', 'orange'], 52, 245)],
  },
  doghi: {
    drawing: <Bruno eyes="open" brows="up" mouth="grin" tilt={6} right={{ to: [212, 134], via: [196, 176], className: 'st-wave' }} left={{ to: [92, 206] }} />,
    words: [at('Hello!', ['Chewy', 'orange'], 52, 245, { x: 110 })],
  },
  dogmorning: {
    drawing: <><circle cx="184" cy="60" r="34" fill="#ffc21a" /><Burst at={[184, 60]} near={44} far={56} count={12} color="#ff9a1f" /><Bruno eyes="happy" brows="up" mouth="smile" tilt={-4} place="translate(2 14) scale(.92)" left={{ to: [104, 188] }} right={{ to: [150, 192] }} held={<Cup at={[128, 180]} />} /></>,
    words: [at('Morning!', ['Lilita One', 'blue'], 46, 245)],
  },
  doglove: {
    drawing: <><Heart at={[30, 40]} size={1.4} tilt={-14} className="st-float" /><Heart at={[212, 30]} size={1.7} tilt={14} className="st-float" /><Bruno eyes="hearts" brows="up" mouth="grin" move="st-bob" left={{ to: [98, 196] }} right={{ to: [142, 196] }} /></>,
    words: [at('Love you', ['Pacifico', 'red'], 41, 245)],
  },
  dogangry: {
    drawing: <><g className="st-steam"><Stroke d="M44 40q-18-4-16-18 4-14 20-8M196 40q18-4 16-18-4-14-20-8" color="#b8c6d6" width={9} /></g><Bruno eyes="open" brows="angry" mouth="teeth" move="st-shake" left={{ to: [58, 206], via: [48, 184] }} right={{ to: [182, 206], via: [192, 184] }} /></>,
    words: [at('Grrrr!', ['Bangers', 'red'], 56, 245)],
  },
  dogcry: {
    drawing: <><ellipse cx="120" cy="226" rx="104" ry="13" fill="#8fd6ff" /><Bruno eyes="shut" brows="sad" mouth="wail" move="st-breathe" extra={<Tears y={92} />} /></>,
    words: [at('Waaaah', ['Chewy', 'blue'], 50, 245)],
  },
  dogparty: {
    drawing: <><Confetti /><Bruno ears="up" eyes="happy" brows="up" mouth="grin" move="st-jump" place="translate(16 28) scale(.86)" left={{ to: [38, 128], via: [52, 164] }} right={{ to: [202, 128], via: [188, 164] }} extra={<PartyHat at={[120, 26]} />} /></>,
    words: [at('Woohoo!', ['Bangers', 'pink'], 52, 245)],
  },
  dogbye: {
    drawing: (
      <Bruno eyes="happy" brows="up" mouth="grin" tilt={-6} left={{ to: [30, 134], via: [44, 176], className: 'st-wave' }} right={{ to: [186, 178], via: [186, 160] }}
        over={<g><path d="M172 192v-8q0-6 6-6h18q6 0 6 6v8" fill="none" stroke="#7a3d0c" strokeWidth="6" /><rect x="152" y="190" width="70" height="44" rx="9" fill="#ff8a2b" stroke="#c25405" strokeWidth="3" /><path d="M168 191v42M206 191v42" stroke="#c25405" strokeWidth="5" className="inner" /></g>} />
    ),
    words: [at('Bye!', ['Chewy', 'teal'], 54, 245, { x: 92 })],
  },
  dogwhat: {
    drawing: <><g className="st-bob"><Stroke d="M196 26q2-16 17-15 16 2 14 17-2 10-12 14-5 3-5 11M210 68v.1" color="#8b4dff" width={10} /></g><Bruno ears="down" eyes="open" look={[4, -4]} brows="doubt" mouth="o" tilt={-16} /></>,
    words: [at('Kya hua?', ['Lilita One', 'purple'], 44, 245)],
  },
  dogjob: {
    drawing: <><Star at={[30, 50]} size={1.5} /><Star at={[214, 44]} size={1.7} /><Bruno eyes="wink" brows="up" mouth="grin" tilt={5} left={{ to: [104, 182] }} right={{ to: [140, 186] }} held={<g transform="translate(120 176)"><path d="M-14 6L-24 44l13-6 8 12 6-40ZM14 6l10 38-13-6-8 12-6-40Z" fill="#1ea7ff" /><circle r="25" fill="#ffc21a" stroke="#d98a00" strokeWidth="4" /><path d="M0-14l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#fff" className="inner" /></g>} /></>,
    words: [at('Shabash!', ['Lilita One', 'orange'], 45, 245)],
  },
  dogcool: {
    drawing: <Bruno mouth="smirk" tilt={-7} extra={<Glasses y={80} gap={23} />} left={{ to: [58, 198], via: [48, 180] }} right={{ to: [182, 198], via: [192, 180] }} />,
    words: [at('No tension', ['Bangers', 'blue'], 45, 245)],
  },
} satisfies Partial<Record<StickerId, Scene>>;
