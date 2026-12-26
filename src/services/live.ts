import type { Contact, Message, Room, ThemeName } from '../types';
import { roomIdFor } from '../utils';
import { checkSession } from './account';
import { api, isOffline } from './api';
import { createStore } from './store';

const PAGE = 500;
const PENDING = Number.MAX_SAFE_INTEGER;
const SIGNED_OUT = 4401;

export const EMPTY_ROOM: Room = { typing: {}, reactions: {}, theme: 'sky' };

interface LiveState {
  connected: boolean;
  contacts: Contact[] | null;
  /** Newest messages from all chats, oldest first. */
  messages: Message[] | null;
  hasOlder: boolean;
  rooms: Record<string, Room>;
}

const EMPTY: LiveState = { connected: false, contacts: null, messages: null, hasOlder: false, rooms: {} };

export const live = createStore(EMPTY);

interface WireMessage {
  id: string;
  seq: number;
  from: string;
  to: string;
  text: string;
  at: string;
  delivered: boolean;
  read: boolean;
  reactions: Record<string, string>;
}
type WireContact = Omit<Contact, 'lastSeen'> & { lastSeen: string | null };

type LiveEvent =
  | {
      type: 'snapshot';
      contacts: WireContact[];
      messages: WireMessage[];
      hasOlder: boolean;
      themes: { id: string; theme: ThemeName }[];
    }
  | { type: 'message'; message: WireMessage }
  | { type: 'marked'; ids: string[]; read: boolean }
  | { type: 'reaction'; room: string; messageId: string; userId: string; emoji: string | null }
  | { type: 'theme'; room: string; theme: ThemeName }
  | { type: 'typing'; from: string; typing: boolean }
  | { type: 'contact'; contact: WireContact }
  | ({ type: 'timeline' } & TimelineChange)
  | { type: 'pong' };

export interface TimelineChange {
  by: string;
  about: 'post' | 'delete' | 'like' | 'unlike' | 'comment';
}

let me = '';
let socket: WebSocket | null = null;
/** Goes up with every snapshot, so late answers to older questions can be ignored. */
let snapshots = 0;
let retry: number | undefined;
let retries = 0;
let deadline: number | undefined;

interface Unsent {
  message: Message;
  done: () => void;
  failed: (error: unknown) => void;
}
let outbox: Unsent[] = [];
let sending = false;

const incomingListeners = new Set<(message: Message) => void>();
export const onIncoming = (listener: (message: Message) => void) => {
  incomingListeners.add(listener);
  return () => {
    incomingListeners.delete(listener);
  };
};

const timelineListeners = new Set<(change: TimelineChange) => void>();
export const onTimelineChange = (listener: (change: TimelineChange) => void) => {
  timelineListeners.add(listener);
  return () => {
    timelineListeners.delete(listener);
  };
};

const toContact = (contact: WireContact): Contact => ({
  ...contact,
  lastSeen: contact.lastSeen ? new Date(contact.lastSeen) : null,
});

const toMessage = (wire: WireMessage): Message => ({
  id: wire.id,
  seq: wire.seq,
  text: wire.text,
  createdAt: new Date(wire.at),
  uid: wire.from,
  displayName: live.get().contacts?.find((contact) => contact.id === wire.from)?.displayName ?? '',
  recipientUid: wire.to,
  participants: [wire.from, wire.to],
  delivered: wire.delivered,
  read: wire.read,
  pending: false,
});

/** Adds messages, or replaces the copies we have. Ticks only ever go forward. */
function merge(current: Message[], added: Message[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  added.forEach((message) => {
    const old = byId.get(message.id);
    byId.set(message.id, {
      ...message,
      delivered: message.delivered || !!old?.delivered,
      read: message.read || !!old?.read,
    });
  });
  return [...byId.values()].sort((a, b) => a.seq - b.seq);
}

function changeRoom(rooms: Record<string, Room>, id: string, change: (room: Room) => Partial<Room>) {
  const room = rooms[id] ?? EMPTY_ROOM;
  return { ...rooms, [id]: { ...room, ...change(room) } };
}

function withReaction(room: Room, messageId: string, userId: string, emoji: string | null) {
  const reactions = { ...room.reactions[messageId] };
  if (emoji) reactions[userId] = emoji;
  else delete reactions[userId];
  return { reactions: { ...room.reactions, [messageId]: reactions } };
}

function addReactions(rooms: Record<string, Room>, messages: WireMessage[]) {
  const next = { ...rooms };
  messages.forEach((message) => {
    if (!Object.keys(message.reactions).length) return;
    const id = roomIdFor(message.from, message.to);
    const room = next[id] ?? EMPTY_ROOM;
    next[id] = { ...room, reactions: { ...room.reactions, [message.id]: message.reactions } };
  });
  return next;
}

export function applyMarks(ids: string[], read: boolean) {
  const marked = new Set(ids);
  live.set({
    messages:
      live.get().messages?.map((m) => (marked.has(m.id) ? { ...m, delivered: true, read: m.read || read } : m)) ?? null,
  });
}

export const applyReaction = (room: string, messageId: string, userId: string, emoji: string | null) =>
  live.set({ rooms: changeRoom(live.get().rooms, room, (r) => withReaction(r, messageId, userId, emoji)) });

export const applyTheme = (room: string, theme: ThemeName) =>
  live.set({ rooms: changeRoom(live.get().rooms, room, () => ({ theme })) });

/** Announces new messages and tells their senders that they arrived. */
function receive(messages: Message[], announce: boolean) {
  const mine = messages.filter((message) => message.recipientUid === me);
  if (announce) {
    mine.filter((m) => !m.read).forEach((m) => incomingListeners.forEach((listener) => listener(m)));
  }
  const undelivered = mine.filter((message) => !message.delivered).map((message) => message.id);
  if (undelivered.length) {
    markOnServer(undelivered, false).catch((e) => console.error('Could not mark messages as delivered:', e));
  }
}

export async function markOnServer(ids: string[], read: boolean) {
  for (let i = 0; i < ids.length; i += 500) {
    const part = ids.slice(i, i + 500);
    await api('POST', '/messages/mark', { ids: part, read });
    applyMarks(part, read);
  }
}

function handle(event: LiveEvent) {
  const state = live.get();
  switch (event.type) {
    case 'snapshot': {
      snapshots++;
      retries = 0;
      live.set({ contacts: event.contacts.map(toContact) });
      const messages = event.messages.map(toMessage);
      const themes = Object.fromEntries(event.themes.map(({ id, theme }) => [id, { ...EMPTY_ROOM, theme }]));
      const known = new Set(state.messages?.map((message) => message.id));
      const newest = Math.max(0, ...(state.messages ?? []).filter((m) => !m.pending).map((m) => m.seq));
      const arrived = new Set(messages.map((message) => message.id));
      live.set({
        connected: true,
        messages: [...messages, ...outbox.map((item) => item.message).filter((m) => !arrived.has(m.id))],
        hasOlder: event.hasOlder,
        rooms: addReactions(themes, event.messages),
      });
      const fresh = messages.filter((message) => message.seq > newest && !known.has(message.id));
      receive(messages.filter((message) => !fresh.includes(message)), false);
      receive(fresh, state.messages !== null);
      sendOutbox();
      break;
    }
    case 'message': {
      const message = toMessage(event.message);
      const isNew = !state.messages?.some((m) => m.id === message.id);
      live.set({ messages: merge(state.messages ?? [], [message]) });
      if (isNew) receive([message], true);
      break;
    }
    case 'marked':
      applyMarks(event.ids, event.read);
      break;
    case 'reaction':
      applyReaction(event.room, event.messageId, event.userId, event.emoji);
      break;
    case 'theme':
      applyTheme(event.room, event.theme);
      break;
    case 'timeline':
      timelineListeners.forEach((listener) => listener(event));
      break;
    case 'typing':
      live.set({
        rooms: changeRoom(state.rooms, roomIdFor(me, event.from), (room) => ({
          typing: { ...room.typing, [event.from]: event.typing ? Date.now() : 0 },
        })),
      });
      break;
    case 'contact': {
      const contact = toContact(event.contact);
      live.set({ contacts: [...(state.contacts ?? []).filter((c) => c.id !== contact.id), contact] });
    }
  }
}

function open() {
  clearTimeout(retry);
  const count = live.get().messages?.length ?? 0;
  const address = new URL(`/api/live?limit=${Math.min(5000, Math.max(PAGE, count))}`, window.location.href);
  address.protocol = address.protocol.replace('http', 'ws');
  const current = new WebSocket(address);
  socket = current;
  let ready = false;
  expectAnswer(15_000);

  current.onmessage = ({ data }) => {
    if (socket !== current) return;
    clearTimeout(deadline);
    ready = true;
    handle(JSON.parse(data));
  };
  current.onclose = ({ code }) => {
    if (socket !== current) return;
    drop();
    // The browser doesn't say why a connection was refused, so ask whether we are still signed in.
    if (code === SIGNED_OUT || !ready) checkSession();
    // Spread out, so that everyone doesn't come back in the same moment after a restart.
    const wait = Math.min(15_000, 500 * 2 ** retries++) * (0.5 + Math.random() / 2);
    retry = window.setTimeout(open, wait);
  };
}

/** Lets go of the current connection without waiting for it to close properly. */
function drop() {
  clearTimeout(deadline);
  const old = socket;
  socket = null;
  old?.close();
  if (live.get().connected) live.set({ connected: false });
}

function reconnect() {
  drop();
  retries = 0;
  open();
}

/** A connection can die silently, for example when a laptop sleeps. */
function expectAnswer(ms: number) {
  clearTimeout(deadline);
  deadline = window.setTimeout(reconnect, ms);
}

function tell(event: object) {
  if (socket?.readyState !== WebSocket.OPEN) return false;
  socket.send(JSON.stringify(event));
  return true;
}

function ping() {
  const active = document.visibilityState === 'visible';
  if (live.get().connected && tell({ type: 'ping', active })) expectAnswer(5000);
}

export const tellTyping = (to: string, typing: boolean) => tell({ type: 'typing', to, typing });

/** Stays connected until the returned function is called. */
export function connect(uid: string) {
  me = uid;
  retries = 0;
  open();
  const pings = setInterval(ping, 25_000);
  const wake = () => {
    if (document.visibilityState !== 'visible') return;
    if (live.get().connected) ping();
    else reconnect();
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', reconnect);
  window.addEventListener('offline', ping);
  return () => {
    clearInterval(pings);
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', reconnect);
    window.removeEventListener('offline', ping);
    drop();
    clearTimeout(retry);
    outbox.forEach((item) => item.failed(new Error('Signed out')));
    outbox = [];
    snapshots++;
    live.set(EMPTY);
  };
}

export async function loadOlder() {
  const oldest = live.get().messages?.[0];
  if (!oldest || oldest.pending) return;
  const asked = snapshots;
  const page = await api<{ messages: WireMessage[]; hasOlder: boolean }>('GET', `/messages?before=${oldest.seq}`);
  if (asked !== snapshots) return;
  const { messages, rooms } = live.get();
  const older = page.messages.map(toMessage);
  live.set({
    messages: merge(messages ?? [], older),
    hasOlder: page.hasOlder,
    rooms: addReactions(rooms, page.messages),
  });
  receive(older, false);
}

/** Shows the message at once and sends it. If the connection is down, it goes out when it returns. */
export function queueMessage(text: string, to: string) {
  const message: Message = {
    id: crypto.randomUUID(),
    seq: PENDING,
    text,
    createdAt: new Date(),
    uid: me,
    displayName: '',
    recipientUid: to,
    participants: [me, to],
    delivered: false,
    read: false,
    pending: true,
  };
  live.set({ messages: [...(live.get().messages ?? []), message] });
  return new Promise<void>((done, failed) => {
    outbox.push({ message, done, failed });
    sendOutbox();
  });
}

/** One at a time, so messages arrive in the order they were written. */
async function sendOutbox() {
  if (sending) return;
  sending = true;
  while (outbox.length) {
    const item = outbox[0];
    const { id, recipientUid: to, text } = item.message;
    try {
      const saved = await api<WireMessage>('POST', '/messages', { id, to, text });
      if (outbox[0] !== item) continue;
      outbox.shift();
      live.set({ messages: merge(live.get().messages ?? [], [toMessage(saved)]) });
      item.done();
    } catch (error) {
      if (outbox[0] !== item) continue;
      if (isOffline(error)) {
        setTimeout(sendOutbox, 3000);
        break;
      }
      outbox.shift();
      live.set({ messages: live.get().messages?.filter((message) => message.id !== id) ?? null });
      item.failed(error);
    }
  }
  sending = false;
}
