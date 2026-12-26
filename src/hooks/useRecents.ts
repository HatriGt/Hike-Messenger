import { createStore } from '../services/store';
import { isSticker, type StickerId } from '../stickers';
import { read, write } from './usePreferences';

/** What was used last on this device, newest first. None of these ever contain a comma. */
const KEYS = { emoji: 'hike-recent-emoji', gifs: 'hike-recent-gifs', stickers: 'hike-recent' } as const;
const MOST = { emoji: 24, gifs: 12, stickers: 12 };

interface Recents {
  emoji: string[];
  /** The text of a GIF message: its address and size. */
  gifs: string[];
  stickers: StickerId[];
}
const load = (key: string) => read(key)?.split(',').filter(Boolean) ?? [];
const store = createStore<Recents>({
  emoji: load(KEYS.emoji),
  gifs: load(KEYS.gifs),
  stickers: load(KEYS.stickers).filter(isSticker),
});

export const useRecents = () => store.use((state) => state);

export function remember<K extends keyof Recents>(kind: K, item: Recents[K][number]) {
  if (item.includes(',')) return;
  const list = [item, ...store.get()[kind].filter((other) => other !== item)].slice(0, MOST[kind]);
  write(KEYS[kind], list.join());
  store.set({ [kind]: list } as Partial<Recents>);
}
