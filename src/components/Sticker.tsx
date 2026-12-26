import React, { memo, useId } from 'react';
import { STICKERS, type StickerId } from '../stickers';

const INK = '#12303f';
const HEART = 'M0 6C-9-1-7-9-2.5-9 0-9 0-6 0-6S0-9 2.5-9C7-9 9-1 0 6Z';

const line = { fill: 'none', stroke: INK, strokeWidth: 4.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const Eyes = () => (
  <g className="st-blink">
    {[63, 97].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="70" rx="6" ry="8" fill={INK} />
        <circle cx={x + 2} cy="67" r="2.4" fill="#fff" />
      </g>
    ))}
  </g>
);
const HappyEyes = () => <path d="M55 72q8-10 16 0M89 72q8-10 16 0" {...line} />;
const Smile = () => <path d="M69 84q11 11 22 0" {...line} />;
const Grin = () => (
  <>
    <path d="M65 82h30q-1 20-15 20T65 82Z" fill={INK} />
    <path d="M71 96q9-7 18 0-4 6-9 6t-9-6Z" fill="#ff7d8c" />
  </>
);
const Heart: React.FC<{ x: number; y: number; size?: number; className?: string }> = ({ x, y, size = 1, className }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d={HEART} fill="#f43f6b" className={className} />
  </g>
);
const Arm: React.FC<{ d: string; className?: string }> = ({ d, className }) => (
  <path d={d} className={className} fill="none" stroke="var(--limb)" strokeWidth="10" strokeLinecap="round" />
);

interface Art {
  body: string;
  limb: string;
  /** How the whole character moves. */
  move?: string;
  behind?: React.ReactNode;
  face: React.ReactNode;
}

const BLUE = { body: '#2bb8ff', limb: '#0b8fdc' };

const ART: Record<StickerId, Art> = {
  hi: {
    ...BLUE,
    behind: (
      <>
        <Arm d="M122 80Q142 70 140 44" className="st-wave" />
        <Arm d="M38 88Q24 92 22 104" />
      </>
    ),
    face: (<><Eyes /><Grin /></>),
  },
  lol: {
    body: '#ffd23f',
    limb: '#eda800',
    move: 'st-shake',
    face: (
      <>
        <path d="M55 63l13 7-13 7M105 63l-13 7 13 7" {...line} />
        <Grin />
        <path d="M46 74q-8 10-2 14 8 1 6-7ZM114 74q8 10 2 14-8 1-6-7Z" fill="#38b6ff" className="st-pop" />
      </>
    ),
  },
  love: {
    body: '#ff9dbb',
    limb: '#f0648f',
    move: 'st-bob',
    behind: (<><Heart x={26} y={46} size={1.3} className="st-float" /><Heart x={136} y={36} size={1.7} className="st-float" /></>),
    face: (<><Heart x={62} y={72} size={1.35} className="st-pop" /><Heart x={98} y={72} size={1.35} className="st-pop" /><Smile /></>),
  },
  cool: {
    ...BLUE,
    move: 'st-bob',
    face: (
      <>
        <g className="st-drop">
          <path d="M46 60h68l-3 13q-2 8-11 8t-12-8l-3-6h-10l-3 6q-3 8-12 8t-11-8Z" fill={INK} />
          <path d="M56 65l8 0-6 9ZM94 65l8 0-6 9Z" fill="#fff" opacity=".45" />
        </g>
        <path d="M70 92q14 5 22-6" {...line} />
      </>
    ),
  },
  party: {
    body: '#a78bfa',
    limb: '#7c4ff0',
    move: 'st-jump',
    behind: (
      <>
        <Arm d="M40 78Q24 70 22 52" />
        <Arm d="M120 78Q136 70 138 52" />
        {[['#ffd23f', 22, 26], ['#f43f6b', 42, 14], ['#12b886', 122, 14], ['#2bb8ff', 142, 28], ['#f43f6b', 148, 72], ['#12b886', 12, 78]].map(
          ([fill, x, y], i) => (
            <rect key={i} x={x} y={y} width="8" height="8" rx="2" fill={fill as string} transform={`rotate(${i * 32} ${x} ${y})`} className="st-pop" />
          )
        )}
      </>
    ),
    face: (
      <>
        <path d="M62 38L84 4l16 33q-20-7-38 1Z" fill="#ffd23f" />
        <path d="M70 26l22-6M76 16l12-3" stroke="#f43f6b" strokeWidth="5" />
        <circle cx="84" cy="6" r="6" fill="#f43f6b" />
        <HappyEyes /><Grin />
      </>
    ),
  },
  omg: {
    body: '#5eead4',
    limb: '#17b3a0',
    move: 'st-shake',
    face: (
      <>
        {[62, 98].map((x) => (
          <g key={x}><circle cx={x} cy="66" r="12" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx={x} cy="66" r="4" fill={INK} /></g>
        ))}
        <ellipse cx="80" cy="97" rx="8" ry="11" fill={INK} className="st-pop" />
        <Arm d="M38 106Q42 96 50 90" /><Arm d="M122 106Q118 96 110 90" />
      </>
    ),
  },
  thanks: {
    ...BLUE,
    move: 'st-bob',
    face: (
      <>
        <HappyEyes /><path d="M72 81q8 7 16 0" {...line} />
        <Heart x={80} y={110} size={2.5} className="st-pop" />
        <Arm d="M40 92Q46 108 60 108" /><Arm d="M120 92Q114 108 100 108" />
      </>
    ),
  },
  done: {
    body: '#86e36b',
    limb: '#3fae2a',
    move: 'st-jump',
    face: (
      <>
        <Eyes /><Smile />
        <g className="st-pop">
          <circle cx="122" cy="102" r="20" fill="#0b7a5c" stroke="#fff" strokeWidth="4" />
          <path d="M113 102l7 7 12-14" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </>
    ),
  },
  chai: {
    ...BLUE,
    face: (
      <>
        <HappyEyes /><path d="M73 80q7 6 14 0" {...line} />
        <path d="M114 84q-5-5 0-10M124 84q-5-5 0-10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" className="st-float" />
        <path d="M102 90h34l-5 32q-1 4-5 4h-14q-4 0-5-4Z" fill="#fff" stroke={INK} strokeWidth="3" />
        <path d="M105 98h28l-3 20h-22Z" fill="#c77b3b" />
        <Arm d="M84 114Q96 116 108 108" />
      </>
    ),
  },
  sorry: {
    body: '#9cc9ee',
    limb: '#5b9bd0',
    move: 'st-bob',
    face: (
      <>
        <path d="M52 58q7-1 13-7M108 58q-7-1-13-7" {...line} />
        <Eyes />
        <path d="M70 94q10-10 20 0" {...line} />
        <path d="M110 80q-8 11-1 15 9 1 8-7-1-4-7-8Z" fill="#0b8fdc" className="st-tear" />
      </>
    ),
  },
  angry: {
    body: '#ff6b5e',
    limb: '#d63a2f',
    move: 'st-shake',
    behind: (
<path d="M42 54Q34 34 44 20q4 14 20 20ZM118 54q8-20-2-34-4 14-20 20Z" fill="#a81f1f" />
    ),
    face: (
      <>
        <path d="M52 56l18 9M108 56l-18 9" {...line} strokeWidth="6" />
        <circle cx="64" cy="74" r="5.5" fill={INK} /><circle cx="96" cy="74" r="5.5" fill={INK} />
        <path d="M66 96l7-6 7 6 7-6 7 6" {...line} />
      </>
    ),
  },
  night: {
    body: '#8ea2f8',
    limb: '#5a70dc',
    move: 'st-breathe',
    face: (
      <>
        <path d="M44 50Q58 14 98 20q30 5 38 34-14-14-26-10-30-10-66 6Z" fill="#3b4bb0" />
        <circle cx="136" cy="56" r="8" fill="#ffd23f" />
        <path d="M54 70q8 8 16 0M90 70q8 8 16 0" {...line} />
        <ellipse cx="80" cy="91" rx="5" ry="6" fill={INK} />
        <path d="M20 58h12l-12 13h12M8 34h9l-9 10h9" {...line} stroke="#3b4bb0" className="st-float" />
      </>
    ),
  },
};

interface StickerProps {
  id: StickerId;
  /** Plays a few times when it appears. Otherwise it only moves on hover. */
  play?: boolean;
  className?: string;
}

const Sticker: React.FC<StickerProps> = ({ id, play = false, className = 'h-36 w-36' }) => {
  const outline = `outline${useId().replace(/:/g, '')}`;
  const { body, limb, move, behind, face } = ART[id];
  const label = STICKERS.find((sticker) => sticker.id === id)?.label;

  return (
    <svg
      viewBox="-6 -8 172 176"
      role="img"
      aria-label={`${label} sticker`}
      data-play={play || undefined}
      className={`sticker ${className}`}
      style={{ '--limb': limb } as React.CSSProperties}
    >
      <filter id={outline} x="-10%" y="-10%" width="120%" height="120%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="grown" />
        <feGaussianBlur in="grown" stdDeviation="1" result="soft" />
        <feComponentTransfer in="soft" result="edge">
          <feFuncR type="linear" slope="0" intercept="1" />
          <feFuncG type="linear" slope="0" intercept="1" />
          <feFuncB type="linear" slope="0" intercept="1" />
          <feFuncA type="linear" slope="3" intercept="-1" />
        </feComponentTransfer>
        <feDropShadow in="edge" dx="0" dy="2" stdDeviation="2" floodColor="#0c2a3a" floodOpacity=".28" result="cut" />
        <feMerge>
          <feMergeNode in="cut" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <g filter={`url(#${outline})`}>
        <g className={move}>
          {behind}
          <path
            d="M80 32c31 0 50 18 50 44s-19 44-50 44c-5 0-10-.5-14-1.4-6 5-14 8.4-23 8.4 4-4 6.5-9 7-14.5C37 104 30 91 30 76c0-26 19-44 50-44Z"
            fill={body}
          />
          <path d="M46 58q6-14 22-18" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".55" />
          <ellipse cx="49" cy="85" rx="7" ry="4.5" fill="#f43f6b" opacity=".35" />
          <ellipse cx="111" cy="85" rx="7" ry="4.5" fill="#f43f6b" opacity=".35" />
          {face}
        </g>
        <text x="80" y="154" textAnchor="middle" fontSize="27" fontWeight="700" fill={INK}>
          {label}
        </text>
      </g>
    </svg>
  );
};

export default memo(Sticker);
