import { isApp, SERVER } from '../phone/is';
import { keys } from '../phone/keys';
import { keepLive, readLive } from '../phone/saved';
import type { Chat, Contact, Group, Message, MessageKind, Reply, SentFile } from '../types';
import { checkSession } from './account';
import { api, isOffline } from './api';
import { resumeUpload } from './files';
import { play } from './sounds';
import { createStore } from './store';

const PENDING = Number.MAX_SAFE_INTEGER;
const SIGNED_OUT = 4401;

export const EMPTY_CHAT: Chat = { messages: [], hasOlder: false, theme: 'sky', muted: false, blocked: false, pinned: null, archived: false, flagged: false, group: null, myRead: 0, delivered: 0, read: 0, typingAt: 0, typingBy: '' };

interface LiveState {
  connected: boolean;
  /** People by id, and groups by theirs. */
  contacts: Record<string, Contact> | null;
  /** Chats by the other person's id, or the group's. A change to one leaves the others untouched, so only its own views redraw. */
  chats: Record<string, Chat> | null;
  /** People found by searching, until a first message makes them contacts. */
  found: Record<string, Contact>;
  /** The ids of messages I starred. */
  starred: ReadonlySet<string>;
}

const EMPTY: LiveState = { connected: false, contacts: null, chats: null, found: {}, starred: new Set() };

export const live = createStore(EMPTY);

export interface WireMessage {
  id: string;
  seq: number;
  from: string;
  kind: MessageKind;
  text: string;
  at: string;
  edited: boolean;
  forwarded: boolean;
  reactions: Record<string, string>;
  file: SentFile | null;
  reply: (Omit<Reply, 'uid'> & { from: string }) | null;
}
type WireContact = Omit<Contact, 'lastSeen'> & { lastSeen: string | null };
type WireChat = Omit<Chat, 'messages' | 'typingAt' | 'typingBy'> & { contact: string; myDelivered: number; messages: WireMessage[] };

/** The chat that an event is about: both people in it, or a group. */
type Between = { between: string[] } | { chat: string };
/** A call that is ringing or going on. */
export interface CallInfo {
  id: string;
  /** The chat it belongs to: the other person, or the group. */
  chat: string;
  video: boolean;
  from: string;
  at: number;
  /** Who is in it, and whose phones are still ringing. */
  people: string[];
  ringing: string[];
}
export type CallOver = 'ended' | 'declined' | 'missed' | 'busy' | 'unavailable' | 'full' | 'elsewhere' | 'ongoing';
export type CallEvent =
  | { type: 'call'; call: CallInfo }
  | { type: 'call-joined'; id: string; people: string[]; ice: RTCIceServer[]; again?: boolean }
  | { type: 'call-signal'; id: string; from: string; data: Record<string, unknown> }
  | { type: 'call-over'; id: string; reason: CallOver; join?: string }
  /** People I tried to bring into my call who are talking to someone else. */
  | { type: 'call-added'; id: string; busy: string[] }
  /** Everything that is going on, each time the connection comes back. */
  | { type: 'calls'; calls: CallInfo[] }
  | { type: 'signed-out' };

type LiveEvent =
  | CallEvent
  | { type: 'snapshot'; contacts: WireContact[]; chats: WireChat[]; starred: string[]; calls?: CallInfo[] }
  | ({ type: 'message'; message: WireMessage } & Between)
  | ({ type: 'seen'; by: string; delivered: number; read: number } & Between)
  | ({ type: 'reaction'; messageId: string; by: string; emoji: string | null } & Between)
  | ({ type: 'theme'; theme: Chat['theme'] } & Between)
  | ({ type: 'settings' } & Pick<Chat, 'muted' | 'blocked' | 'pinned' | 'archived' | 'flagged'> & Between)
  | ({ type: 'changed'; message: WireMessage } & Between)
  | ({ type: 'hidden'; messageId: string } & Between)
  | { type: 'star'; messageId: string; starred: boolean }
  | { type: 'group'; chat: string; group: Group; people: WireContact[] }
  | { type: 'gone'; chat: string }
  | ({ type: 'cleared'; seq: number } & Between)
  | { type: 'typing'; from: string; typing: boolean; chat?: string }
  | { type: 'contact'; contact: WireContact }
  | ({ type: 'timeline' } & TimelineChange)
  | { type: 'pong' };

export interface TimelineChange {
  by: string;
  about: 'post' | 'delete' | 'like' | 'unlike' | 'comment' | 'view' | 'person';
}

let me = '';
let socket: WebSocket | null = null;
/** Goes up with every snapshot, so late answers to older questions can be ignored. */
let snapshots = 0;
/** What a phone remembers may be old. Only after the first snapshot is the difference news. */
let synced = false;
let retry: number | undefined;
let retries = 0;
let deadline: number | undefined;

interface Unsent {
  to: string;
  message: Message;
  done: () => void;
  failed: (error: unknown) => void;
}
let outbox: Unsent[] = [];
let sending = false;

type Listener = (message: Message, contactId: string) => void;
const incomingListeners = new Set<Listener>();
/** Calls the listener for each new message from someone else. */
export const onIncoming = (listener: Listener) => {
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

const callListeners = new Set<(event: CallEvent) => void>();
export const onCallEvent = (listener: (event: CallEvent) => void) => {
  callListeners.add(listener);
  return () => {
    callListeners.delete(listener);
  };
};
const tellCalls = (event: CallEvent) => callListeners.forEach((listener) => listener(event));

const toContact = (contact: WireContact): Contact => ({
  ...contact,
  lastSeen: contact.lastSeen ? new Date(contact.lastSeen) : null,
});

/** Groups are listed among the people, so that everything that shows a name and a picture can show them too. */
const groupContact = (id: string, { name, photoURL }: Group): Contact => ({ id, displayName: name, photoURL, username: '', about: '', lastSeen: null });

/** A message in a group has arrived, or was read, once that is true for everyone else. */
const groupTicks = ({ members }: Group) => {
  const others = members.filter(({ id }) => id !== me);
  const least = (key: 'delivered' | 'read') => (others.length ? Math.min(...others.map((member) => member[key])) : 0);
  return { delivered: least('delivered'), read: least('read') };
};

export const toMessage = (wire: WireMessage): Message => ({
  id: wire.id,
  seq: wire.seq,
  kind: wire.kind,
  text: wire.text,
  createdAt: new Date(wire.at),
  edited: wire.edited,
  forwarded: wire.forwarded,
  uid: wire.from,
  reactions: wire.reactions,
  reply: wire.reply && { id: wire.reply.id, uid: wire.reply.from, kind: wire.reply.kind, text: wire.reply.text, file: wire.reply.file },
  file: wire.file,
  pending: false,
});

/** Adds messages, or replaces the copies we have. */
function merge(current: Message[], added: Message[]) {
  const last = current[current.length - 1];
  const first = added[0];
  // Almost every message simply goes at the end.
  if (added.length === 1 && (!last || last.seq < first.seq) && !current.some((m) => m.id === first.id)) return [...current, first];
  const byId = new Map(current.map((message) => [message.id, message]));
  added.forEach((message) => byId.set(message.id, message));
  return [...byId.values()].sort((a, b) => a.seq - b.seq);
}

const newestSeq = (messages: Message[]) => messages.reduce((newest, m) => (m.pending ? newest : Math.max(newest, m.seq)), 0);

function changeChat(contactId: string, change: (chat: Chat) => Partial<Chat>) {
  const chats = live.get().chats ?? {};
  const chat = chats[contactId] ?? EMPTY_CHAT;
  live.set({ chats: { ...chats, [contactId]: { ...chat, ...change(chat) } } });
}

export const applyReaction = (contactId: string, messageId: string, by: string, emoji: string | null) =>
  changeChat(contactId, (chat) => ({
    messages: chat.messages.map((message) => {
      if (message.id !== messageId) return message;
      const reactions = { ...message.reactions };
      if (emoji) reactions[by] = emoji;
      else delete reactions[by];
      return { ...message, reactions };
    }),
  }));

export const applyTheme = (contactId: string, theme: Chat['theme']) => changeChat(contactId, () => ({ theme }));

export const applySettings = (contactId: string, settings: Partial<Pick<Chat, 'muted' | 'blocked' | 'pinned' | 'archived' | 'flagged'>>) => changeChat(contactId, () => settings);

/** Forgets everything up to a message. Anything still being sent stays. */
export const applyCleared = (contactId: string, seq: number) =>
  changeChat(contactId, (chat) => ({ messages: chat.messages.filter((m) => m.seq > seq), hasOlder: false }));

/** A message was changed or taken back. Answers that quote it change along. */
const applyChanged = (contactId: string, message: Message) =>
  changeChat(contactId, (chat) => ({
    messages: chat.messages.map((m) => {
      if (m.id === message.id) return message;
      return m.reply?.id === message.id ? { ...m, reply: { ...m.reply, kind: message.kind, text: message.text, file: message.file } } : m;
    }),
  }));

export function applyStar(messageId: string, starred: boolean) {
  const next = new Set(live.get().starred);
  if (starred) next.add(messageId);
  else next.delete(messageId);
  live.set({ starred: next });
}

/** Positions waiting to be reported. A burst of messages becomes one request. */
const unreported = new Map<string, { delivered: number; read: number }>();

/** Tells the sender that everything up to a message has arrived, or has been read. */
export function reportSeen(contactId: string, seq: number, read: boolean) {
  const waiting = unreported.get(contactId) ?? { delivered: 0, read: 0 };
  if (!unreported.size) setTimeout(sendReports, 40);
  unreported.set(contactId, {
    delivered: Math.max(waiting.delivered, seq),
    read: read ? Math.max(waiting.read, seq) : waiting.read,
  });
  if (read) changeChat(contactId, (chat) => ({ myRead: Math.max(chat.myRead, seq), flagged: false }));
}

function sendReports() {
  const reports = [...unreported];
  unreported.clear();
  reports.forEach(([contactId, { delivered, read }]) => {
    const tellServer = (seq: number, isRead: boolean) =>
      // If this fails, the next snapshot shows the old position and it is reported again.
      api('POST', `/chats/${encodeURIComponent(contactId)}/seen`, { seq, read: isRead }).catch(() => undefined);
    if (read) tellServer(read, true);
    if (delivered > read) tellServer(delivered, false);
  });
}

function announce(messages: [Message, string][]) {
  messages.forEach(([message, contactId]) => message.kind !== 'system' && incomingListeners.forEach((listener) => listener(message, contactId)));
}

function handleSnapshot(wire: { contacts: WireContact[]; chats: WireChat[]; starred: string[]; calls?: CallInfo[] }) {
  snapshots++;
  retries = 0;
  const before = live.get().chats;
  const chats: Record<string, Chat> = {};
  const fresh: [Message, string][] = [];
  const contacts = Object.fromEntries(wire.contacts.map((contact) => [contact.id, toContact(contact)]));
  const arrived: [string, number][] = [];
  wire.chats.forEach(({ contact, myDelivered, messages, ...rest }) => {
    const old = before?.[contact];
    const page = messages.map(toMessage);
    const known = newestSeq(old?.messages ?? []);
    // Keep older pages that were already loaded, unless there is now a gap between them and this one.
    const joins = synced && old && page.length > 0 && page[0].seq <= known;
    const kept = joins ? old.messages : (old?.messages.filter((m) => m.pending) ?? []);
    chats[contact] = {
      ...rest,
      ...(rest.group && groupTicks(rest.group)),
      typingAt: 0,
      typingBy: '',
      messages: merge(kept, page),
      hasOlder: joins && old.messages[0].seq < page[0].seq ? old.hasOlder : rest.hasOlder,
    };
    if (rest.group) contacts[contact] = groupContact(contact, rest.group);
    const theirs = page.filter((m) => m.uid !== me);
    if (before && synced) fresh.push(...theirs.filter((m) => m.seq > known && m.seq > rest.myRead).map((m): [Message, string] => [m, contact]));
    const newest = newestSeq(theirs);
    if (newest > myDelivered) arrived.push([contact, newest]);
  });
  // A first message that is still waiting to be sent has no chat on the server yet.
  Object.entries(before ?? {}).forEach(([to, chat]) => {
    if (!chats[to] && chat.messages.some((m) => m.pending)) chats[to] = chat;
  });
  live.set({
    connected: true,
    contacts,
    chats,
    starred: new Set(wire.starred),
  });
  synced = true;
  arrived.forEach(([contact, seq]) => reportSeen(contact, seq, false));
  tellCalls({ type: 'calls', calls: wire.calls ?? [] });
  announce(fresh);
  sendOutbox();
}

function handle(event: LiveEvent) {
  const other = 'between' in event ? (event.between.find((id) => id !== me) ?? '') : 'chat' in event ? (event.chat ?? '') : '';
  switch (event.type) {
    case 'snapshot':
      handleSnapshot(event);
      break;
    case 'message': {
      const message = toMessage(event.message);
      const isNew = !live.get().chats?.[other]?.messages.some((m) => m.id === message.id);
      const mine = message.uid === me;
      changeChat(other, (chat) => ({ messages: merge(chat.messages, [message]), typingAt: mine ? chat.typingAt : 0 }));
      if (!isNew || mine) break;
      reportSeen(other, message.seq, false);
      announce([[message, other]]);
      break;
    }
    case 'seen':
      changeChat(other, ({ group: before }) => {
        if (event.by === me) return { myRead: event.read, flagged: false };
        const { by, delivered, read } = event;
        if (!before) return { delivered, read };
        const group = { ...before, members: before.members.map((member) => (member.id === by ? { ...member, delivered, read } : member)) };
        return { group, ...groupTicks(group) };
      });
      break;
    case 'reaction':
      applyReaction(other, event.messageId, event.by, event.emoji);
      break;
    case 'theme':
      applyTheme(other, event.theme);
      break;
    case 'settings':
      applySettings(other, { muted: event.muted, blocked: event.blocked, pinned: event.pinned, archived: event.archived, flagged: event.flagged });
      break;
    case 'changed':
      applyChanged(other, toMessage(event.message));
      if (event.message.kind === 'deleted') applyStar(event.message.id, false);
      break;
    case 'hidden':
      forget(other, event.messageId);
      applyStar(event.messageId, false);
      break;
    case 'star':
      applyStar(event.messageId, event.starred);
      break;
    case 'group': {
      const { contacts } = live.get();
      const people = Object.fromEntries(event.people.filter(({ id }) => !contacts?.[id]).map((person) => [person.id, toContact(person)]));
      live.set({ contacts: { ...contacts, ...people, [other]: groupContact(other, event.group) } });
      changeChat(other, () => ({ group: event.group, ...groupTicks(event.group) }));
      break;
    }
    case 'gone': {
      const chats = { ...live.get().chats };
      delete chats[other];
      live.set({ chats });
      break;
    }
    case 'cleared':
      applyCleared(other, event.seq);
      break;
    case 'timeline':
      timelineListeners.forEach((listener) => listener(event));
      break;
    case 'call':
    case 'call-joined':
    case 'call-signal':
    case 'call-over':
    case 'call-added':
      tellCalls(event);
      break;
    case 'typing':
      // Anyone can send this, so ignore people there is no chat with.
      if (live.get().chats?.[other || event.from]) changeChat(other || event.from, () => ({ typingAt: event.typing ? Date.now() : 0, typingBy: event.from }));
      break;
    case 'contact': {
      const before = live.get().contacts?.[event.contact.id];
      live.set({ contacts: { ...live.get().contacts, [event.contact.id]: toContact(event.contact) } });
      // Posts and stories carry their author's name and picture.
      if (before && (before.photoURL !== event.contact.photoURL || before.displayName !== event.contact.displayName)) {
        timelineListeners.forEach((listener) => listener({ by: event.contact.id, about: 'person' }));
      }
    }
  }
}

function open() {
  clearTimeout(retry);
  const address = new URL('/api/live', SERVER || window.location.href);
  address.protocol = address.protocol.replace('http', 'ws');
  // Browsers don't let a page add headers here, so the apps send their token the only way there is.
  const current = new WebSocket(address, isApp ? ['hike', keys.token] : []);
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
/** Says something about a call. False if there is no connection to say it over. */
export const tellCall = (event: { type: `call-${string}`; id: string } & Record<string, unknown>) => tell(event);

/** Stays connected until the returned function is called. */
export function connect(uid: string) {
  me = uid;
  retries = 0;
  synced = false;
  let left = false;
  let stopKeeping = () => {};
  if (isApp) {
    recall()
      .catch((error) => console.warn('Nothing was read from this phone:', error))
      .then(() => {
        if (left) return;
        stopKeeping = keepLive(live);
        open();
      });
  } else open();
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
    left = true;
    stopKeeping();
    clearInterval(pings);
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', reconnect);
    window.removeEventListener('offline', ping);
    drop();
    clearTimeout(retry);
    outbox.forEach((item) => item.failed(new Error('Signed out')));
    outbox = [];
    unreported.clear();
    snapshots++;
    tellCalls({ type: 'signed-out' });
    live.set(EMPTY);
  };
}

/** Shows the chats this phone remembers, and sends what was still waiting. */
async function recall() {
  const uid = me;
  const saved = await readLive();
  if (!saved || uid !== me || live.get().chats) return;
  live.set(saved);
  const waiting = Object.entries(saved.chats ?? {}).flatMap(([to, chat]) => chat.messages.filter((m) => m.pending).map((message) => ({ to, message })));
  waiting.sort((a, b) => a.message.createdAt.getTime() - b.message.createdAt.getTime());
  for (const { to, message } of waiting) {
    const upload = message.file && (await resumeUpload(message.file.id));
    dispatch(to, message, upload ?? undefined).catch((error) => console.warn('A message was not sent:', error));
  }
}

/** Loads one more page of a chat's older messages. */
export async function loadOlder(contactId: string) {
  const oldest = live.get().chats?.[contactId]?.messages[0];
  if (!oldest || oldest.pending) return;
  const asked = snapshots;
  const page = await api<{ messages: WireMessage[]; hasOlder: boolean }>(
    'GET',
    `/chats/${encodeURIComponent(contactId)}/messages?before=${oldest.seq}`
  );
  if (asked !== snapshots) return;
  changeChat(contactId, (chat) => ({ messages: merge(chat.messages, page.messages.map(toMessage)), hasOlder: page.hasOlder }));
}

export const searchMessages = async (contactId: string, words: string) =>
  (await api<WireMessage[]>('GET', `/chats/${encodeURIComponent(contactId)}/search?q=${encodeURIComponent(words)}`)).map(toMessage);

const forget = (to: string, id: string) => {
  if (live.get().chats) changeChat(to, (chat) => ({ messages: chat.messages.filter((message) => message.id !== id) }));
};

/** Shows the message at once and sends it. If the connection is down, it goes out when it returns. */
export function queueMessage(to: string, kind: MessageKind, text: string, reply: Reply | null = null, attached?: { file: SentFile | null; upload?: () => Promise<unknown>; forwarded?: boolean }) {
  const message: Message = {
    id: crypto.randomUUID(),
    seq: PENDING,
    kind,
    text,
    createdAt: new Date(),
    edited: false,
    forwarded: !!attached?.forwarded,
    uid: me,
    reactions: {},
    reply,
    file: attached?.file ?? null,
    pending: true,
  };
  changeChat(to, (chat) => ({ messages: [...chat.messages, message] }));
  play('sent');
  return dispatch(to, message, attached?.upload);
}

function dispatch(to: string, message: Message, upload?: () => Promise<unknown>) {
  return new Promise<void>((done, failed) => {
    const send = () => {
      outbox.push({ to, message, done, failed });
      sendOutbox();
    };
    if (!upload) return send();
    // Other messages may go ahead while this one's file is on its way.
    upload().then(send, (error) => {
      forget(to, message.id);
      failed(error);
    });
  });
}

/** One at a time, so messages arrive in the order they were written. */
async function sendOutbox() {
  if (sending) return;
  sending = true;
  while (outbox.length) {
    const item = outbox[0];
    const { to, message } = item;
    const { id, kind, text, reply, file, forwarded } = message;
    try {
      const saved = await api<WireMessage>('POST', '/messages', { id, to, kind, text, replyTo: reply?.id, fileId: file?.id, forwarded });
      if (outbox[0] !== item) continue;
      outbox.shift();
      changeChat(to, (chat) => ({ messages: merge(chat.messages, [toMessage(saved)]) }));
      item.done();
    } catch (error) {
      if (outbox[0] !== item) continue;
      if (isOffline(error)) {
        setTimeout(sendOutbox, 3000);
        break;
      }
      outbox.shift();
      forget(to, id);
      item.failed(error);
    }
  }
  sending = false;
}
