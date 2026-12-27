import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { User } from '../services/account';
import type { Picked } from '../services/files';
import type { live } from '../services/live';
import type { Chat } from '../types';

/**
 * What the app remembers, so that it opens with your chats at once, even without a connection, and still sends what
 * was waiting when it was closed. The server stays the one that knows best: its first answer replaces all of this.
 */
interface SavedSchema extends DBSchema {
  chats: { key: string; value: Chat };
  values: { key: string; value: unknown };
  /** Files on their way out. */
  files: { key: string; value: Picked };
}
type Live = ReturnType<typeof live.get>;

/** Enough to fill a screen. Older ones come from the server. */
const KEEP = 40;

let opened: Promise<IDBPDatabase<SavedSchema>> | null = null;
const database = () =>
  (opened ??= openDB<SavedSchema>('hike', 1, {
    upgrade(db) {
      db.createObjectStore('chats');
      db.createObjectStore('values');
      db.createObjectStore('files');
    },
  }));

export const readUser = async () => ((await (await database()).get('values', 'user')) as User | undefined) ?? null;
export const saveUser = async (user: User) => {
  await (await database()).put('values', user, 'user');
};

export async function readLive(): Promise<Pick<Live, 'contacts' | 'chats' | 'starred'> | null> {
  const db = await database();
  const [contacts, starred, ids, chats] = await Promise.all([db.get('values', 'contacts'), db.get('values', 'starred'), db.getAllKeys('chats'), db.getAll('chats')]);
  if (!contacts) return null;
  return {
    contacts: contacts as Live['contacts'],
    starred: (starred as Live['starred']) ?? new Set(),
    chats: Object.fromEntries(ids.map((id, i) => [id, chats[i]])),
  };
}

const shorten = (chat: Chat): Chat => ({
  ...chat,
  typingAt: 0,
  typingBy: '',
  // Unsent messages are always the last ones.
  messages: chat.messages.slice(-KEEP),
  hasOlder: chat.hasOlder || chat.messages.length > KEEP,
});

/** Writes down every change, a moment later and only the chats it touched. Returns how to stop. */
export function keepLive(store: typeof live) {
  let written: Partial<Live> = {};
  let timer: number | undefined;
  let stopped = false;
  const write = async () => {
    clearTimeout(timer);
    timer = undefined;
    const now = store.get();
    if (stopped || !now.chats) return;
    const before = written;
    written = now;
    const changed = Object.entries(now.chats).filter(([id, chat]) => before.chats?.[id] !== chat);
    const gone = Object.keys(before.chats ?? {}).filter((id) => !now.chats?.[id]);
    if (!changed.length && !gone.length && before.contacts === now.contacts && before.starred === now.starred) return;
    try {
      const change = (await database()).transaction(['chats', 'values'], 'readwrite');
      if (stopped) return;
      const [chats, values] = [change.objectStore('chats'), change.objectStore('values')];
      changed.forEach(([id, chat]) => chats.put(shorten(chat), id));
      gone.forEach((id) => chats.delete(id));
      values.put(now.contacts, 'contacts');
      values.put(now.starred, 'starred');
      await change.done;
    } catch (error) {
      written = {};
      console.warn('Chats could not be saved on this phone:', error);
    }
  };
  const unsubscribe = store.subscribe(() => {
    timer ??= window.setTimeout(write, 400);
  });
  // The phone may close the app any time after this.
  const hide = () => document.visibilityState === 'hidden' && write();
  document.addEventListener('visibilitychange', hide);
  return () => {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
    document.removeEventListener('visibilitychange', hide);
  };
}

export const saveUpload = async (file: Picked) => {
  await (await database()).put('files', file, file.id);
};
export const readUpload = async (id: string) => (await database()).get('files', id);
export const dropUpload = async (id: string) => (await database()).delete('files', id);

/** Leaves nothing of the person who signed out. */
export async function forgetAll() {
  const change = (await database()).transaction(['chats', 'values', 'files'], 'readwrite');
  await Promise.all([change.objectStore('chats').clear(), change.objectStore('values').clear(), change.objectStore('files').clear(), change.done]);
}
