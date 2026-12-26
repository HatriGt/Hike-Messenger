import React, { memo } from 'react';
import face from '../media/fluent/face.webp';
import hand from '../media/fluent/hand.webp';

// Ready before the first nudge.
for (const src of [face, hand]) new Image().src = src;

/** A bolt: one plain shape, like the send arrow it takes turns with. From Phosphor Icons, MIT licence. */
export const NudgeIcon: React.FC<{ size?: number; tapped?: boolean }> = ({ size = 26, tapped }) => (
  <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden className={tapped ? 'bolt-tapped' : ''}>
    <path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z" />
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
