import React, { memo } from 'react';
import { INK } from './stickerArt';

/** The hand of the nudge, as an outline to go with other icons. */
export const NudgeIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14.500 11H4.800a2.300 2.300 0 0 0 0 4.600h6.700M13.500 11c-1-2.500-.9-5.500 1.300-5.900 1.700-.3 2.300 1.300 2.700 2.900.3 1.300 1.500 2 3 2h2a3 3 0 0 1 3 3v6.500a3 3 0 0 1-3 3h-7.500c-2.600 0-4.200-.8-4.200-2.400M11.500 15.600h2.300M11.500 15.600c-1.500.3-1.700 2.900.3 3.200h2M11.800 18.800c-1.200.3-1 1.300-1 1.300" />
  </svg>
);

const BLUE = ['#2bb8ff', '#0b8fdc', '#8bdcff'];
const YELLOW = ['#ffd23f', '#e8a200', '#ffeb9e'];

const Hand: React.FC<{ colours: string[] }> = ({ colours: [hand, handShade, handLight] }) => (
  <>
    <path d="M4 48h15q5 0 5 5v34q0 5-5 5H4Z" fill={handShade} />
    <path d="M38 40h22q14 0 17 9l1 24q-2 25-27 25H36q-16 0-16-15V58q0-18 18-18Z" fill={hand} />
    <path d="M52 56h40q9 0 9 8.500T92 73H52Z" fill={hand} />
    <path d="M58 60h32" stroke={handLight} strokeWidth="4" strokeLinecap="round" />
    <path d="M57 73h31M68 74q8 3 5 10-2 4-8 3H54M66 87q4 8-4 10h-9" fill="none" stroke={handShade} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M34 60q-2-16 8-23 9-4 13 3 1 6-5 10l-3 9" fill={hand} stroke={handShade} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

/** My hand next to the message box, about to poke it. */
export const NudgeHand: React.FC<{ poked: boolean }> = ({ poked }) => {
  const drawing = (
    <>
      <path d="M50 27h5q5 0 5 5v18q0 5-5 5h-5Z" fill="#ffd23f" />
      <path d="M54 32v18" fill="none" stroke="#e8a200" strokeWidth="2.500" strokeLinecap="round" />
      <path d="M8 27h22l8-3h5q10 0 10 10v13q0 11-11 11H33q-9 0-9-9V38.500H8A5.750 5.750 0 0 1 8 27Z" fill={BLUE[0]} />
      <path d="M24 46.500V49q0 9 9 9h9q11 0 11-11v-3.500q-2 8-11 8h-9q-6 0-9-5Z" fill={BLUE[1]} />
      <path d="M8.500 30.700h13" fill="none" stroke={BLUE[2]} strokeWidth="2.800" strokeLinecap="round" />
      <path d="M25 38.500h9M26.500 45h7.500M28.500 51.300h5" fill="none" stroke="#0672b8" strokeWidth="2.600" strokeLinecap="round" />
      <path d="M42 35q-6 1.500-10-3.500l-5.500-5q-3-3.500 0-6 2.500-2 5.500.500l8 5" fill={BLUE[0]} stroke="#0672b8" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 19 2.500 14.500M12 17V11M19 18.500l2.500-5" fill="none" stroke="#ff4d6d" strokeWidth="3.400" strokeLinecap="round" />
    </>
  );
  return (
    <svg viewBox="-2 5 66 58" aria-hidden className={`nudge-poke h-[3.05rem] w-[3.47rem] shrink-0 ${poked ? 'poked' : ''}`}>
      <g className="sticker-edge">{drawing}</g>
      {drawing}
    </svg>
  );
};

/** My finger pokes them, on their side of the chat. Theirs pokes me. */
const Nudge: React.FC<{ mine: boolean; play: boolean }> = ({ mine, play }) => {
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
        <Hand colours={mine ? BLUE : YELLOW} />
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
