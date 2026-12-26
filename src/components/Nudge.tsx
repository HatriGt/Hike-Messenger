import React, { memo } from 'react';

/** Hike's own nudge: a hand pointing left, and the waves it makes. */
export const NudgeIcon: React.FC<{ size?: number; tapped?: boolean }> = ({ size = 34, tapped }) => (
  <svg width={size} height={(size * 50) / 84} viewBox="22 10 84 50" fill="none" aria-hidden data-tapped={tapped || undefined} className="nudge-icon overflow-visible">
    <g stroke="currentColor" strokeLinecap="round">
      <path className="nudge-wave" d="M34 13Q18 35 34 57" strokeWidth="5" />
      <path className="nudge-wave" d="M41.500 21.500Q32 35 41.500 48.500" strokeWidth="4.500" opacity=".75" />
    </g>
    <path
      className="nudge-finger"
      fill="currentColor"
      d="M52 23h25q-2-3-4.500-5.500-2.500-3 0-5 2.300-1.700 6 .400l17 10q9.500 5 9.500 16 0 10.500-9 15.600-4.500 2.500-11 2.500H70.500a3 3 0 0 1 0-6H74v-3.200h-7.500a3.100 3.100 0 0 1 0-6.200H74v-3.200h-9.500a3.100 3.100 0 0 1 0-6.200H74V30H52a3.500 3.500 0 0 1 0-7Z"
    />
  </svg>
);

/** The nudge button's own hand, in a small circle like the button. Mine points at them, theirs at me. */
const Nudge: React.FC<{ mine: boolean; play: boolean }> = ({ mine, play }) => (
  <div
    role="img"
    aria-label="Nudge"
    data-play={play || undefined}
    className={`nudge flex h-14 w-14 select-none items-center justify-center rounded-full ${mine ? 'my-bubble send-button text-white' : 'their-bubble -scale-x-100 text-link shadow-sm'}`}
  >
    <NudgeIcon size={37} />
  </div>
);

export default memo(Nudge);
