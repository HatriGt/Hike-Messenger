import { read, write } from '../storage';
import { createStore } from './store';

const KEY = 'hike-drafts';

function load(): Record<string, string> {
  try {
    return JSON.parse(read(KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** Unsent words by chat. Kept on this device until they are sent or the person logs out. */
export const drafts = createStore<Record<string, string>>(load());

export function setDraft(contactId: string, text: string) {
  drafts.set({ [contactId]: text });
  write(KEY, JSON.stringify(Object.fromEntries(Object.entries(drafts.get()).filter(([, words]) => words.trim()))));
}

export function clearDrafts() {
  drafts.set(Object.fromEntries(Object.keys(drafts.get()).map((id) => [id, ''])));
  write(KEY, '{}');
}
