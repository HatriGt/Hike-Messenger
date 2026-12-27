import type { StickerId } from '../stickers';
import { CINEMA } from './cast/cinema';
import { GANG } from './cast/gang';
import { LOVE } from './cast/love';
import type { Scene } from './cast/parts';

/** Every sticker with a real character in it. */
export const CAST: Partial<Record<StickerId, Scene>> = { ...LOVE, ...CINEMA, ...GANG };
