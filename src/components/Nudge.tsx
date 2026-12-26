import React, { memo } from 'react';
import { INK } from './stickerArt';

/** A pointing finger with the lines of a poke, drawn like the other toolbar icons. */
export const NudgeIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="nudge-icon">
    <g transform="translate(-1 2.5) scale(.85) rotate(90 12 12)" strokeWidth="2.3">
      <path d="M18 11v-1a2 2 0 0 0-4 0M14 10V9a2 2 0 0 0-4 0v1M10 9.5V4a2 2 0 0 0-4 0v10" />
      <path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </g>
    <path d="M20.4 5.6 22 4M21.2 9.3H23M20.4 13l1.6 1.6" />
  </svg>
);

const BLUE = ['#2bb8ff', '#0b8fdc', '#8bdcff'];
const YELLOW = ['#ffd23f', '#e8a200', '#ffeb9e'];

/** My finger pokes them, on their side of the chat. Theirs pokes me. */
const Nudge: React.FC<{ mine: boolean; play: boolean }> = ({ mine, play }) => {
  const [hand, handShade, handLight] = mine ? BLUE : YELLOW;
  const [body, , bodyLight] = mine ? YELLOW : BLUE;
  const drawing = (
    <>
      <g className="nudge-blob">
        {/* The dent in its cheek is where the finger lands. */}
        <path d="M138 22c28 0 44 19 44 44s-16 44-44 44c-22 0-39-11-42-29-1-8 9-9 9-16s-10-8-8-16c5-17 20-27 41-27Z" fill={body} />
        <path d="M116 38q10-9 25-8" fill="none" stroke={bodyLight} strokeWidth="6" strokeLinecap="round" />
        <path d="m122 54 12 7-12 7M162 54l-12 7 12 7" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M128 78h29q-1 19-14.500 19T128 78Z" fill={INK} />
        <path d="M134 91q8-7 17 0-4 6-8.500 6t-8.500-6Z" fill="#ff7d8c" />
        <ellipse cx="116" cy="78" rx="6" ry="4" fill="#f43f6b" opacity=".4" />
        <ellipse cx="168" cy="78" rx="6" ry="4" fill="#f43f6b" opacity=".4" />
      </g>
      <g className="nudge-hand">
        <path d="M4 48h15q5 0 5 5v34q0 5-5 5H4Z" fill={handShade} />
        <path d="M38 40h22q14 0 17 9l1 24q-2 25-27 25H36q-16 0-16-15V58q0-18 18-18Z" fill={hand} />
        <path d="M52 56h40q9 0 9 8.500T92 73H52Z" fill={hand} />
        <path d="M58 60h32" stroke={handLight} strokeWidth="4" strokeLinecap="round" />
        <path d="M57 73h31M68 74q8 3 5 10-2 4-8 3H54M66 87q4 8-4 10h-9" fill="none" stroke={handShade} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M34 60q-2-16 8-23 9-4 13 3 1 6-5 10l-3 9" fill={hand} stroke={handShade} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className="nudge-burst">
        <path d="m92 10 4 14 13-7-6 14M78 18l8 13M104 34l-9 2" fill="none" stroke="#ff4d6d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  );
  return (
    <svg
      viewBox="-4 2 194 118"
      role="img"
      aria-label="Nudge"
      data-play={play || undefined}
      className={`nudge h-24 w-[9.9rem] select-none ${mine ? '-scale-x-100' : ''}`}
    >
      <g className="sticker-edge">{drawing}</g>
      {drawing}
    </svg>
  );
};

export default memo(Nudge);
