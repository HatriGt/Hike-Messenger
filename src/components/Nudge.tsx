import React from 'react';

/** A pointing finger with the lines of a poke, drawn like the other toolbar icons. */
export const NudgeIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <g className="nudge-hand">
      <g transform="translate(-1 2.5) scale(.85) rotate(90 12 12)" strokeWidth="2.3">
        <path d="M18 11v-1a2 2 0 0 0-4 0M14 10V9a2 2 0 0 0-4 0v1M10 9.5V4a2 2 0 0 0-4 0v10" />
        <path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
      </g>
    </g>
    <path d="M20.4 5.6 22 4M21.2 9.3H23M20.4 13l1.6 1.6" />
  </svg>
);

const SHAPES = (
  <>
    <rect x="8" y="33" width="20" height="42" rx="7" />
    <rect x="22" y="24" width="50" height="56" rx="18" />
    <rect x="46" y="28" width="60" height="19" rx="9.5" />
  </>
);

/** Mine pokes towards the other person. Theirs pokes towards me. */
const Nudge: React.FC<{ mine: boolean; play: boolean }> = ({ mine, play }) => (
  <svg
    viewBox="0 0 132 100"
    role="img"
    aria-label="Nudge"
    data-play={play || undefined}
    className={`nudge h-16 w-[5.3rem] select-none ${mine ? '-scale-x-100' : ''}`}
    style={{ '--hand': mine ? '#2bb8ff' : '#ffd23f', '--shade': mine ? '#0b8fdc' : '#eda800' } as React.CSSProperties}
  >
    <g className="nudge-hand">
      <g fill="#0c2a3a" stroke="#0c2a3a" strokeWidth="9" strokeLinejoin="round" opacity=".16" transform="translate(0 3)">{SHAPES}</g>
      <g fill="#fff" stroke="#fff" strokeWidth="9" strokeLinejoin="round">{SHAPES}</g>
      <rect x="8" y="33" width="20" height="42" rx="7" fill="var(--shade)" />
      <rect x="22" y="24" width="50" height="56" rx="18" fill="var(--hand)" />
      <rect x="46" y="28" width="60" height="19" rx="9.5" fill="var(--hand)" />
      <path d="M60 33.5h38" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
      <g fill="none" stroke="var(--shade)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M60 47h34M71 48c4 4 4 10-1 13H55M70 61c4 4 3 10-2 13H55" />
        <path d="M34 38c6-1 9 3 13 7 5 5 2 11-4 9l-8-4" />
      </g>
    </g>
    <g className="nudge-lines" fill="none" stroke="var(--shade)" strokeWidth="5" strokeLinecap="round">
      <path d="M113 21l7-8M118 37.5h10M113 54l7 8" />
    </g>
  </svg>
);

export default Nudge;
