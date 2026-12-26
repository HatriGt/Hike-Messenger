import type { Contact, Message, ThemeName } from '../types';
import { roomIdFor } from '../utils';
import { session } from './account';
import { api } from './api';
import { applyReaction, applyTheme, EMPTY_ROOM, live, markOnServer, queueMessage, tellTyping } from './live';

const myId = () => session.get().user?.id ?? '';
const roomWith = (contactId: string) => {
  const id = roomIdFor(myId(), contactId);
  return { id, room: live.get().rooms[id] ?? EMPTY_ROOM };
};

export const sendMessage = (text: string, to: Contact) => queueMessage(text, to.id);

/** Only the recipient calls this, so ticks reflect what really happened. */
export const markRead = (messages: Message[]) => markOnServer(messages.map((message) => message.id), true);

export const setTyping = (contactId: string, typing: boolean) => tellTyping(contactId, typing);

/** Reactions and themes show at once, and go back if the server refuses. */
export async function setReaction(contactId: string, messageId: string, emoji: string | null) {
  const { id, room } = roomWith(contactId);
  const before = room.reactions[messageId]?.[myId()] ?? null;
  applyReaction(id, messageId, myId(), emoji);
  try {
    await api('PUT', `/messages/${encodeURIComponent(messageId)}/reaction`, { emoji });
  } catch (error) {
    applyReaction(id, messageId, myId(), before);
    throw error;
  }
}

export async function setTheme(contactId: string, theme: ThemeName) {
  const { id, room } = roomWith(contactId);
  applyTheme(id, theme);
  try {
    await api('PUT', `/chats/${encodeURIComponent(contactId)}/theme`, { theme });
  } catch (error) {
    applyTheme(id, room.theme);
    throw error;
  }
}
