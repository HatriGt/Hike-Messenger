import React, { useMemo } from 'react';

interface Scene {
  /** The sky, from the top down to the mountains. */
  sky: [string, string, string];
  /** The mountains, from the farthest to the hill in front. */
  land: [string, string, string, string];
  trees: string;
  snow: string;
  /** The sun or the moon: where it stands, how large, and its colour. */
  light: { x: number; y: number; r: number; color: string; moon?: boolean };
  clouds: string;
  stars: number;
  northernLights?: boolean;
}

const SCENES: Record<'dawn' | 'day' | 'dusk' | 'night', Scene> = {
  dawn: { sky: ['#3a4bb4', '#c56aa8', '#ffb57e'], land: ['#b571ad', '#8c52a0', '#5e3b88', '#3b2769'], trees: '#2a1b52', snow: '#ffe6d6', light: { x: 322, y: 492, r: 44, color: '#ffe9a8' }, clouds: 'rgb(255 222 214 / 0.75)', stars: 10 },
  day: { sky: ['#00a3f2', '#0bb9ff', '#58d2ff'], land: ['#7ad0ff', '#339fee', '#147fd6', '#0a5fb0'], trees: '#084a8c', snow: '#ffffff', light: { x: 306, y: 210, r: 30, color: '#fff6c4' }, clouds: 'rgb(255 255 255 / 0.85)', stars: 0 },
  dusk: { sky: ['#1c195c', '#8d3b88', '#ff7d5c'], land: ['#7c4192', '#592d7a', '#38205d', '#211444'], trees: '#160d33', snow: '#ffcbb4', light: { x: 86, y: 528, r: 46, color: '#ffd581' }, clouds: 'rgb(255 170 150 / 0.55)', stars: 22 },
  night: { sky: ['#040a26', '#0a1c4c', '#15407c'], land: ['#1d4680', '#143463', '#0d2548', '#081a35'], trees: '#051226', snow: '#cfe4ff', light: { x: 304, y: 196, r: 24, color: '#f4f7ff', moon: true }, clouds: 'rgb(160 190 255 / 0.16)', stars: 70, northernLights: true },
};

/** The mountains at this hour of the day. */
function sceneNow(hour = new Date().getHours()): keyof typeof SCENES {
  return hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night';
}

/** The same sky every time: stars that are scattered, but never jump. */
function scatter(count: number) {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => ({ x: next() * 400, y: next() * 430, r: 0.5 + next() * 1.1, wait: next() * 5 }));
}

const Pine: React.FC<{ x: number; y: number; size?: number }> = ({ x, y, size = 1 }) => <path transform={`translate(${x} ${y}) scale(${size})`} d="M0-34 8-20H4l8 11H7l8 11H2v6h-4V2h-13l8-11h-5l8-11h-4z" />;

const Cloud: React.FC<{ x: number; y: number; size: number; slow?: boolean }> = ({ x, y, size, slow }) => (
  <g className={slow ? 'wall-drift-slow' : 'wall-drift'}>
    <path transform={`translate(${x} ${y}) scale(${size})`} d="M14 30a14 14 0 0 1 2-27.8A20 20 0 0 1 54 6a12 12 0 0 1 18 9 8 8 0 0 1-2 15z" />
  </g>
);

/**
 * What a voice call looks out on: the mountains Hike is named for, drawn for the hour it is.
 * Morning, day, evening and night each have their own light.
 */
const CallWall: React.FC = () => {
  const name = useMemo(() => sceneNow(), []);
  const scene = SCENES[name];
  const stars = useMemo(() => scatter(scene.stars), [scene.stars]);
  const { light } = scene;
  return (
    <svg aria-hidden viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 h-full w-full" data-wall={name}>
      <defs>
        <linearGradient id="wall-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={scene.sky[0]} />
          <stop offset="0.45" stopColor={scene.sky[1]} />
          <stop offset="0.72" stopColor={scene.sky[2]} />
        </linearGradient>
        <radialGradient id="wall-glow">
          <stop offset="0" stopColor={light.color} stopOpacity="0.55" />
          <stop offset="1" stopColor={light.color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wall-lights" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5dffc0" stopOpacity="0" />
          <stop offset="0.5" stopColor="#5dffc0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#4aa8ff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wall-foot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopOpacity="0" />
          <stop offset="1" stopOpacity="0.38" />
        </linearGradient>
        {/* A young moon: the round one, with a bite out of it. */}
        <mask id="wall-moon">
          <rect width="400" height="800" fill="#fff" />
          <circle cx={light.x + light.r * 0.42} cy={light.y - light.r * 0.3} r={light.r * 0.86} fill="#000" />
        </mask>
        <filter id="wall-soft" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <rect width="400" height="800" fill="url(#wall-sky)" />

      {scene.northernLights && (
        <g filter="url(#wall-soft)" fill="url(#wall-lights)">
          <path className="wall-lights" d="M-30 250C60 150 150 300 240 190S400 120 440 210v130C380 260 300 300 230 330S70 290-30 380z" />
          <path className="wall-lights" style={{ animationDelay: '-5s' }} d="M-30 150C80 90 170 190 260 110S400 70 440 120v90C370 170 300 190 240 220S60 190-30 250z" />
        </g>
      )}

      {stars.map((star, at) => (
        <circle key={at} className="wall-star" cx={star.x} cy={star.y} r={star.r} fill="#fff" style={{ animationDelay: `-${star.wait}s` }} />
      ))}
      {name === 'night' && <path className="wall-shooting" d="M0 0l-46 20" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />}

      <circle className="wall-glow" cx={light.x} cy={light.y} r={light.r * 3.4} fill="url(#wall-glow)" />
      <circle cx={light.x} cy={light.y} r={light.r} fill={light.color} mask={light.moon ? 'url(#wall-moon)' : undefined} />

      <g fill={scene.clouds}>
        <Cloud x={10} y={226} size={1.15} />
        <Cloud x={292} y={330} size={0.8} slow />
        <Cloud x={196} y={128} size={0.6} />
      </g>

      {name === 'day' && (
        <g className="wall-drift-slow" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
          <path d="M62 338q5-6 9 0q5-6 9 0M88 324q4-5 7 0q4-5 7 0M44 320q3-4 6 0q3-4 6 0" />
        </g>
      )}

      <g transform="translate(0 316)">
        {/* The far peaks, with snow on the three highest. */}
        <path fill={scene.land[0]} d="M0 300 40 250l35 25 45-85 30 35 35-55 45 70 40-35 40-55 40 65 50-35v320H0z" />
        <g fill={scene.snow}>
          <path d="m310 150 16 26-9-4-7 10-8-11-8 5z" />
          <path d="m185 170 14 22-8-4-6 9-7-10-7 5z" />
          <path d="m120 190 14 16-8-2-6 8-6-7-5 6z" />
        </g>
        <path fill={scene.land[1]} d="M0 360l50-50 40 30 50-70 50 60 50-40 45 45 45-55 40 40 30-20v200H0z" />
        {/* Light still catches one side of each. */}
        <path fill="#fff" opacity="0.1" d="m140 270 50 60-34-14zM330 280l40 40-28-12zM50 310l40 30-28-8z" />
        <path fill={scene.land[2]} d="M0 410c60-40 110-30 160-5s100 25 150-10 70-15 90-5v110H0z" />
        <g fill={scene.trees} opacity="0.85">
          <Pine x={36} y={398} size={0.7} />
          <Pine x={58} y={392} size={0.9} />
          <Pine x={300} y={400} size={0.8} />
          <Pine x={322} y={394} size={0.6} />
        </g>
        <path fill={scene.land[3]} d="M0 455c80-30 150-15 220 5s120 10 180-20v60H0z" />
        {/* The way up. */}
        <path d="M168 500c10-20 70-18 58-36s40-22 78-32" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.4" strokeDasharray="1 7" strokeLinecap="round" />
        <g fill={scene.trees}>
          <Pine x={22} y={462} size={1.25} />
          <Pine x={52} y={456} size={0.95} />
          <Pine x={348} y={462} size={1.15} />
          <Pine x={376} y={452} size={1.4} />
          <Pine x={118} y={452} size={0.75} />
        </g>
      </g>
      {/* A little dusk at the foot, so the white buttons stand out. */}
      <rect y="620" width="400" height="180" fill="url(#wall-foot)" />
    </svg>
  );
};

export default CallWall;
