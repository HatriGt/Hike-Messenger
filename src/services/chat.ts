import type { ThemeName } from '../themes';
import type { Chat, Contact, Message, Reply, Status } from '../types';
import { session } from './account';
import { api, ApiError } from './api';
import { applyReaction, applySettings, applyTheme, EMPTY_CHAT, live, queueMessage, tellTyping } from './live';

const myId = () => session.get().user?.id ?? '';
const chatWith = (contactId: string) => live.get().chats?.[contactId] ?? EMPTY_CHAT;

export const sendText = (contactId: string, text: string, reply?: Reply | null) => queueMessage(contactId, 'text', text, reply);
export const sendSticker = (contactId: string, sticker: string, reply?: Reply | null) => queueMessage(contactId, 'sticker', sticker, reply);
export const sendGif = (contactId: string, text: string, reply?: Reply | null) => queueMessage(contactId, 'gif', text, reply);
export const sendLocation = (contactId: string, text: string, reply?: Reply | null) => queueMessage(contactId, 'location', text, reply);
export const sendNudge = (contactId: string) => queueMessage(contactId, 'nudge', '');

export const setTyping = (contactId: string, typing: boolean) => tellTyping(contactId, typing);

/** Reactions and themes show at once, and go back if the server refuses. */
export async function setReaction(contactId: string, messageId: string, emoji: string | null) {
  const before = chatWith(contactId).messages.find((m) => m.id === messageId)?.reactions[myId()] ?? null;
  applyReaction(contactId, messageId, myId(), emoji);
  try {
    await api('PUT', `/messages/${encodeURIComponent(messageId)}/reaction`, { emoji });
  } catch (error) {
    applyReaction(contactId, messageId, myId(), before);
    throw error;
  }
}

export async function setTheme(contactId: string, theme: ThemeName) {
  const before = chatWith(contactId).theme;
  applyTheme(contactId, theme);
  try {
    await api('PUT', `/chats/${encodeURIComponent(contactId)}/theme`, { theme });
  } catch (error) {
    applyTheme(contactId, before);
    throw error;
  }
}

/** Mutes or blocks someone. Shows at once, and goes back if the server refuses. */
export async function changeSettings(contactId: string, settings: Partial<Pick<Chat, 'muted' | 'blocked'>>) {
  const { muted, blocked } = chatWith(contactId);
  applySettings(contactId, settings);
  try {
    await api('PUT', `/chats/${encodeURIComponent(contactId)}/settings`, settings);
  } catch (error) {
    applySettings(contactId, { muted, blocked });
    throw error;
  }
}

/** Empties my copy of a chat. The server then tells all of my devices. */
export const deleteChat = (contactId: string) => api('DELETE', `/chats/${encodeURIComponent(contactId)}`);

export const isBlockedError = (error: unknown) => error instanceof ApiError && error.code === 'blocked';

const unreadCounts = new WeakMap<Chat, number>();
/** Chats are never changed in place, so each one is only counted once. */
export function unreadIn(chat: Chat) {
  let count = unreadCounts.get(chat);
  if (count === undefined) {
    const me = myId();
    count = chat.messages.filter((m) => m.uid !== me && m.seq > chat.myRead).length;
    unreadCounts.set(chat, count);
  }
  return count;
}

export const totalUnread = (chats: Record<string, Chat> | null) =>
  Object.values(chats ?? {}).reduce((sum, chat) => sum + unreadIn(chat), 0);

export const statusOf = (message: Message, chat: Chat): Status =>
  message.pending ? 'pending' : message.seq <= chat.read ? 'read' : message.seq <= chat.delivered ? 'delivered' : 'sent';

const unknown = new Map<string, Contact>();
/** Always returns the same object for someone who isn't known, so that views don't redraw. */
export function contactIn(state: { contacts: Record<string, Contact> | null; found: Record<string, Contact> }, id: string) {
  const known = state.contacts?.[id] ?? state.found[id] ?? unknown.get(id);
  if (known) return known;
  const contact: Contact = { id, displayName: 'Hike user', username: '', photoURL: '', lastSeen: null };
  unknown.set(id, contact);
  return contact;
}
