import React from 'react';
import { BROWS, DARK, Eye, Inner, type Mood, Mouth, type Point, Stroke, wide } from './parts';

/** Bruno the dog. */

export const FUR = { cream: '#fff3df', edge: '#dcae82', brown: '#b9652f', dark: '#8a4420' };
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
export const DogHead: React.FC<Pick<DogProps, 'ears' | 'extra'> & Mood> = ({ ears = 'down', extra, eyes = 'open', brows = 'calm', mouth = 'smile', look = [0, 0] }) => (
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
export const Bruno: React.FC<DogProps> = ({ tilt = 0, behind, left = { to: [98, 214] }, right = { to: [142, 214] }, held, over, move, place, ...head }) => (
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
