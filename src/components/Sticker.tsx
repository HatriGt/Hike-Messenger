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
  cry: {
    body: '#7cc4f8',
    limb: '#3d8fd0',
    move: 'st-shake',
    face: (
      <>
        <path d="M54 70q8 6 16 0M90 70q8 6 16 0" {...line} />
        <path d="M66 100q0-16 14-16t14 16Z" fill={INK} /><path d="M72 100q8-7 16 0Z" fill="#ff7d8c" />
        <path d="M57 77q-5 14-3 28M103 77q5 14 3 28" fill="none" stroke="#e3f4ff" strokeWidth="8" strokeLinecap="round" className="st-tear" />
      </>
    ),
  },
  kiss: {
    body: '#ff8fb0',
    limb: '#e85886',
    move: 'st-bob',
    face: (
      <>
        <path d="M54 72q8-9 16 0" {...line} /><ellipse cx="97" cy="70" rx="6" ry="8" fill={INK} /><circle cx="99" cy="67" r="2.4" fill="#fff" />
        <path d="M76 84q8 0 5 5 5 1 0 7-3 3-7 1" fill="none" stroke="#c81e4f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <Heart x={112} y={96} size={1.5} className="st-float" /><Heart x={134} y={70} size={2.1} className="st-float" />
      </>
    ),
  },
  hug: {
    body: '#ffb067',
    limb: '#e07f26',
    move: 'st-breathe',
    behind: (<><Arm d="M40 84Q16 82 10 58" className="st-wave" /><Arm d="M120 84Q144 82 150 58" /></>),
    face: (<><HappyEyes /><Grin /><Heart x={80} y={28} size={1.4} className="st-float" /></>),
  },
  miss: {
    body: '#c4a5fb',
    limb: '#8b5cf6',
    move: 'st-breathe',
    face: (
      <>
        <Eyes /><path d="M71 92q9-7 18 0" {...line} />
        <path d="M100 20h36q8 0 8 8v14q0 8-8 8h-14l-9 8v-8h-13q-8 0-8-8V28q0-8 8-8Z" fill="#fff" stroke={INK} strokeWidth="3" />
        <Heart x={118} y={37} size={1.3} className="st-pop" />
      </>
    ),
  },
  rose: {
    ...BLUE,
    move: 'st-bob',
    face: (
      <>
        <Eyes /><Smile />
        <path d="M128 112V70" fill="none" stroke="#2f9e44" strokeWidth="5" strokeLinecap="round" />
        <path d="M128 94q12-2 14-13-12 0-14 13Z" fill="#40c057" />
        <g className="st-pop"><circle cx="128" cy="56" r="15" fill="#e11d48" /><path d="M120 54q8-9 14 0t-6 9q-7-1-4-7" fill="none" stroke="#ff9db4" strokeWidth="3.5" strokeLinecap="round" /></g>
        <Arm d="M106 112Q118 114 126 104" />
      </>
    ),
  },
  broken: {
    body: '#b6bfcc',
    limb: '#7d8899',
    move: 'st-bob',
    face: (
      <>
        <path d="M54 68q8 6 16 0M90 68q8 6 16 0" {...line} /><path d="M71 90q9-9 18 0" {...line} />
        <g className="st-shake"><Heart x={80} y={114} size={2.6} /><path d="M80 92l-6 9 11 5-7 11" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" /></g>
      </>
    ),
  },
  study: {
    body: '#86e36b',
    limb: '#3fae2a',
    face: (
      <>
        {[62, 98].map((x) => (<g key={x}><circle cx={x} cy="68" r="13" fill="#fff" stroke={INK} strokeWidth="4" /><circle cx={x} cy="72" r="4.500" fill={INK} className="st-pop" /></g>))}
        <path d="M75 67q5-4 10 0" {...line} strokeWidth="4" />
        <path d="M80 100q-16-10-38-5v26q22-5 38 5 16-10 38-5V95q-22-5-38 5Z" fill="#fff" stroke={INK} strokeWidth="3.500" strokeLinejoin="round" />
        <path d="M80 101v24M51 104q11-2 20 3M89 107q9-5 20-3" fill="none" stroke="#5b9bd0" strokeWidth="3.500" strokeLinecap="round" />
      </>
    ),
  },
  bunk: {
    body: '#ffd23f',
    limb: '#eda800',
    move: 'st-bob',
    behind: <Arm d="M122 84Q140 78 146 58" className="st-wave" />,
    face: (
      <>
        <path d="M54 72q8-9 16 0" {...line} /><ellipse cx="97" cy="70" rx="6" ry="8" fill={INK} /><circle cx="99" cy="67" r="2.400" fill="#fff" />
        <path d="M68 88q14 10 26-4" {...line} />
        <path d="M44 50Q48 22 80 22t36 28q-36-12-72 0Z" fill="#e11d48" /><path d="M106 46q22-2 32 8-16 6-34 0Z" fill="#a8123a" />
      </>
    ),
  },
  late: {
    body: '#ff9f7a',
    limb: '#e2603a',
    move: 'st-jump',
    behind: (<><Arm d="M42 92Q24 96 16 84" /><Arm d="M118 92Q136 86 144 98" /><path d="M-2 60h20M-4 74h14M0 104h16" fill="none" stroke="#8fb7d6" strokeWidth="5" strokeLinecap="round" className="st-shake" /></>),
    face: (
      <>
        <Eyes /><ellipse cx="80" cy="92" rx="9" ry="7" fill={INK} />
        <path d="M112 44q-7 10-1 14 8 1 7-6-1-4-6-8Z" fill="#38b6ff" className="st-tear" />
      </>
    ),
  },
  hungry: {
    body: '#ff8a70',
    limb: '#d8492c',
    move: 'st-breathe',
    face: (
      <>
        <HappyEyes /><Grin /><path d="M88 98q0 12 6 12t5-8l-3-6Z" fill="#ff7d8c" />
        <g className="st-pop"><path d="M118 126L104 88q18-10 36 2Z" fill="#ffc83d" stroke="#c77b1b" strokeWidth="4" strokeLinejoin="round" /><circle cx="117" cy="97" r="4.500" fill="#d62f2f" /><circle cx="127" cy="101" r="4" fill="#d62f2f" /><circle cx="119" cy="110" r="3.500" fill="#2f9e44" /></g>
      </>
    ),
  },
  notes: {
    body: '#5eead4',
    limb: '#17b3a0',
    move: 'st-bob',
    face: (
      <>
        <path d="M52 54q7-5 14-2M94 52q7-3 14 2" {...line} /><Eyes /><path d="M71 88q9 7 18 0" {...line} />
        <g className="st-shake"><rect x="98" y="82" width="38" height="46" rx="4" fill="#fff" stroke={INK} strokeWidth="3.500" /><path d="M106 94h22M106 104h22M106 114h13" stroke="#5b9bd0" strokeWidth="3.500" strokeLinecap="round" /></g>
        <Arm d="M84 116Q94 118 102 112" />
      </>
    ),
  },
  chill: {
    ...BLUE,
    move: 'st-breathe',
    face: (
      <>
        <path d="M54 72q8 7 16 0M90 72q8 7 16 0" {...line} /><path d="M66 88q14 11 28 0" {...line} />
        <path d="M38 74Q36 26 80 26t42 48" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <rect x="28" y="64" width="16" height="28" rx="8" fill="#e11d48" /><rect x="116" y="64" width="16" height="28" rx="8" fill="#e11d48" />
        <path d="M138 44V22l14-4v20" fill="none" stroke="#7c4ff0" strokeWidth="4.500" strokeLinejoin="round" className="st-float" /><circle cx="134" cy="45" r="5" fill="#7c4ff0" /><circle cx="148" cy="39" r="5" fill="#7c4ff0" />
      </>
    ),
  },
};

interface StickerProps {
  id: StickerId;
  /** Plays a few times when it appears. Otherwise it only moves on hover. */
  play?: boolean;
  className?: string;
  /** Leaves out the words under the character. */
  bare?: boolean;
}

const Sticker: React.FC<StickerProps> = ({ id, play = false, className = 'h-36 w-36', bare = false }) => {
  const outline = `outline${useId().replace(/:/g, '')}`;
  const { body, limb, move, behind, face } = ART[id];
  const label = STICKERS.find((sticker) => sticker.id === id)?.label;

  return (
    <svg
      viewBox={bare ? '-6 -8 172 146' : '-6 -8 172 176'}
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
        {!bare && (
          <text x="80" y="154" textAnchor="middle" fontSize="27" fontWeight="700" fill={INK}>
            {label}
          </text>
        )}
      </g>
    </svg>
  );
};

export default memo(Sticker);
