import React, { memo } from 'react';
import face from '../media/fluent/face.webp';
import hand from '../media/fluent/hand.webp';

// Ready before the first nudge.
for (const src of [face, hand]) new Image().src = src;

/** A tapping finger, as solid as the send icon it takes turns with. The ring spreads when it is tapped. From Phosphor Icons, MIT licence. */
export const NudgeIcon: React.FC<{ size?: number; tapped?: boolean }> = ({ size = 26, tapped }) => (
  <svg width={size} height={size} viewBox="22 8 212 232" fill="currentColor" aria-hidden className="nudge-icon overflow-visible" data-tapped={tapped || undefined}>
    <path className="nudge-ring" d="M64,64a48,48,0,0,1,96,0,8,8,0,0,1-16,0,32,32,0,0,0-64,0,8,8,0,0,1-16,0Z" />
    <path
      className="nudge-finger"
      d="M207.23,120c-8.61.4-15.23,7.82-15.23,16.43v7.28a8.17,8.17,0,0,1-7.47,8.25,8,8,0,0,1-8.53-8V120.45c0-8.61-6.62-16-15.23-16.43A16,16,0,0,0,144,120v15.73a8.17,8.17,0,0,1-7.47,8.25,8,8,0,0,1-8.53-8V64.45c0-8.61-6.62-16-15.23-16.43A16,16,0,0,0,96,64V183.74a8.19,8.19,0,0,1-6.72,8.16l-.12,0a6.09,6.09,0,0,1-6-3.09l-21-36.44c-4.3-7.46-13.74-10.57-21.4-6.62A16,16,0,0,0,34.15,168L65.1,228.05A8,8,0,0,0,72,232H208a8,8,0,0,0,7.16-4.42c.36-.72,8.84-15.06,8.84-40.65V136A16,16,0,0,0,207.23,120Z"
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
