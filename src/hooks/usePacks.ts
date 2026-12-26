import { createStore } from '../services/store';
import { PACKS } from '../stickers';
import { read, write } from './usePreferences';

const saved = read('hike-packs');
const store = createStore({ ids: saved === null ? PACKS.filter((pack) => pack.starter).map((pack) => pack.id) : saved.split(',') });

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
