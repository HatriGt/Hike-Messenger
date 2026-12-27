import { createStore } from '../services/store';
import { PACKS } from '../stickers';
import { read, write } from '../storage';

const starters = PACKS.filter((pack) => pack.starter).map((pack) => pack.id);
const saved = read('hike-packs')?.split(',').filter((id) => PACKS.some((pack) => pack.id === id));
/** Packs this device has been offered. New starter packs are added once, and stay away if they are removed. */
const offered = read('hike-packs-offered')?.split(',') ?? (saved ? ['everyday', 'moods'] : []);
const store = createStore({
  ids: [...new Set([...starters.filter((id) => !offered.includes(id)), ...(saved ?? [])])],
});
if (starters.some((id) => !offered.includes(id))) {
  write('hike-packs', store.get().ids.join());
  write('hike-packs-offered', starters.join());
}

/** The sticker packs shown in chats on this device. */
export function usePacks() {
  const ids = store.use((state) => state.ids);
  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((other) => other !== id) : [id, ...ids];
    write('hike-packs', next.join());
    store.set({ ids: next });
  };
  return { added: ids, toggle };
}
