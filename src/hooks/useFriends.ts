import { useMemo } from 'react';
import { live } from '../services/live';

/** Everyone I have a chat of my own with, by name. People I only share a group with aren't among them. */
export function useFriends() {
  const chats = live.use((state) => state.chats);
  const contacts = live.use((state) => state.contacts);
  return useMemo(
    () =>
      Object.entries(chats ?? {})
        .filter(([id, chat]) => !chat.group && !chat.blocked && contacts?.[id]?.username)
        .map(([id]) => contacts![id])
        .sort((a, b) => a.displayName.localeCompare(b.displayName)),
    [chats, contacts]
  );
}
