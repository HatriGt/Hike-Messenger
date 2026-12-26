import React, { lazy, memo, Suspense } from 'react';
import { labelOf, todaysOf, type StickerId } from '../stickers';
import type { StickerProps } from './OldSticker';

/** Only needed for chats with stickers from before the new packs. */
const OldSticker = lazy(() => import('./OldSticker'));

const FILES = import.meta.glob<string>('../assets/stickers/*.webp', { eager: true, query: '?url', import: 'default' });
const pictureOf = (id: StickerId) => FILES[`../assets/stickers/${id}.webp`];

/** How a sticker moves when it arrives. The others sway. */
const MOVES: Partial<Record<StickerId, string>> = {
  wakey: 'st-shake',
  wakeupnow: 'st-shake',
  pupangry: 'st-shake',
  puplate: 'st-shake',
  hawww: 'st-shake',
  pupcry: 'st-shake',
  yummm: 'st-shake',
  soexcited: 'st-jump',
  pupyes: 'st-jump',
  puphappy: 'st-jump',
  puphi: 'st-jump',
  strong: 'st-jump',
  dudestrong: 'st-jump',
  dudelaugh: 'st-jump',
  dudehaww: 'st-shake',
  goodtime: 'st-jump',
  hotmama: 'st-jump',
  offtobed: 'st-breathe',
  sleeptime: 'st-breathe',
  nightsweetie: 'st-breathe',
  lazyegg: 'st-breathe',
  pupsick: 'st-breathe',
  missyoucat: 'st-breathe',
  pupmiss: 'st-breathe',
  bunnies: 'st-breathe',
  hiballoon: 'st-float',
  aurbata: 'st-float',
};

const Sticker: React.FC<StickerProps> = ({ id, play = false, className = 'h-36 w-36', bare, now }) => {
  const picture = pictureOf(id) ?? pictureOf(todaysOf(id));
  if (!picture)
    return (
      <Suspense fallback={<span className={`block ${className}`} />}>
        <OldSticker id={id} play={play} className={className} bare={bare} />
      </Suspense>
    );
  return (
    <span data-play={play || undefined} className={`sticker block aspect-square ${className}`}>
      {/* The span takes the touches, so a long press opens our menu and not the browser's one for pictures. */}
      <img src={picture} alt={`${labelOf(id)} sticker`} loading={now ? 'eager' : 'lazy'} decoding="async" draggable={false} className={`${MOVES[id] ?? 'st-bob'} pointer-events-none h-full w-full object-contain`} />
    </span>
  );
};

export default memo(Sticker);
