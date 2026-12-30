import React, { memo, useEffect, useRef } from 'react';
import { leanScene, stirScene, touchScene } from '../sceneLife';
import type { ThemeName } from '../themes';

type Motion = 'fall' | 'rise' | 'drift' | 'twinkle' | 'rain';

interface ParticlesProps {
  count: number;
  motion: Motion;
  /** Seconds for one trip, before each piece varies it a little. */
  time: number;
  /** The part of the scene they appear in, from 0 at the top to 100. Only for pieces that stay at one height. */
  band?: [number, number];
  size: [number, number];
  children: React.ReactNode;
  viewBox?: string;
  /** Moves the whole set along, so two sets in one scene don't sit on top of each other. */
  from?: number;
}

/** Small moving pieces. Spread out by their number, so a scene always looks the same when it opens. */
const Particles: React.FC<ParticlesProps> = ({ count, motion, time, band = [0, 100], size, children, viewBox = '-10 -10 20 20', from = 0 }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const spread = (step: number) => (((i + from) * step + 17) % 100) / 100;
      const duration = time * (0.75 + spread(29) * 0.5);
      const side = size[0] + spread(47) * (size[1] - size[0]);
      return (
        <svg
          key={i}
          viewBox={viewBox}
          className={`particle particle-${motion}`}
          style={
            {
              width: side,
              height: side,
              left: motion === 'drift' ? 0 : `${spread(61) * 96}%`,
              top: motion === 'drift' || motion === 'twinkle' ? `${band[0] + spread(37) * (band[1] - band[0])}%` : 0,
              '--sway': `${(spread(53) - 0.5) * 90}px`,
              animationDuration: `${duration}s`,
              animationDelay: `${-duration * spread(71)}s`,
            } as React.CSSProperties
          }
        >
          {children}
        </svg>
      );
    })}
  </>
);

/** A drawing along the bottom, 400 wide and 240 tall. Colours come from the theme as --a1 to --a4. */
const Ground: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" className="scene-ground">
    {children}
  </svg>
);
const Corner: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 120 120" className="scene-corner">
    {children}
  </svg>
);

const CLOUD = 'M-9 4a4 4 0 0 1 1-7.500A6 6 0 0 1 3-5a4.500 4.500 0 0 1 5 3.500A3 3 0 0 1 8 4Z';
const LEAF = 'M-7 6C-8-3-1-8 7-7 8 1 3 8-7 6ZM-7 6 2-2';
const HEART = 'M0 7C-10 0-8-8-3-8-0-8 0-5 0-5S0-8 3-8C8-8 10 0 0 7Z';
const pine = (x: number, y: number, s: number) =>
  `M${x} ${y - 60 * s}l${15 * s} ${24 * s}h${-7 * s}l${12 * s} ${19 * s}h${-8 * s}l${13 * s} ${20 * s}h${-50 * s}l${13 * s} ${-20 * s}h${-8 * s}l${12 * s} ${-19 * s}h${-7 * s}Z`;

const KITE = 'M0-10 8-1 0 10-8-1Z';
const KITES = ['#ff9aa2', '#ffcf86', '#86d6c6', '#c3a6f2'];
const HOLI = ['var(--a1)', 'var(--a2)', 'var(--a3)', 'var(--a4)'];

const camel = (x: number, y: number, s: number) => (
  <g key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="var(--a4)" stroke="var(--a4)" strokeLinecap="round">
    <path d="M-10-14V0M-6-14V0M7-14V0M11-14V0M-14-19q-4 4-3 10" strokeWidth="2.2" fill="none" />
    <path d="M-14-13c-1-7 3-11 8-11 3-9 13-9 16 0 5 1 8 4 8 11ZM14-18c6 0 6-8 7-16l5-3 6 2-1 4-6 0c0 8-2 18-9 20Z" stroke="none" />
  </g>
);
const flower = (x: number, y: number, s = 1) => (
  <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 72, 144, 216, 288].map((turn) => (
      <circle key={turn} cy="-4.2" r="3.7" fill="var(--a3)" transform={`rotate(${turn})`} />
    ))}
    <circle r="2" fill="#ffd772" />
  </g>
);
const glass = (x: number) => (
  <g key={x}>
    <path d={`M${x - 1} 140h28l-5 48h-18Z`} fill="#fff" opacity=".4" />
    <path d={`M${x} 150h26l-4 38h-18Z`} fill="var(--a4)" />
    <path d={`M${x} 150h26l-.7 6h-24.6Z`} fill="#fff" opacity=".6" />
    <path d={`M${x + 13} 134c-6-7 6-11 0-19`} fill="none" stroke="var(--a1)" strokeWidth="3" strokeLinecap="round" className="scene-shimmer" />
  </g>
);

const SCENES: Record<ThemeName, React.ReactNode> = {
  sky: (
    <>
      <Particles count={4} motion="drift" time={80} band={[4, 60]} size={[70, 150]}>
        <path d={CLOUD} fill="var(--a1)" />
      </Particles>
      <Ground>
        <path d="M0 190c30-26 62-22 80-6 14-34 74-36 92 0 20-20 52-16 62 6 18-28 60-24 74 0 18-18 60-18 92 4v46H0Z" fill="var(--a2)" />
        <path d="M0 214c26-20 54-14 70 0 22-24 62-20 80 2 24-22 58-18 76 0 26-20 60-16 78 2 24-18 60-14 96-4v26H0Z" fill="var(--a1)" />
      </Ground>
    </>
  ),
  love: (
    <>
      <Particles count={11} motion="rise" time={17} size={[14, 34]}>
        <path d={HEART} fill="var(--a3)" />
      </Particles>
      <Ground>
        <path d="M-20 240c0-70 60-96 110-60 40-44 120-34 140 14 50-40 130-30 190 46Z" fill="var(--a1)" />
        <path d="M-20 240c40-52 110-50 150-14 50-40 130-34 160 4 40-26 90-20 130 10Z" fill="var(--a2)" />
        <path d="M316 176c-34-24-28-52-10-52 10 0 10 11 10 11s0-11 10-11c18 0 24 28-10 52Z" fill="var(--a3)" />
      </Ground>
    </>
  ),
  sunset: (
    <>
      <Particles count={3} motion="drift" time={60} band={[8, 34]} size={[22, 34]}>
        <path d="M-9 1q4-6 9 0 5-6 9 0" fill="none" stroke="var(--a4)" strokeWidth="1.600" strokeLinecap="round" />
      </Particles>
      <Ground>
        <circle cx="236" cy="168" r="66" fill="var(--a1)" />
        <path d="M0 168h400v72H0Z" fill="var(--a2)" />
        <g stroke="var(--a1)" strokeWidth="4" strokeLinecap="round" className="scene-shimmer">
          <path d="M184 180h104M204 193h64M190 206h84M216 219h40" />
        </g>
        <path d="M0 240v-34c50-14 104-8 150 34Z" fill="var(--a3)" />
        <path d="M52 214c8-34 8-62 0-96l6-2c12 32 14 66 6 98Z" fill="var(--a4)" />
        <path d="M55 118c-24-20-44-16-54-2 18-6 34-4 54 2Zm0 0c-14-28-36-34-52-26 20 4 36 12 52 26Zm0 0c4-28 24-38 42-32-18 6-32 16-42 32Zm0 0c26-18 46-10 54 6-18-8-34-10-54-6Zm0 0c22-4 34 12 34 30-8-16-18-24-34-30Z" fill="var(--a4)" />
      </Ground>
    </>
  ),
  midnight: (
    <>
      <Particles count={22} motion="twinkle" time={4.5} band={[2, 70]} size={[4, 11]}>
        <path d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" fill="#fff" />
      </Particles>
      <Corner>
        <circle cx="66" cy="50" r="27" fill="#fdf3c8" />
        <circle cx="56" cy="43" r="5" fill="#ecdfa6" />
        <circle cx="73" cy="59" r="7" fill="#ecdfa6" />
        <circle cx="76" cy="39" r="3.500" fill="#ecdfa6" />
      </Corner>
      <span className="shooting-star" />
      <Ground>
        <path d="M0 176 58 126l44 40 62-66 58 62 46-38 62 50 70-44v134H0Z" fill="var(--a1)" />
        <path d="M0 214c60-34 116-30 180-8 70 20 150-20 220-10v44H0Z" fill="var(--a2)" />
        <path d="M84 204v-18l14-11 14 11v18Z" fill="var(--a3)" />
        <path d="M94 189h8v8h-8Z" fill="#ffd772" className="scene-shimmer" />
      </Ground>
    </>
  ),
  monsoon: (
    <>
      <Particles count={26} motion="rain" time={1.5} size={[22, 34]}>
        <path d="M2-9-2 9" stroke="var(--a4)" strokeWidth="1.300" strokeLinecap="round" />
      </Particles>
      <Particles count={3} motion="drift" time={95} band={[-7, 6]} size={[170, 260]}>
        <path d={CLOUD} fill="var(--a1)" />
      </Particles>
      <Ground>
        <path d="M0 240V160h34v-34h40v24h22V96h38v44h26v-26h34v36h24V82l20-16 20 16v64h30v-30h36v24h22v-20h54v120Z" fill="var(--a2)" />
        <path d="M44 138h8v10h-8M106 108h8v10h-8M118 126h8v10h-8M170 126h8v10h-8M232 92h12v12h-12M294 128h8v10h-8M362 134h8v10h-8" fill="#ffd772" opacity=".7" />
        <path d="M0 222c70-12 130-6 200 0s140 4 200-4v22H0Z" fill="var(--a3)" />
        <path d="M296 222v-46M262 180c4-26 20-38 34-38s30 12 34 38c-8-8-16-8-22 0-6-8-18-8-24 0-6-8-14-8-22 0Z" fill="#e2495b" stroke="#a82b3e" strokeWidth="3" strokeLinejoin="round" />
      </Ground>
    </>
  ),
  festive: (
    <>
      <Particles count={14} motion="rise" time={11} size={[4, 9]}>
        <circle r="7" fill="#ffc857" />
      </Particles>
      {/* Repeats at its own size, so a wide window gets more lights and not bigger ones. */}
      <svg className="scene-top">
        <pattern id="garland" x="-10" width="280" height="90" patternUnits="userSpaceOnUse">
          <path d="M0 6q70 62 140 0 70 62 140 0" fill="none" stroke="var(--a1)" strokeWidth="2" />
          {[[24, 24], [48, 35], [74, 37], [100, 32], [124, 18], [164, 24], [188, 35], [214, 37], [240, 32], [264, 18]].map(([x, y], i) => (
            <g key={x} className="scene-bulb" style={{ animationDelay: `${(i % 4) * -0.7}s` }}>
              <circle cx={x} cy={y + 5} r="11" fill={['#ffb703', '#ff5d8f', '#4cc9f0', '#80ed99'][i % 4]} opacity=".25" />
              <circle cx={x} cy={y + 5} r="4.500" fill={['#ffd166', '#ff8fb1', '#8be0fa', '#aef5bd'][i % 4]} />
            </g>
          ))}
        </pattern>
        <rect width="100%" height="90" fill="url(#garland)" />
      </svg>
      <Ground>
        <path d="M0 240v-20q200-40 400 0v20Z" fill="var(--a2)" />
        {[[64, 210, 1], [140, 202, 0.8], [262, 202, 0.8], [338, 210, 1]].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <circle cy="-24" r="30" fill="#ffb703" opacity=".18" className="scene-bulb" />
            <path d="M0-42c11 14 10 26 0 26s-11-12 0-26Z" fill="#ffc94d" className="scene-flame" />
            <path d="M0-31c5 7 5 14 0 14s-5-7 0-14Z" fill="#fff3c4" />
            <path d="M-30-15q30 9 60 0-4 25-30 25t-30-25Z" fill="#d4622a" />
            <path d="M-23-5q23 8 46 0" fill="none" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" strokeDasharray=".1 7" />
          </g>
        ))}
      </Ground>
    </>
  ),
  ocean: (
    <>
      <Particles count={10} motion="rise" time={15} size={[8, 24]}>
        <circle r="8.500" fill="none" stroke="var(--a4)" strokeWidth="1.500" />
        <path d="M-4-4q2-2 4-2" fill="none" stroke="var(--a4)" strokeWidth="1.500" strokeLinecap="round" />
      </Particles>
      <Particles count={4} motion="drift" time={42} band={[26, 74]} size={[26, 46]}>
        <path d="M9 0C5-6-3-6-6-1l-4-4v10l4-4C-3 6 5 6 9 0Z" fill="var(--a3)" />
        <circle cx="5" cy="-1" r="1" fill="#fff" />
      </Particles>
      <Ground>
        <path d="M0 240v-40c60-22 120-14 190 0s140 8 210-10v50Z" fill="var(--a1)" />
        <g fill="none" stroke="var(--a2)" strokeWidth="9" strokeLinecap="round">
          <path d="M40 232c-14-26 12-40 0-70M62 234c-8-22 14-30 6-54M346 234c-14-28 14-42 2-78M368 236c-6-18 12-28 6-48" />
        </g>
        <path d="M284 234c-22-6-26-28-14-36 2 12 6 14 10 16-6-16 0-28 8-32 0 14 4 20 8 24 2-14 10-20 18-18-4 8-4 14-4 20 8-6 14-4 16 0-8 14-20 26-42 26Z" fill="#ff8a7a" opacity=".75" />
      </Ground>
    </>
  ),
  arcade: (
    <>
      <Particles count={14} motion="twinkle" time={3} band={[2, 62]} size={[5, 9]}>
        <rect x="-6" y="-6" width="12" height="12" fill="var(--a3)" />
      </Particles>
      <Ground>
        <defs>
          <linearGradient id="arcade-sun" x2="0" y2="1">
            <stop stopColor="#ffd319" />
            <stop offset=".5" stopColor="#ff5d8f" />
            <stop offset="1" stopColor="#c81fff" />
          </linearGradient>
          <clipPath id="arcade-bars">
            <path d="M100 40h200v50H100M100 94h200v12H100M100 112h200v10H100M100 130h200v8H100M100 147h200v6H100" />
          </clipPath>
        </defs>
        <circle cx="200" cy="124" r="62" fill="url(#arcade-sun)" clipPath="url(#arcade-bars)" />
        <path d="M0 156h400v84H0Z" fill="var(--a1)" />
        <path d="M0 156h400M0 164h400M0 176h400M0 193h400M0 216h400M200 156v84M168 156l-46 84M232 156l46 84M136 156 44 240M264 156l92 84M104 156-34 240M296 156l138 84M60 156l-150 84M340 156l150 84M20 156-100 210M380 156l120 54" fill="none" stroke="var(--a2)" strokeWidth="1.600" />
      </Ground>
    </>
  ),
  forest: (
    <>
      <Particles count={12} motion="twinkle" time={5} band={[30, 92]} size={[6, 13]}>
        <circle r="9" fill="var(--a4)" opacity=".35" />
        <circle r="4" fill="var(--a4)" />
      </Particles>
      <Ground>
        <path d={[pine(30, 190, 1.4), pine(86, 186, 1.1), pine(140, 190, 1.5), pine(200, 186, 1.15), pine(256, 190, 1.45), pine(318, 186, 1.2), pine(376, 190, 1.5), 'M0 180h400v60H0Z'].join('')} fill="var(--a1)" />
        <path d={[pine(4, 218, 1.5), pine(66, 220, 1.2), pine(228, 222, 1.1), pine(292, 220, 1.35), pine(350, 218, 1.1), 'M0 210h400v30H0Z'].join('')} fill="var(--a2)" />
        <path d={[pine(26, 244, 1.5), pine(388, 244, 1.7), 'M0 236q200-14 400 0v6H0Z'].join('')} fill="var(--a3)" />
      </Ground>
    </>
  ),
  snow: (
    <>
      <Particles count={24} motion="fall" time={14} size={[5, 13]}>
        <circle r="8" fill="var(--a4)" />
      </Particles>
      <Ground>
        <path d="M0 200 70 130l50 46 66-76 62 70 48-40 104 80v30H0Z" fill="var(--a1)" />
        <path d="m186 100 22 25-12 6-10-8-12 8-10-7ZM70 130l18 17-11 5-8-6-12 6-7-5Z" fill="var(--a4)" />
        <path d={[pine(38, 220, 1.1), pine(330, 218, 1.2), pine(368, 222, 0.9)].join('')} fill="var(--a2)" />
        <path d="M0 216c60-20 130-16 200-4s140 6 200-6v34H0Z" fill="var(--a3)" />
        <g transform="translate(108 208)">
          <circle r="19" fill="#fff" />
          <circle cy="-27" r="13" fill="#fff" />
          <path d="M-12-20q12 7 24 0l1 5q-13 7-26 0ZM6-16l7 13" fill="#e2495b" stroke="#e2495b" strokeWidth="3" strokeLinejoin="round" />
          <path d="M-4-29v.1M4-29v.1M0-3v.1M0 5v.1" stroke="#33475f" strokeWidth="3.200" strokeLinecap="round" />
          <path d="m0-26 9 2-9 1Z" fill="#ff9a3d" />
          <path d="M-9-37h18v-11H-9ZM-13-37h26" fill="#33475f" stroke="#33475f" strokeWidth="3" strokeLinecap="round" />
        </g>
      </Ground>
    </>
  ),
  mint: (
    <>
      <Particles count={9} motion="fall" time={20} size={[16, 30]}>
        <path d={LEAF} fill="var(--a3)" stroke="var(--a2)" strokeWidth="1" strokeLinecap="round" />
      </Particles>
      <Ground>
        <path d="M-10 240c4-60 44-92 92-100-6 48-36 86-92 100ZM410 240c-4-66-50-100-104-108 8 54 42 94 104 108Z" fill="var(--a2)" />
        <path d="M-10 240c40-50 90-64 142-52-24 38-78 60-142 52ZM410 240c-40-54-96-66-150-52 24 40 82 62 150 52Z" fill="var(--a1)" />
        <path d="M-6 238q46-22 88-98M-6 238q60-14 138-50M406 238q-50-26-100-106M406 238q-62-16-146-50" fill="none" stroke="var(--a3)" strokeWidth="2.500" />
      </Ground>
    </>
  ),
  grape: (
    <>
      <Particles count={18} motion="rise" time={9} size={[6, 22]}>
        <circle r="8" fill="var(--a4)" opacity=".45" />
        <circle cx="-3" cy="-3" r="2" fill="#fff" />
      </Particles>
      <Ground>
        <path d="M-60 176q40-22 80 0t80 0 80 0 80 0 80 0 80 0 80 0v64H-60Z" fill="var(--a1)" />
        <path d="M-60 200q40-20 80 0t80 0 80 0 80 0 80 0 80 0 80 0v40H-60Z" fill="var(--a2)" />
      </Ground>
    </>
  ),
  chai: (
    <>
      <Particles count={8} motion="rise" time={17} size={[18, 34]}>
        <path d="M-3 9c-6-6 8-8 2-15M4 6c-4-4 4-6 1-10" fill="none" stroke="var(--a1)" strokeWidth="2.200" strokeLinecap="round" />
      </Particles>
      <Ground>
        <path d="M-20 240c0-70 60-96 110-60 40-44 120-34 140 14 50-40 130-30 190 46Z" fill="var(--a1)" opacity=".7" />
        <path d="M0 188h400v52H0Z" fill="var(--a2)" />
        <path d="M0 188h400v7H0Z" fill="var(--a3)" opacity=".6" />
        <path d="M126 136c-4-36 52-36 48 0" fill="none" stroke="var(--a3)" strokeWidth="6" strokeLinecap="round" />
        <path d="M108 188c-10-30 4-54 30-54h24c26 0 40 24 30 54ZM186 168c16-6 22-20 24-36l9 3c-3 22-13 38-31 46Z" fill="var(--a3)" />
        <circle cx="150" cy="128" r="5" fill="var(--a3)" />
        <path d="M121 178c-6-14-2-28 10-36" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="4" strokeLinecap="round" />
        <path d="M224 122c-7-8 7-12 0-22" fill="none" stroke="var(--a1)" strokeWidth="3" strokeLinecap="round" className="scene-shimmer" />
        {[236, 274].map(glass)}
      </Ground>
    </>
  ),
  kites: (
    <>
      {KITES.map((colour, i) => (
        <Particles key={colour} from={i * 3} count={2} motion="drift" time={44 + i * 13} band={[5 + i * 8, 22 + i * 9]} size={[30, 48]}>
          <path d={KITE} fill={colour} />
          <path d="M0-10v20M-8-1H8" stroke="#fff" strokeOpacity=".55" strokeWidth=".8" />
          <path d="M0 10q-4 4 0 8t0 8" fill="none" stroke={colour} strokeWidth="1.2" strokeLinecap="round" />
        </Particles>
      ))}
      <Ground>
        <path d="M0 240v-74h40v-14h36v22h30v-30h44v18h26v-10h40v26h34v-20h46v14h30v-24h40v20h34v72Z" fill="var(--a1)" />
        <path d="M0 240v-44h96v-12h8v12h70v-20h90v20h60v-14h76v58Z" fill="var(--a2)" />
        <path d="M174 176h90v6h-90ZM0 196h96v5H0ZM264 196h60v5h-60ZM324 182h76v5h-76Z" fill="var(--a3)" />
        <path d="M30 196v-18h22v18M34 178v-8h14v8" fill="var(--a3)" />
        <path d="M223 140Q262 122 282 78" fill="none" stroke="var(--a4)" strokeWidth=".9" opacity=".7" />
        <path d="M286 22l21 27-21 33-21-33Z" fill="#ff9aa2" />
        <path d="M286 22l21 27h-42Z" fill="#ffb3b8" />
        <path d="M286 22v60M265 49h42" stroke="#fff" strokeOpacity=".6" strokeWidth="1.4" />
        <path d="M286 82q-9 8 0 16t0 16" fill="none" stroke="#ffcf86" strokeWidth="2.4" strokeLinecap="round" />
        <g stroke="var(--a4)" strokeWidth="3.4" strokeLinecap="round" fill="var(--a4)">
          <path d="M204 176v-12M211 176v-12M212 153l11-13M203 154l-7 8" fill="none" />
          <path d="M201 165h13l-1-15h-11Z" stroke="none" />
          <circle cx="207.500" cy="143" r="5.500" stroke="none" />
        </g>
      </Ground>
    </>
  ),
  campfire: (
    <>
      <Particles count={16} motion="twinkle" time={5} band={[2, 52]} size={[3, 8]}>
        <circle r="7" fill="#fff" />
      </Particles>
      <Particles count={9} motion="rise" time={9} size={[3, 7]}>
        <circle r="7" fill="#ffb347" />
      </Particles>
      <Corner>
        <mask id="campfire-moon">
          <rect width="120" height="120" fill="#fff" />
          <circle cx="78" cy="42" r="21" />
        </mask>
        <circle cx="66" cy="50" r="24" fill="#fdf3c8" mask="url(#campfire-moon)" />
      </Corner>
      <Ground>
        <path d={[pine(20, 196, 1.3), pine(70, 192, 1), pine(330, 192, 1.1), pine(384, 196, 1.4), pine(280, 190, 0.8), 'M0 184h400v56H0Z'].join('')} fill="var(--a1)" />
        <path d="M0 240v-44q200-16 400 0v44Z" fill="var(--a2)" />
        <path d="M100 198l42-56 42 56Z" fill="var(--a4)" />
        <path d="M100 198l42-56v56Z" fill="var(--a3)" />
        <path d="M142 142l-13 56h26Z" fill="var(--a2)" />
        <path d="M142 142l-3-6M142 142l3-6" stroke="var(--a3)" strokeWidth="2" strokeLinecap="round" />
        <radialGradient id="campfire-glow">
          <stop offset="0" stopColor="#ffb347" stopOpacity=".34" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
        <circle cx="232" cy="182" r="64" fill="url(#campfire-glow)" className="scene-bulb" />
        <path d="M213 200l38-9M213 191l38 9" stroke="var(--a3)" strokeWidth="6.500" strokeLinecap="round" />
        <path d="M232 152c13 15 15 32 0 41-15-9-13-26 0-41Z" fill="#ff9d4d" className="scene-flame" />
        <path d="M232 171c6 8 6 18 0 22-6-4-6-14 0-22Z" fill="#ffe08a" />
        <path d="M268 196h44" stroke="var(--a3)" strokeWidth="8" strokeLinecap="round" />
        <g fill="var(--a4)">
          <circle cx="280" cy="170" r="6" />
          <path d="M272 192c0-11 3-15 8-15s8 4 8 15Z" />
          <circle cx="300" cy="172" r="5.500" />
          <path d="M293 192c0-10 3-14 7-14s7 4 7 14Z" />
        </g>
      </Ground>
    </>
  ),
  holi: (
    <>
      {HOLI.map((colour, i) => (
        <Particles key={colour} from={i * 5} count={4} motion="rise" time={12 + i * 3} size={[7, 20]}>
          <circle r="8" fill={colour} />
        </Particles>
      ))}
      <Ground>
        {HOLI.map((colour, i) => (
          <path key={colour} transform={`translate(${i % 2 ? 40 : 0} ${150 + i * 23})`} d="M-100 0q40-24 80 0t80 0 80 0 80 0 80 0 80 0 80 0v100h-560Z" fill={colour} opacity={0.75 + i * 0.08} />
        ))}
      </Ground>
    </>
  ),
  train: (
    <>
      <Particles count={3} motion="drift" time={85} band={[6, 34]} size={[80, 140]}>
        <path d={CLOUD} fill="var(--a4)" />
      </Particles>
      <Ground>
        <path d="M0 240v-88c40-30 90-30 130 0 40-40 110-40 150 4 40-26 80-22 120 6v78Z" fill="var(--a1)" />
        <path
          fillRule="evenodd"
          d={`M0 170h400v70H0Z${[14, 86, 158, 230, 302, 374].map((x) => `M${x} 240v-34a29 24 0 0 1 58 0v34Z`).join('')}`}
          fill="var(--a3)"
        />
        <path d="M0 168h400v5H0Z" fill="var(--a3)" />
        <g fill="#fff" opacity=".85" className="scene-shimmer">
          <circle cx="256" cy="130" r="6" />
          <circle cx="243" cy="120" r="8" />
          <circle cx="226" cy="111" r="10" />
        </g>
        {[98, 160].map((x) => (
          <g key={x}>
            <rect x={x} y="146" width="56" height="20" rx="3" fill="#4aa39a" />
            <path d={`M${x - 1} 147q29-7 58 0`} fill="none" stroke="#2f857c" strokeWidth="3" strokeLinecap="round" />
            <path d={`M${x + 5} 151h10v7h-10ZM${x + 19} 151h10v7h-10ZM${x + 33} 151h10v7h-10Z`} fill="#f4fbf2" />
            <rect x={x} y="160" width="56" height="2" fill="#ffe2a0" />
            <circle cx={x + 12} cy="167" r="4" fill="#2f5d58" />
            <circle cx={x + 44} cy="167" r="4" fill="#2f5d58" />
            <path d={`M${x + 56} 163h6`} stroke="#2f5d58" strokeWidth="2" />
          </g>
        ))}
        <path d="M222 166v-24h24v8h26c3 0 5 2 5 5v11Z" fill="#4aa39a" />
        <path d="M220 142h28" stroke="#2f857c" strokeWidth="3.500" strokeLinecap="round" />
        <path d="M227 147h12v8h-12Z" fill="#f4fbf2" />
        <path d="M254 150v-10h8v10M277 166l8 0-8-9Z" fill="#2f857c" />
        <rect x="222" y="160" width="55" height="2" fill="#ffe2a0" />
        <circle cx="232" cy="167" r="5" fill="#2f5d58" />
        <circle cx="250" cy="167" r="4" fill="#2f5d58" />
        <circle cx="266" cy="167" r="4" fill="#2f5d58" />
        <path d="M0 240v-26c70-20 130-14 200-2s130 4 200-12v40Z" fill="var(--a2)" />
        <path d="M0 226c70-18 130-12 200-1s130 4 200-11M0 236c70-14 130-10 200-3s130 3 200-8" fill="none" stroke="var(--a1)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
      </Ground>
    </>
  ),
  space: (
    <>
      <Particles count={26} motion="twinkle" time={4} band={[2, 76]} size={[3, 8]}>
        <circle r="7" fill="#fff" />
      </Particles>
      <Corner>
        <g transform="rotate(-18 64 52)">
          <ellipse cx="64" cy="52" rx="42" ry="9" fill="none" stroke="var(--a4)" strokeWidth="3.500" />
          <circle cx="64" cy="52" r="24" fill="var(--a3)" />
          <path d="M42 44q22 8 44 0M41 56q23 9 46 0" fill="none" stroke="var(--a2)" strokeWidth="4" strokeLinecap="round" />
          <path d="M22 52a42 9 0 0 0 84 0" fill="none" stroke="var(--a4)" strokeWidth="3.500" />
        </g>
      </Corner>
      <Ground>
        <circle cx="140" cy="150" r="42" fill="var(--a3)" opacity=".22" />
        <circle cx="140" cy="150" r="32" fill="var(--a3)" />
        <path d="M124 132c9-5 18 0 16 9s-14 9-18 2 0-9 2-11ZM148 156c7-3 14 2 12 9s-12 5-12-9ZM118 158c5-1 8 3 6 8s-9 1-6-8Z" fill="var(--a4)" />
        <path d="M116 138a32 32 0 0 1 22-20" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
        <path d="M0 240v-44q200-46 400 0v44Z" fill="var(--a1)" />
        <g fill="var(--a2)">
          <ellipse cx="118" cy="196" rx="22" ry="5" />
          <ellipse cx="290" cy="200" rx="26" ry="6" />
          <ellipse cx="196" cy="210" rx="12" ry="3" />
        </g>
        <path d="M238 182v-40" stroke="var(--a4)" strokeWidth="2.400" strokeLinecap="round" />
        <path d="M238 142h24l-6 7.500 6 7.500h-24Z" fill="#ff9db5" />
        <path d="M252 186l8-3 3 6M232 190l-7-2-3 5" fill="none" stroke="var(--a2)" strokeWidth="2.500" strokeLinecap="round" />
      </Ground>
    </>
  ),
  desert: (
    <>
      <Particles count={3} motion="drift" time={70} band={[8, 30]} size={[22, 34]}>
        <path d="M-9 1q4-6 9 0 5-6 9 0" fill="none" stroke="var(--a4)" strokeWidth="1.600" strokeLinecap="round" />
      </Particles>
      <Ground>
        <circle cx="290" cy="128" r="74" fill="var(--a1)" opacity=".35" />
        <circle cx="290" cy="128" r="52" fill="var(--a1)" />
        <path d="M0 240v-70q100-30 200-12t200-18v100Z" fill="var(--a2)" />
        {camel(128, 151, 0.62)}
        {camel(166, 155, 0.78)}
        {camel(212, 160, 0.95)}
        <path d="M0 240v-36c60-28 130-24 190 2 70-30 140-28 210-2v36Z" fill="var(--a3)" />
        <path d="M0 204c60-28 130-24 190 2-40-8-70 6-100 34H0Z" fill="var(--a4)" opacity=".16" />
        <path d="M190 206c70-30 140-28 210-2v36h-60c-30-26-90-40-150-34Z" fill="var(--a4)" opacity=".1" />
      </Ground>
    </>
  ),
  blossom: (
    <>
      <Particles count={14} motion="fall" time={16} size={[9, 17]}>
        <path d="M0-8C6-4 6 4 0 8-6 4-6-4 0-8Z" fill="var(--a3)" />
      </Particles>
      <Corner>
        <path d="M124 6C92 12 70 30 36 36M86 25c-8 12-18 18-32 22M104 13c-6-9-14-12-24-12" fill="none" stroke="#7a5645" strokeWidth="4" strokeLinecap="round" />
        {[[40, 36, 1.2], [58, 46, 1], [70, 28, 1.3], [84, 10, 1], [96, 22, 1.2], [78, 40, 0.9], [106, 8, 0.9], [52, 28, 0.8]].map(([x, y, s]) => flower(x, y, s))}
      </Corner>
      <Ground>
        <path d="M64 240c62-48 104-120 136-140 32 20 74 92 136 140Z" fill="var(--a1)" />
        <path d="M200 100c-11 8-21 21-30 35l11-7 9 9 10-10 10 10 9-9 11 7c-9-14-19-27-30-35Z" fill="var(--a4)" />
        <g fill="var(--a2)">
          <circle cx="8" cy="200" r="32" />
          <circle cx="54" cy="208" r="25" />
          <circle cx="98" cy="214" r="20" />
          <circle cx="306" cy="214" r="20" />
          <circle cx="348" cy="206" r="26" />
          <circle cx="394" cy="198" r="32" />
          <path d="M0 240v-28q200-14 400 0v28Z" />
        </g>
        <g fill="var(--a3)" opacity=".7">
          <circle cx="30" cy="214" r="16" />
          <circle cx="372" cy="216" r="18" />
          <circle cx="74" cy="196" r="9" />
          <circle cx="328" cy="194" r="9" />
        </g>
        <g stroke="#d8433f" strokeLinecap="round" fill="#d8433f">
          <path d="M226 208v-36M250 208v-36" strokeWidth="4.500" />
          <path d="M224 181h28" strokeWidth="3.500" />
          <path d="M216 170q22-6 44 0l-1 5q-21-5-42 0Z" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </Ground>
    </>
  ),
  aurora: (
    <>
      <svg className="scene-lights" viewBox="0 0 400 300" preserveAspectRatio="none">
        <defs>
          <linearGradient id="aurora-green" x2="0" y2="1">
            <stop stopColor="#5dffb1" stopOpacity="0" />
            <stop offset=".4" stopColor="#5dffb1" stopOpacity=".9" />
            <stop offset="1" stopColor="#3fd0ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="aurora-violet" x2="0" y2="1">
            <stop stopColor="#b98bff" stopOpacity="0" />
            <stop offset=".45" stopColor="#b98bff" stopOpacity=".75" />
            <stop offset="1" stopColor="#5dffb1" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M-20 70c80-70 140 10 220-30s150-20 220-50v130c-80 30-150 0-220 40S60 150-20 210Z" fill="url(#aurora-green)" />
      </svg>
      <svg className="scene-lights" viewBox="0 0 400 300" preserveAspectRatio="none" style={{ animationDelay: '-6s', animationDuration: '15s' }}>
        <path d="M-20 150c70-30 130-70 210-50s140-50 230-40v110c-90-10-150 50-230 40S50 230-20 270Z" fill="url(#aurora-violet)" />
      </svg>
      <Particles count={20} motion="twinkle" time={5} band={[2, 60]} size={[3, 8]}>
        <circle r="7" fill="#fff" />
      </Particles>
      <Ground>
        <path d="M0 240v-62c60-30 120-26 180-6s150 10 220-18v86Z" fill="var(--a1)" />
        <path d={[pine(40, 196, 1.2), pine(84, 198, 0.9), pine(296, 190, 1), pine(336, 192, 1.3), pine(380, 190, 1)].join('')} fill="var(--a2)" />
        <path d="M0 240v-40c80-16 150-10 220-2s120 2 180-10v52Z" fill="var(--a3)" />
        <path d="M168 194v-20l20-14 20 14v20Z" fill="#234652" />
        <path d="M163 176l25-18 25 18-4 4-21-15-21 15Z" fill="#e8f4ff" />
        <path d="M183 178h10v10h-10Z" fill="#ffd772" className="scene-shimmer" />
        <path d="M200 160v-10h6v14Z" fill="#234652" />
      </Ground>
    </>
  ),
};

interface ThemeSceneProps {
  theme: ThemeName;
  /** Shows it without movement, for previews. */
  still?: boolean;
  /** In a chat, the scene answers taps and leans with the phone. */
  alive?: boolean;
  /** The newest message, so the scene can answer it. */
  last?: { id: string; mine: boolean } | null;
}

/** The picture behind a chat. */
const ThemeScene: React.FC<ThemeSceneProps> = ({ theme, still, alive, last }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useRef(last?.id);
  const since = useRef(Date.now());

  useEffect(() => {
    const root = ref.current;
    const within = root?.parentElement;
    if (!alive || !root || !within) return;
    const tapped = (e: MouseEvent) => {
      // Only the open background: messages, buttons and the message box keep their own taps.
      if ((e.target as Element).closest('.my-bubble, .their-bubble, button, a, img, input, textarea, form, footer, dialog, video, audio')) return;
      const box = root.getBoundingClientRect();
      touchScene(root, theme, e.clientX - box.left, e.clientY - box.top);
    };
    within.addEventListener('click', tapped);
    const stop = leanScene(root, within);
    return () => {
      within.removeEventListener('click', tapped);
      stop();
    };
  }, [alive, theme]);

  useEffect(() => {
    if (!alive || !last || last.id === seen.current) return;
    seen.current = last.id;
    // Messages that only finish loading as a chat opens are not new ones.
    if (ref.current && Date.now() - since.current > 1500) stirScene(ref.current, theme, last.mine);
  }, [alive, last, theme]);

  return (
    <div ref={ref} aria-hidden className={`scene ${still ? 'scene-still' : ''} ${alive ? 'scene-alive' : ''}`}>
      {SCENES[theme] ?? SCENES.sky}
    </div>
  );
};

export default memo(ThemeScene, (a, b) => a.theme === b.theme && a.still === b.still && a.alive === b.alive && a.last?.id === b.last?.id);
