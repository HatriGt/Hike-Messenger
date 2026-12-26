import React from 'react';
import pal from '../assets/pal.webp?url';
import type { StickerId } from '../stickers';
import Sticker from './Sticker';

export const PalPicture: React.FC<{ className: string }> = ({ className }) => (
  <img src={pal} alt="" draggable={false} className={`pointer-events-none object-contain ${className}`} />
);

/** Where each sticker sits around the pal, in the order they pop up. */
const AROUND: { id: StickerId; place: string }[] = [
  { id: 'hellohello-heythere', place: 'left-0 top-[2%] w-[31%] -rotate-6' },
  { id: 'allday-goodnight', place: 'right-0 top-0 w-[31%] rotate-6' },
  { id: 'hellohello-whatsup', place: 'bottom-[6%] left-[1%] w-[29%] rotate-3' },
  { id: 'goodday', place: 'bottom-[4%] right-[1%] w-[27%] -rotate-3' },
];

/** The pal with a phone, sending stickers. */
const StickerPal: React.FC = () => (
  <div aria-hidden className="relative aspect-[19/12] w-full max-w-[19rem]">
    <PalPicture className="pop-in absolute inset-x-0 mx-auto h-full w-[45%]" />
    {AROUND.map(({ id, place }, i) => (
      <span key={id} className={`absolute ${place}`}>
        <span className="pop-in block" style={{ animationDelay: `${250 + i * 140}ms`, animationFillMode: 'backwards' }}>
          <Sticker id={id} play className="w-full" />
        </span>
      </span>
    ))}
  </div>
);

export default StickerPal;
