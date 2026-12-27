import type { ThemeName } from '../themes';
import type { Chat, ChatSettings, Contact, Message, Reply, Status } from '../types';
import { session } from './account';
import { api, ApiError } from './api';
import { applyReaction, applySettings, applyStar, applyTheme, EMPTY_CHAT, live, queueMessage, tellTyping, toMessage, type WireMessage } from './live';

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

/** Mutes, blocks, pins or archives a chat. Shows at once, and goes back if the server refuses. */
export async function changeSettings(contactId: string, { pinned, ...settings }: Partial<ChatSettings>) {
  const before = chatWith(contactId);
  const { muted, blocked, archived, flagged } = before;
  applySettings(contactId, { ...settings, ...(pinned !== undefined && { pinned: pinned ? new Date().toISOString() : null }) });
  try {
    await api('PUT', `/chats/${encodeURIComponent(contactId)}/settings`, { ...settings, pinned });
  } catch (error) {
    applySettings(contactId, { muted, blocked, archived, flagged, pinned: before.pinned });
    throw error;
  }
}

/** Messages can be changed for an hour, and taken back for two days. The server decides. These hide what it would refuse. */
const HOUR = 3_600_000;
export const canEdit = (message: Message) => message.kind === 'text' && message.uid === myId() && Date.now() - message.createdAt.getTime() < HOUR;
export function canTakeBack(message: Message, chat: Chat) {
  if (message.kind === 'deleted' || message.kind === 'system' || chat.blocked) return false;
  return (message.uid === myId() || isAdmin(chat)) && Date.now() - message.createdAt.getTime() < 48 * HOUR;
}
export const isAdmin = (chat: Chat) => !!chat.group?.members.some(({ id, admin }) => admin && id === myId());

export const editMessage = (id: string, text: string) => api('PUT', `/messages/${encodeURIComponent(id)}`, { text });
export const deleteMessage = (id: string, everyone: boolean) => api('DELETE', `/messages/${encodeURIComponent(id)}?everyone=${everyone}`);

export async function setStar(id: string, starred: boolean) {
  applyStar(id, starred);
  try {
    await api('PUT', `/messages/${encodeURIComponent(id)}/star`, { starred });
  } catch (error) {
    applyStar(id, !starred);
    throw error;
  }
}

export const canForward = ({ kind, pending }: Message) => !pending && !['nudge', 'system', 'deleted'].includes(kind);
/** Sends messages on, in the order they were written. Files don't have to be uploaded again. */
export const forward = (contactIds: string[], messages: Message[]) =>
  Promise.all(contactIds.flatMap((to) => messages.map(({ kind, text, file }) => queueMessage(to, kind, text, null, { file, forwarded: true }))));

/** A message found outside its chat. */
export type FoundMessage = Message & { contactId: string };
type WireFound = WireMessage & { contact: string };
const toFound = (wire: WireFound): FoundMessage => ({ ...toMessage(wire), contactId: wire.contact });

export const searchEverywhere = async (words: string) => (await api<WireFound[]>('GET', `/search?q=${encodeURIComponent(words)}`)).map(toFound);
export async function listStars(before?: number) {
  const page = await api<{ messages: WireFound[]; hasOlder: boolean }>('GET', `/stars${before ? `?before=${before}` : ''}`);
  return { messages: page.messages.map(toFound), hasOlder: page.hasOlder };
}

/** Empties my copy of a chat. The server then tells all of my devices. */
export const deleteChat = (contactId: string) => api('DELETE', `/chats/${encodeURIComponent(contactId)}`);

export const isBlockedError = (error: unknown) => error instanceof ApiError && error.code === 'blocked';

/** A call I didn't take is news, unlike the other lines about what happened in a chat. */
const isMissedCall = ({ kind, text }: Message) => kind === 'system' && text.startsWith('{"did":"call"') && !(JSON.parse(text) as { who?: string[] }).who?.includes(myId());

const unreadCounts = new WeakMap<Chat, number>();
/** Chats are never changed in place, so each one is only counted once. */
export function unreadIn(chat: Chat) {
  let count = unreadCounts.get(chat);
  if (count === undefined) {
    const me = myId();
    count = chat.messages.filter((m) => m.uid !== me && (m.kind !== 'system' || isMissedCall(m)) && m.seq > chat.myRead).length;
    unreadCounts.set(chat, count);
  }
  return count;
}

/** Archived chats stay out of the way. A chat marked by hand counts as one. */
export const totalUnread = (chats: Record<string, Chat> | null) =>
  Object.values(chats ?? {}).reduce((sum, chat) => sum + (chat.archived ? 0 : unreadIn(chat) || Number(chat.flagged)), 0);

export const totalBlocked = (chats: Record<string, Chat> | null) => Object.values(chats ?? {}).filter(({ blocked }) => blocked).length;

export const statusOf = (message: Message, chat: Chat): Status =>
  message.pending ? 'pending' : message.seq <= chat.read ? 'read' : message.seq <= chat.delivered ? 'delivered' : 'sent';

const unknown = new Map<string, Contact>();
/** Always returns the same object for someone who isn't known, so that views don't redraw. */
export function contactIn(state: { contacts: Record<string, Contact> | null; found: Record<string, Contact> }, id: string) {
  const known = state.contacts?.[id] ?? state.found[id] ?? unknown.get(id);
  if (known) return known;
  const contact: Contact = { id, displayName: 'Hike user', username: '', photoURL: '', about: '', lastSeen: null };
  unknown.set(id, contact);
  return contact;
}

/** What to call someone in a line of text. */
export const nameOf = (id: string) => (id === myId() ? 'You' : contactIn(live.get(), id).displayName);
export const firstNameOf = (id: string) => nameOf(id).split(' ')[0];

/** The line a group shows when something about it changed. */
export function whatHappened(text: string, by: string) {
  const { did, who = [], name = '' } = JSON.parse(text) as { did: string; who?: string[]; name?: string };
  const actor = nameOf(by);
  const me = myId();
  const people = who.map((id) => (id === me ? 'you' : nameOf(id))).join(', ');
  if (did === 'create') return `${actor} made the group “${name}”`;
  if (did === 'add') return `${actor} added ${people}`;
  if (did === 'remove') return `${actor} removed ${people}`;
  if (did === 'leave') return `${actor} left`;
  if (did === 'name') return `${actor} named the group “${name}”`;
  if (did === 'photo') return `${actor} changed the group picture`;
  if (did === 'admin') return `${actor} made ${people} an admin`;
  if (did === 'call') {
    const { video, seconds = 0 } = JSON.parse(text) as { video?: boolean; seconds?: number };
    const kind = video ? 'video call' : 'voice call';
    if (!seconds) return by === me ? `${video ? 'Video' : 'Voice'} call, no answer` : `Missed ${kind}`;
    return `${video ? 'Video' : 'Voice'} call, ${seconds < 60 ? `${seconds} sec` : seconds < 3600 ? `${Math.round(seconds / 60)} min` : `${Math.floor(seconds / 3600)} hr ${Math.round((seconds % 3600) / 60)} min`}`;
  }
  return `${actor} changed the group`;
}
