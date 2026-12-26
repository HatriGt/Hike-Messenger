import React, { memo } from 'react';
import face from '../media/fluent/face.webp';
import hand from '../media/fluent/hand.webp';

// Ready before the first nudge.
for (const src of [face, hand]) new Image().src = src;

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

/** My finger pokes them, on their side of the chat. Theirs pokes me. */
const Nudge: React.FC<{ mine: boolean; play: boolean }> = ({ mine, play }) => (
  <div role="img" aria-label="Nudge" data-play={play || undefined} className={`nudge relative h-[6.25rem] w-[10.25rem] select-none ${mine ? '' : '-scale-x-100'}`}>
    <img src={face} alt="" draggable={false} className="nudge-face absolute left-0 top-1 h-[5.75rem] w-[5.75rem]" />
    <span className="nudge-hit absolute left-[4.6rem] top-[2.3rem] h-8 w-8 rounded-full" />
    <img src={hand} alt="" draggable={false} className="nudge-hand absolute right-0 top-[1.1rem] w-[5.1rem]" />
  </div>
);

export default memo(Nudge);
