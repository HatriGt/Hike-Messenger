import React, { memo } from 'react';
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
}

/** Small moving pieces. Spread out by their number, so a scene always looks the same when it opens. */
const Particles: React.FC<ParticlesProps> = ({ count, motion, time, band = [0, 100], size, children, viewBox = '-10 -10 20 20' }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const spread = (step: number) => ((i * step + 17) % 100) / 100;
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
};

/** The picture behind a chat. `still` shows it without movement, for previews. */
const ThemeScene: React.FC<{ theme: ThemeName; still?: boolean }> = ({ theme, still }) => (
  <div aria-hidden className={`scene ${still ? 'scene-still' : ''}`}>
    {SCENES[theme] ?? SCENES.sky}
  </div>
);

export default memo(ThemeScene);
