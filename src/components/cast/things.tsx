import React, { useId } from 'react';
import { Heart, Inner, type Point, Stroke } from './parts';

/** Things to hold, and places to be. */

export const Tears: React.FC<{ y?: number }> = ({ y = 118 }) => (
  <g className="st-tear">
    {[-1, 1].map((side) => (
      <path key={side} d={`M${120 + side * 20} ${y}q${side * 10} 14 ${side * 9} 34q-${side > 0 ? 6 : -6} 9-${side > 0 ? 12 : -12} 0Q${120 + side * 14} ${y + 16} ${120 + side * 20} ${y}Z`} fill="#5cc8ff" stroke="#2a9fe0" strokeWidth="2" strokeLinejoin="round" />
    ))}
  </g>
);
/** Short lines that burst out from a point. */
export const Burst: React.FC<{ at: Point; from?: number; to?: number; near?: number; far?: number; count?: number; color?: string; width?: number }> = ({ at: [x, y], from = 0, to = 360, near = 30, far = 46, count = 5, color = '#ffb300', width = 7 }) => (
  <g className="st-pop">
    {Array.from({ length: count }, (_, i) => {
      const turn = ((from + ((to - from) * i) / (count - (to - from === 360 ? 0 : 1)) - 90) * Math.PI) / 180;
      const p = (r: number) => `${(x + Math.cos(turn) * r).toFixed(1)} ${(y + Math.sin(turn) * r).toFixed(1)}`;
      return <Stroke key={i} d={`M${p(near)}L${p(far)}`} color={color} width={width} />;
    })}
  </g>
);
export const Star: React.FC<{ at: Point; size?: number; color?: string }> = ({ at: [x, y], size = 1, color = '#ffc21a' }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}><path className="st-pop" d="M0-14Q2-2 14 0 2 2 0 14-2 2-14 0-2-2 0-14Z" fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" /></g>
);
export const Cup: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="st-steam"><Stroke d="M-9-26q-7-8 0-16M6-26q-7-8 0-16" color="#a9bccf" width={5} /></g>
    <path d="M-20-18H18L13 18Q12 23 7 23H-9Q-14 23-15 18Z" fill="#ff7a3d" stroke="#c94a12" strokeWidth="3" strokeLinejoin="round" />
    <Inner><ellipse cy="-17" cx="-1" rx="18" ry="5.500" fill="#8a4a1f" stroke="#c94a12" strokeWidth="3" /><path d="M-13-4L-10 14" stroke="#ffb48c" strokeWidth="5" strokeLinecap="round" /></Inner>
  </g>
);
export const Zs: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`} className="st-float"><Stroke d="M0 0h15L0 17h15M20-26h20L20-4h20" color="#5b3fd6" width={6} /></g>
);
export const PartyHat: React.FC<{ at: Point; tilt?: number }> = ({ at: [x, y], tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <path d="M-24 8L0-46 24 8Q0 16-24 8Z" fill="#8b4dff" stroke="#8b4dff" strokeWidth="4" strokeLinejoin="round" />
    <Inner><path d="M-17-8L12-19M-9-25L6-32M-22 6L21-3" stroke="#ffd23f" strokeWidth="6" /></Inner>
    <circle cy="-48" r="9" fill="#ff3d6e" />
  </g>
);
export const Confetti = () => (
  <g className="st-float">
    {([[22, 60, '#ff3d6e'], [44, 26, '#ffc21a'], [206, 34, '#1ea7ff'], [224, 74, '#2fbf71'], [14, 104, '#8b4dff'], [186, 12, '#ff8a00']] as const).map(([x, y, color], i) => (
      <rect key={i} x={x - 6} y={y - 5} width="12" height="10" rx="2.500" fill={color} transform={`rotate(${i * 37} ${x} ${y})`} />
    ))}
  </g>
);
export const Glasses: React.FC<{ y?: number; gap?: number }> = ({ y = 101, gap = 25 }) => (
  <g transform={`translate(120 ${y})`}>
    <path d={`M${-gap - 21}-13H${gap + 21}l-4 20q-3 9-12 9h-8q-9 0-12-10L3-2H-3L${-gap + 15} 6q-3 10-12 10h-8q-9 0-12-9Z`} fill="#1b1524" stroke="#1b1524" strokeWidth="4" strokeLinejoin="round" />
    <path d={`M${-gap - 9}-5l-6 12M${-gap + 1}-5l-6 12M${gap - 1}-5l-6 12M${gap + 9}-5l-6 12`} stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" className="inner" />
  </g>
);

type Place = 'sunset' | 'night' | 'rain' | 'field' | 'hills' | 'backwater' | 'stage' | 'theatre' | 'gold' | 'hearts' | 'party' | 'bang';
const SKIES: Record<Place, [string, string]> = {
  sunset: ['#ff7a59', '#ffd27a'], night: ['#1c1a5e', '#6a4fd0'], rain: ['#5b7fb8', '#a9cdec'], field: ['#7fd4ff', '#e6f8ff'], hills: ['#8fdcff', '#fff3cf'], backwater: ['#ffb36b', '#ffe9b8'],
  stage: ['#3a1068', '#b32c9a'], theatre: ['#5c0a1c', '#a3142f'], gold: ['#ffcf3f', '#ff9a1f'], hearts: ['#ff9cc0', '#ffd9e6'], party: ['#5b2bd6', '#ff4fa0'], bang: ['#ff5a2b', '#ffcf3f'],
};
const rays = (count: number, reach = 130) =>
  Array.from({ length: count }, (_, i) => {
    const p = (turn: number) => `${(120 + Math.cos(turn) * reach).toFixed(1)} ${(118 + Math.sin(turn) * reach).toFixed(1)}`;
    const step = (Math.PI * 2) / count;
    return `M120 118L${p(i * step)}L${p((i + 0.5) * step)}Z`;
  }).join('');
const Palm: React.FC<{ x: number; y: number; flip?: boolean }> = ({ x, y, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <path d="M0 0q8-34 2-66" fill="none" stroke="#7a4b2a" strokeWidth="7" strokeLinecap="round" />
    <path d="M2-66q-26-16-36 8 20-8 36-8ZM2-66q-16-28-38-16 24 2 38 16ZM2-66q4-28 26-24-16 8-26 24ZM2-66q26-12 34 10-18-10-34-10ZM2-66q18 6 16 26-8-16-16-26Z" fill="#1f8f5f" />
  </g>
);
/** The round window behind a scene. Whoever is in front may stick out of it. */
export const Backdrop: React.FC<{ place: Place }> = ({ place }) => {
  const id = useId().replace(/:/g, '');
  const [top, bottom] = SKIES[place];
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={top} /><stop offset=".85" stopColor={bottom} /></linearGradient>
        <clipPath id={`${id}-round`}><circle cx="120" cy="118" r="110" /></clipPath>
      </defs>
      <circle cx="120" cy="118" r="110" fill={`url(#${id}-sky)`} />
      <g className="inner" clipPath={`url(#${id}-round)`}>
        {place === 'sunset' && <><circle cx="120" cy="92" r="52" fill="#fff0b0" opacity=".75" /><circle cx="120" cy="92" r="38" fill="#fff8d6" /><path d="M0 176q50-40 100-14 40-34 140 4v80H0Z" fill="#c2436b" opacity=".75" /><path d="M0 200q70-28 130-8t120-8v60H0Z" fill="#7c2a62" /></>}
        {place === 'night' && <><path d="M190 30a26 26 0 1 0 16 42 30 30 0 0 1-16-42Z" fill="#fff1b8" /><path d="M40 60h.1M66 32h.1M104 22h.1M146 36h.1M26 104h.1M214 112h.1M52 88h.1M160 66h.1" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><path d="M0 206q60-28 120-10t120-10v60H0Z" fill="#14123f" /></>}
        {place === 'rain' && <><path d="M20 40q10-20 32-10 12-20 34-6 24-4 22 16H26q-10 6-6 0ZM136 34q12-18 30-6 16-14 32 4 20 0 18 16h-76q-10-4-4-14Z" fill="#fff" opacity=".7" /><g className="st-float"><path d="M36 74l-6 16M66 62l-6 16M96 84l-6 16M190 66l-6 16M216 84l-6 16M28 130l-6 16M206 132l-6 16M52 166l-6 16M190 174l-6 16M160 56l-6 16" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" opacity=".85" /></g><path d="M0 208h240v40H0Z" fill="#4a6b9c" /></>}
        {place === 'field' && <><circle cx="186" cy="50" r="22" fill="#fff3b0" /><path d="M0 130q60-22 120-6t120-8v130H0Z" fill="#ffd22e" /><path d="M0 160q60-16 120-2t120-6v100H0Z" fill="#f2b705" /><path d="M20 146v10M48 138v12M80 146v10M160 140v12M196 136v12M222 146v10M30 176v12M208 172v12M64 170v12M178 170v12" stroke="#4e9a2a" strokeWidth="4" strokeLinecap="round" /><path d="M20 142h.1M48 134h.1M80 142h.1M160 136h.1M196 132h.1M222 142h.1M30 172h.1M208 168h.1M64 166h.1M178 166h.1" stroke="#fff27a" strokeWidth="12" strokeLinecap="round" /></>}
        {place === 'hills' && <><path d="M0 130L60 66l44 50 40-62 96 90v120H0Z" fill="#6fb7c9" /><path d="M144 54l-14 22 14-4 8 6 10-8Z" fill="#fff" /><path d="M0 160q60-40 120-10t120-20v130H0Z" fill="#4cb56b" /><path d="M0 190q70-24 130-6t110-8v80H0Z" fill="#2f9450" /></>}
        {place === 'backwater' && <><circle cx="120" cy="80" r="30" fill="#fff6d2" /><Palm x={28} y={170} /><Palm x={212} y={166} flip /><path d="M0 164h240v90H0Z" fill="#2ba7b8" /><path d="M20 180h40M176 178h40M34 196h30M186 196h26" stroke="#d6fbff" strokeWidth="4" strokeLinecap="round" opacity=".8" /></>}
        {place === 'stage' && <><path d="M60-10L10 230h100ZM180-10l50 240H130Z" fill="#fff" opacity=".16" /><path d="M0 200h240v50H0Z" fill="#2a0a4c" /><path d="M30 60h.1M210 70h.1M120 20h.1M50 130h.1M196 140h.1" stroke="#ffe27a" strokeWidth="7" strokeLinecap="round" /></>}
        {place === 'theatre' && <><path d="M20 0q-10 120 0 240M48 0q-8 120 0 240M192 0q8 120 0 240M220 0q10 120 0 240" stroke="#7d0e25" strokeWidth="12" fill="none" /><path d="M0 0h240v30q-20 26-40 0-20 26-40 0-20 26-40 0-20 26-40 0-20 26-40 0-20 26-40 0Z" fill="#d62545" /><path d="M0 32q20 26 40 0 20 26 40 0 20 26 40 0 20 26 40 0 20 26 40 0 20 26 40 0" fill="none" stroke="#ffc933" strokeWidth="4" /></>}
        {(place === 'gold' || place === 'bang') && <path d={rays(14)} fill={place === 'gold' ? '#ffe27a' : '#ff8a1f'} opacity=".8" />}
        {place === 'hearts' && <>{([[34, 70, 1], [70, 32, 0.8], [168, 28, 0.9], [208, 76, 1.2], [26, 140, 0.8], [214, 146, 0.9]] as const).map(([x, y, size]) => <Heart key={x} at={[x, y]} size={size} color="#ff6b9a" />)}</>}
        {place === 'party' && <><path d="M120-10v26" stroke="#fff" strokeWidth="3" /><path d="M30 40h.1M64 84h.1M206 44h.1M186 92h.1M24 118h.1M220 124h.1" stroke="#ffe27a" strokeWidth="11" strokeLinecap="round" opacity=".9" /><path d="M46 62h.1M190 26h.1M210 164h.1M34 166h.1M90 24h.1" stroke="#7af0ff" strokeWidth="9" strokeLinecap="round" opacity=".9" /></>}
      </g>
    </g>
  );
};

export const Umbrella: React.FC<{ at: Point; color?: string; dark?: string }> = ({ at: [x, y], color = '#ff4d7d', dark = '#c41f55' }) => (
  <g transform={`translate(${x} ${y})`}>
    <Stroke d="M0 0V150" color="#6b4a3a" width={6} />
    <path d="M-98 32C-92-24-44-44 0-44s92 20 98 76q-16-14-33 0-16-14-32 0-17-14-33 0-16-14-33 0-16-14-32 0-17-14-33 0Z" fill={color} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
    <Inner><path d="M0-44q-34 24-33 76M0-44q34 24 33 76" fill="none" stroke={dark} strokeWidth="3" /><path d="M-78 4q14-26 40-34" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".45" /></Inner>
    <Stroke d="M0-44v-9" color={dark} width={6} />
  </g>
);
export const RingBox: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-20-6q0-24 20-24t20 24Z" fill="#c4163c" stroke="#7d0e25" strokeWidth="3" strokeLinejoin="round" />
    <path d="M-22-6h44v16q0 6-6 6h-32q-6 0-6-6Z" fill="#e8274f" stroke="#7d0e25" strokeWidth="3" strokeLinejoin="round" />
    <Inner><circle cy="-7" r="8" fill="none" stroke="#ffc933" strokeWidth="3.500" /><path d="M-7-19l7 7 7-7-3-5h-8Z" fill="#c9f3ff" stroke="#5cb8e0" strokeWidth="1.800" strokeLinejoin="round" /></Inner>
    <Star at={[14, -32]} size={0.7} />
  </g>
);
/** Seen from the front. Whoever rides it stands behind. */
export const Scooter: React.FC<{ color?: string; dark?: string }> = ({ color = '#1fb8c9', dark = '#0b7a88' }) => (
  <g>
    <Stroke d="M52 170q-8-20 0-30M188 170q8-20 0-30" color="#54606e" width={5} />
    <circle cx="51" cy="134" r="10" fill="#dcefff" stroke="#54606e" strokeWidth="4" /><circle cx="189" cy="134" r="10" fill="#dcefff" stroke="#54606e" strokeWidth="4" />
    <Stroke d="M48 172q72-14 144 0" color="#54606e" width={9} /><Stroke d="M46 172h18M176 172h18" color="#2b2f38" width={13} />
    <path d="M90 166q30-14 60 0l10 26q4 30-12 50H92q-16-20-12-50Z" fill={color} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
    <Inner><circle cx="120" cy="180" r="15" fill="#fff8d0" stroke="#dfe7ee" strokeWidth="4" /><path d="M112 176q4-6 10-6" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" /></Inner>
  </g>
);
export const Popcorn: React.FC<{ at: Point; size?: number }> = ({ at: [x, y], size = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g fill="#fff6d0" stroke="#e8c65a" strokeWidth="2.500">{([[-18, -26], [-4, -32], [12, -30], [22, -22], [-10, -20], [6, -20]] as const).map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="10" />)}</g>
    <path d="M-28-18h56l-8 52h-40Z" fill="#fff" stroke="#b31530" strokeWidth="3" strokeLinejoin="round" />
    <Inner><path d="M-18-17l5 50M-1-17v50M17-17l-5 50" stroke="#ee2f4d" strokeWidth="9" /></Inner>
  </g>
);
export const Clapper: React.FC<{ at: Point; tilt?: number }> = ({ at: [x, y], tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <rect x="-40" y="-12" width="80" height="50" rx="5" fill="#23262f" stroke="#0c0d12" strokeWidth="3" />
    <g transform="rotate(-16 -38 -16)"><rect x="-40" y="-30" width="80" height="16" rx="3" fill="#fff" stroke="#0c0d12" strokeWidth="3" /><path d="M-28-29l-8 14M-8-29l-8 14M12-29L4-15M32-29l-8 14" stroke="#0c0d12" strokeWidth="8" className="inner" /></g>
    <Inner><path d="M-32 4h64M-32 18h64M-2 18v18" stroke="#fff" strokeWidth="2.500" opacity=".8" /></Inner>
  </g>
);
export const Trophy: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-18-30q-18 0-14 14 4 12 18 10M18-30q18 0 14 14-4 12-18 10" fill="none" stroke="#e39a00" strokeWidth="6" />
    <path d="M-20-36h40q2 40-14 46v10h10v10h-32V20h10V10q-16-6-14-46Z" fill="#ffc933" stroke="#c98500" strokeWidth="3" strokeLinejoin="round" />
    <Inner><path d="M-11-28q0 18 6 26" stroke="#fff3b8" strokeWidth="5" strokeLinecap="round" fill="none" /></Inner>
  </g>
);
export const Mic: React.FC<{ at: Point; tilt?: number }> = ({ at: [x, y], tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <path d="M-7 0h14l-3 44h-8Z" fill="#2b2f38" stroke="#0c0d12" strokeWidth="2.500" strokeLinejoin="round" /><circle cy="-10" r="15" fill="#c3ccd8" stroke="#69758a" strokeWidth="3" />
    <Inner><path d="M-12-14L8 2M-8-20L13-4M12-14L-8 2M8-20L-13-4" stroke="#8794a8" strokeWidth="2" /></Inner>
  </g>
);
export const Rose: React.FC<{ at: Point; tilt?: number; size?: number }> = ({ at: [x, y], tilt = 0, size = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}>
    <Stroke d="M0 8V58" color="#2f9e4f" width={5} /><path d="M1 34q18-16 22 0-12 10-22 0Z" fill="#3cba62" />
    <path d="M-17-6q-2-18 17-18T17-6Q16 14 0 14T-17-6Z" fill="#ee1f45" stroke="#a30c2b" strokeWidth="2.500" /><path d="M-9-8q9-10 18 0-2 10-10 9-6-1-4-6M-15 0Q0 12 15 0" fill="none" stroke="#a30c2b" strokeWidth="2.500" strokeLinecap="round" className="inner" />
  </g>
);
/** South Indian filter coffee, in its steel tumbler and davara. */
export const FilterCoffee: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="st-steam"><Stroke d="M-8-32q-7-8 0-16M8-32q-7-8 0-16" color="#a9bccf" width={5} /></g>
    <path d="M-17-24h34l-4 38h-26Z" fill="#d9e2ea" stroke="#7d8c9c" strokeWidth="3" strokeLinejoin="round" /><path d="M-27 6h54l-6 18h-42Z" fill="#c5d0da" stroke="#7d8c9c" strokeWidth="3" strokeLinejoin="round" />
    <Inner><ellipse cy="-24" rx="16" ry="5" fill="#a8683a" stroke="#7d8c9c" strokeWidth="2.500" /><path d="M-9-25q8-4 16 0" stroke="#f5dcc0" strokeWidth="4" strokeLinecap="round" fill="none" /><path d="M-9-14l2 16M-17 11l3 8" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></Inner>
  </g>
);
/** A meal on a banana leaf. */
export const LeafMeal: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-84 6Q-60-22 0-20t84 24Q50 30-10 28T-84 6Z" fill="#46b354" stroke="#23793a" strokeWidth="3" strokeLinejoin="round" />
    <Inner><path d="M-78 6Q0 0 78 4" stroke="#8fdc7e" strokeWidth="3" fill="none" /></Inner>
    <path d="M-34 4q4-24 34-24t34 24q-34 10-68 0Z" fill="#fff" stroke="#d6d2c4" strokeWidth="2.500" />
    <Inner><circle cx="-54" cy="0" r="9" fill="#f08a1c" /><circle cx="54" cy="0" r="9" fill="#d93a2b" /><circle cx="42" cy="12" r="6" fill="#ffd23f" /><path d="M-14-13q14-8 26 0-4 12-14 10t-12-10Z" fill="#f2a92c" /></Inner>
  </g>
);
export const Biryani: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="st-steam"><Stroke d="M-20-40q-8-8 0-17M4-44q-8-8 0-17M26-40q-8-8 0-17" color="#c3cfdb" width={5} /></g>
    <path d="M-44-14q6-26 44-26t44 26Z" fill="#ffb52e" stroke="#c97a08" strokeWidth="3" strokeLinejoin="round" />
    <Inner><path d="M-26-22l8-5M-6-32l9 2M14-24l9-4M-12-20l8 2M28-20l6 2" stroke="#fff3c4" strokeWidth="4.500" strokeLinecap="round" /><path d="M-32-18l6 1M0-22l7-3M20-32l5 2" stroke="#e2521b" strokeWidth="4.500" strokeLinecap="round" /><path d="M-18-34q6-8 10 0M10-36q6-8 10 0" stroke="#2f9e4f" strokeWidth="4" fill="none" strokeLinecap="round" /></Inner>
    <path d="M-50-16h100v6q0 34-28 40h-44q-28-6-28-40Z" fill="#c9682f" stroke="#7a3512" strokeWidth="3" strokeLinejoin="round" /><path d="M-36 0q4 14 14 18" fill="none" stroke="#f2a878" strokeWidth="5" strokeLinecap="round" className="inner" />
  </g>
);
export const Notes: React.FC<{ at: Point; color?: string }> = ({ at: [x, y], color = '#ffd23f' }) => (
  <g transform={`translate(${x} ${y})`}><g className="st-float"><Stroke d="M0 0V-24L18-29V-5" color={color} width={5} /><ellipse cx="-5" cy="1" rx="7" ry="5.500" fill={color} /><ellipse cx="13" cy="-4" rx="7" ry="5.500" fill={color} /></g></g>
);
export const Phone: React.FC<{ at: Point; tilt?: number; sky: string; children?: React.ReactNode }> = ({ at: [x, y], tilt = 0, sky, children }) => {
  const id = useId().replace(/:/g, '');
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <clipPath id={id}><rect x="-41" y="-73" width="82" height="146" rx="11" /></clipPath>
      <rect x="-48" y="-80" width="96" height="160" rx="17" fill="#23262f" />
      <Inner><rect x="-41" y="-73" width="82" height="146" rx="11" fill={sky} /><g clipPath={`url(#${id})`}>{children}</g><path d="M-9-66H9" stroke="#23262f" strokeWidth="5" strokeLinecap="round" /></Inner>
    </g>
  );
};
export const Sweat: React.FC<{ at: Point }> = ({ at: [x, y] }) => <path d={`M${x} ${y}q-12 16-8 23 8 9 16 0 4-7-8-23Z`} fill="#6fd0ff" stroke="#2a9fe0" strokeWidth="2.500" strokeLinejoin="round" className="st-tear" />;
export const Glasses3D = () => (
  <g transform="translate(120 101)">
    <path d="M-52-18H52l-4 30q-2 8-10 8H14Q8 20 5 10 0 4-5 10-8 20-14 20h-24q-8 0-10-8Z" fill="#fff" stroke="#c9ced8" strokeWidth="2.500" strokeLinejoin="round" />
    <Inner><path d="M-43-10h33q3 0 2 4L-13 9q-2 5-6 5h-15q-5 0-6-5l-6-14q-1-5 3-5Z" fill="#ff3b52" /><path d="M43-10H10q-3 0-2 4L13 9q2 5 6 5h15q5 0 6-5l6-14q1-5-3-5Z" fill="#25b9ff" /><path d="M-34-4l-5 8M22-4l-5 8" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" /></Inner>
  </g>
);
/** Round the neck, for a wedding or a welcome. */
export const Garland = () => (
  <g>
    {Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      const x = 82 + t * 76;
      const y = 176 + Math.sin(t * Math.PI) * 62;
      return <circle key={i} cx={x} cy={y} r="8" fill={i % 3 === 1 ? '#ff4d5e' : i % 3 ? '#ffb01f' : '#fff6dc'} stroke="#c9731a" strokeWidth="1.500" />;
    })}
  </g>
);
export const DiscoBall: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="22" fill="#cfe3ff" stroke="#7f9bd1" strokeWidth="2.500" />
    <Inner><path d="M-21-7H21M-21 7H21M-14-16h28M-14 16h28M0-22V22M-9-20q-8 20 0 40M9-20q8 20 0 40" stroke="#8fa9dc" strokeWidth="2" fill="none" /><path d="M-12-10l6 6M6 2l5 5" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></Inner>
  </g>
);
export const Bouquet: React.FC<{ at: Point }> = ({ at: [x, y] }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-26-4L0 46 26-4Z" fill="#ffe3ee" stroke="#e08bab" strokeWidth="3" strokeLinejoin="round" />
    {([[-18, -8, '#ff4d7d'], [18, -8, '#ff4d7d'], [0, -4, '#ffb01f'], [-9, -24, '#fff'], [10, -24, '#ff8ab0']] as const).map(([cx, cy, color]) => <g key={cx}><circle cx={cx} cy={cy} r="12.500" fill={color} stroke="#c93a67" strokeWidth="2" /><path d={`M${cx - 4} ${cy}q4-6 8 0-3 6-6 2`} fill="none" stroke="#c93a67" strokeWidth="2" className="inner" /></g>)}
  </g>
);
export const Headphones: React.FC<{ color?: string; dark?: string }> = ({ color = '#ffd23f', dark = '#cf8f00' }) => (
  <g>
    <Stroke d="M62 96C52-2 188-2 178 96" color={dark} width={12} /><Stroke d="M62 96C52-2 188-2 178 96" color={color} width={8} />
    {[50, 170].map((x) => <rect key={x} x={x} y="88" width="20" height="38" rx="10" fill={color} stroke={dark} strokeWidth="3" />)}
  </g>
);
