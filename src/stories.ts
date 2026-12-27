import type { StoryStyle } from './types';

/** Backgrounds for stories made of words. White words go on top. */
export const STORY_STYLES: Record<StoryStyle, { label: string; background: string }> = {
  sky: { label: 'Sky', background: 'radial-gradient(circle at 85% 12%, #35c3ff 0, transparent 45%), linear-gradient(160deg, #0a7fd6, #0b4fae)' },
  candy: { label: 'Candy', background: 'radial-gradient(circle at 15% 15%, #ff7ab8 0, transparent 45%), linear-gradient(160deg, #d6286f, #7a2fc4)' },
  sunset: { label: 'Sunset', background: 'radial-gradient(circle at 50% 95%, #d9661a 0, transparent 50%), linear-gradient(180deg, #8f2a6b, #bf3a2a)' },
  mint: { label: 'Mint', background: 'radial-gradient(circle at 90% 90%, #2fbf8a 0, transparent 50%), linear-gradient(160deg, #0b7a5c, #0a5a66)' },
  night: { label: 'Night', background: 'radial-gradient(circle at 80% 15%, #5a55c9 0, transparent 40%), linear-gradient(180deg, #141a3d, #2c1f55)' },
  gold: { label: 'Gold', background: 'radial-gradient(circle at 15% 90%, #d99a1c 0, transparent 50%), linear-gradient(160deg, #99610a, #7a3d0c)' },
};

/** Fewer words are written larger. `scale` is 1 for a full screen. */
export const storyTextSize = (text: string, scale = 1) => {
  const size = text.length < 30 ? 2.75 : text.length < 80 ? 2.1 : 1.6;
  return `${size * scale}rem`;
};
