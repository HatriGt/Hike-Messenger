import React from 'react';
import type { Look } from '../StickerWords';

/** What every character is made with. Drawn on 240 x 240. */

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
export type Point = [x: number, y: number];
export const DARK = '#2a1520';

/** Strokes need to grow with their own width in the white edge. See .sticker-edge. */
export const wide = (width: number) => ({ '--edge': `${width + 13}px` }) as React.CSSProperties;
export const Stroke: React.FC<{ d: string; color: string; width: number; className?: string }> = ({ d, color, width, className }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={wide(width)} className={className} />
);
/** What is inside the outline adds nothing to the white edge. */
export const Inner: React.FC<{ children: React.ReactNode }> = ({ children }) => <g className="inner">{children}</g>;

/* ---------- Faces ---------- */

export type EyeKind = 'open' | 'happy' | 'shut' | 'half' | 'wide' | 'wink' | 'teary' | 'squeeze' | 'hearts' | 'roll';
export type BrowKind = 'calm' | 'up' | 'angry' | 'sad' | 'doubt';
export type MouthKind = 'smile' | 'grin' | 'o' | 'smirk' | 'sad' | 'wail' | 'kiss' | 'flat' | 'tongue' | 'teeth' | 'yawn';

export const HEART = 'M0 9C-14-1-11-13-4.500-13-1-13 0-10 0-8 0-10 1-13 4.500-13 11-13 14-1 0 9Z';
export const Heart: React.FC<{ at: Point; size?: number; color?: string; className?: string; tilt?: number }> = ({ at: [x, y], size = 1, color = '#ff3d6e', className, tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}>
    <g className={className}>
      <path d={HEART} fill={color} />
      <path d="M-7-5q0-4 3-4.500" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".7" className="inner" />
    </g>
  </g>
);

/** Bruno's eyes. People have bigger ones, in person.tsx. */
export const Eye: React.FC<{ x: number; y: number; kind: EyeKind; side: 1 | -1; look: Point; lashes?: boolean }> = ({ x, y, kind, side, look: [dx, dy], lashes }) => {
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

export const BROWS: Record<BrowKind, [left: string, right: string]> = {
  calm: ['M-11 1Q-2-6 10-1', 'M11 1Q2-6-10-1'],
  up: ['M-11-3Q-1-12 10-6', 'M11-3Q1-12-10-6'],
  angry: ['M-12-7L10 4', 'M12-7L-10 4'],
  sad: ['M-11 3Q0-2 9-9', 'M11 3Q0-2-9-9'],
  doubt: ['M-11 4Q0 0 10 4', 'M11-6Q0-15-10-7'],
};

export const Mouth: React.FC<{ kind: MouthKind; lip: string }> = ({ kind, lip }) => {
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

export interface Mood {
  eyes?: EyeKind;
  brows?: BrowKind;
  mouth?: MouthKind;
  look?: Point;
}
export const at = (text: string, look: Look, size: number, y = 245, more: Partial<Words> = {}): Words => ({ text, look, size, y, ...more });

export const PINK: [string, string] = ['#f0378a', '#b51a63'];
export const TEAL: [string, string] = ['#0fb5a6', '#077a72'];
export const VIOLET: [string, string] = ['#8450e8', '#5a2cb8'];
export const ORANGE: [string, string] = ['#ff8a2b', '#cc5a05'];
export const BLUE: [string, string] = ['#1ea7ff', '#0a75c2'];
export const RED: [string, string] = ['#f04444', '#b01f2c'];
export const GREEN: [string, string] = ['#35b765', '#1a8042'];
