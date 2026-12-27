import type { StickerId } from './stickers';
import { motionOk } from './utils';

const EMOJI = /\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\ufe0f|\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic})*/gu;
export const emojisIn = (text: string) => text.match(EMOJI) ?? [];

/** What flies out of the stickers that have something to celebrate. */
export const STICKER_BITS: Partial<Record<StickerId, string[]>> = {
  'festivals-newyear': ['🎆', '✨', '🎉'],
  'festivals-birthday': ['🎂', '🎉', '🎈'],
  'festivals-diwali': ['✨', '🪔'],
  'festivals-holi': ['💜', '💛', '💚', '💙'],
  'festivals-christmas': ['❄️', '✨'],
  'festivals-eid': ['🌙', '✨'],
  'quick-congrats': ['🎉', '🎊', '✨'],
  'match-wewon': ['🏆', '🎉'],
  'lovenotes-loveyou': ['❤️', '💕'],
  'lovenotes-onlyyou': ['🌹'],
  soexcited: ['🎉', '🎊', '✨'],
  luckycharm: ['🍀', '✨'],
  myprecious: ['💎', '✨'],
  puplove: ['❤️', '💕'],
  honeybunny: ['💕'],
  romeo: ['❤️'],
  newyear: ['🎆', '✨', '🎉'],
  party: ['🎉', '🎊', '✨'],
  diya: ['✨', '🪔'],
  holi: ['💜', '💛', '💚', '💙'],
  xmas: ['❄️', '✨'],
  eid: ['🌙', '✨'],
  love: ['❤️', '💕'],
  kiss: ['💋', '❤️'],
  hug: ['💕'],
  rose: ['🌹'],
  champion: ['🏆', '✨'],
  laddoo: ['🎉', '✨'],
};

const PIECES = 14;
let flying = 0;

/** Throws emojis up from a spot. They fall back down and fade. */
export function burst(emojis: string[], x: number, y: number) {
  // A few at a time are fun. More only slow the phone down.
  if (!emojis.length || flying > 2 || !motionOk() || document.visibilityState !== 'visible') return;
  flying++;
  const layer = document.createElement('div');
  layer.className = 'burst';
  layer.setAttribute('aria-hidden', 'true');
  const flights = Array.from({ length: PIECES }, (_, i) => {
    const piece = document.createElement('span');
    piece.textContent = emojis[i % emojis.length];
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    piece.style.fontSize = `${1 + Math.random() * 1.1}rem`;
    layer.append(piece);
    const side = ((i + 0.5) / PIECES - 0.5) * 2 + (Math.random() - 0.5) * 0.3;
    const across = side * 130;
    const up = -(90 + Math.random() * 130) * (1.15 - Math.abs(side) * 0.4);
    const turn = side * 90;
    const at = (dx: number, dy: number, scale: number, angle: number) => `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${angle}deg) scale(${scale})`;
    return piece.animate(
      [
        { transform: at(0, 0, 0.2, 0), opacity: 1, easing: 'cubic-bezier(0.1, 0.8, 0.4, 1)' },
        { transform: at(across * 0.7, up, 1, turn * 0.6), opacity: 1, offset: 0.4, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
        { transform: at(across, up + 230, 0.8, turn), opacity: 0 },
      ],
      { duration: 1250 + Math.random() * 350, delay: Math.random() * 90, fill: 'both' }
    ).finished;
  });
  document.body.append(layer);
  Promise.allSettled(flights).then(() => {
    layer.remove();
    flying--;
  });
}

/** Throws them from the middle of something on the page. */
export function burstFrom(element: Element | null | undefined, emojis: string[]) {
  const box = element?.getBoundingClientRect();
  if (box?.width && box.bottom > 0 && box.top < innerHeight) burst(emojis, box.left + box.width / 2, box.top + box.height / 2);
}
