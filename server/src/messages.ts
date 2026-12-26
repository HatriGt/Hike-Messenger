import type { PoolClient } from 'pg';
import { inTransaction, type Db } from './db.ts';

/** What people can send. */
export const KINDS = ['text', 'sticker', 'nudge', 'gif', 'photo', 'video', 'file', 'voice', 'location'] as const;
/** "system" says what happened in a group, "deleted" is what is left of a message that was taken back. */
export type Kind = (typeof KINDS)[number] | 'system' | 'deleted';

/** How many of a chat's messages come with the first snapshot, and with each older page. */
const PAGE = 40;
/** Unread messages are all sent along, up to where the app stops counting. */
const MOST_UNREAD = 100;

/** What the app needs to show a file before it is opened. */
interface SentFile {
  id: string;
  name: string;
  size: number;
  width: number | null;
  height: number | null;
  seconds: number | null;
}

/** Enough of an answered message to quote it. */
interface Reply {
  id: string;
  from: string;
  kind: Kind;
  text: string;
  file: SentFile | null;
}

export interface MessageRow {
  id: string;
  seq: string;
  chat_id: string;
  sender_id: string;
  kind: Kind;
  text: string;
  created_at: Date;
  edited_at: Date | null;
  forwarded: boolean;
  reactions?: Record<string, string> | null;
  reply?: Reply | null;
  file_id: string | null;
  file?: SentFile | null;
}

export const toMessage = (row: MessageRow) => ({
  id: row.id,
  seq: Number(row.seq),
  from: row.sender_id,
  kind: row.kind,
  text: row.text,
  at: row.created_at,
  edited: !!row.edited_at,
  forwarded: row.forwarded,
  reactions: row.reactions ?? {},
  reply: row.reply ?? null,
  file: row.file ?? null,
});
type WireMessage = ReturnType<typeof toMessage>;

const fileOf = (id: string) =>
  `(select json_build_object('id', id, 'name', name, 'size', size, 'width', width, 'height', height, 'seconds', seconds) from files where id = ${id})`;

export const EXTRAS = `(select json_object_agg(user_id, emoji) from reactions where message_id = m.id) as reactions,
  (select json_build_object('id', r.id, 'from', r.sender_id, 'kind', r.kind, 'text', left(r.text, 200), 'file', ${fileOf('r.file_id')}) from messages r where r.id = m.reply_to) as reply,
  ${fileOf('m.file_id')} as file`;

/** Same id for both people, whoever asks. */
export const chatIdFor = (a: string, b: string) => [a, b].sort().join('_');

/** People see each other by id, groups by their own. */
export const isGroup = (key: string) => key.startsWith('g-');
/** The chat that a person means by someone's id, or by a group's. */
export const chatIdOf = (me: string, key: string) => (isGroup(key) ? key : chatIdFor(me, key));

const notHidden = (person: string) => `not exists (select 1 from hidden_messages where message_id = m.id and user_id = ${person})`;
/** What person $2 may see of chat $1: nothing unless they are in it, and not what they have deleted. */
const KEPT = `seq > (select cleared_seq from chat_members where chat_id = $1 and user_id = $2 and left_at is null) and ${notHidden('$2')}`;

/** Everyone in a chat, and how an event tells them which one it is about. Null if this person isn't in the group. */
export async function audience(db: Db, me: string, key: string) {
  if (!isGroup(key)) return { people: [me, key], about: { between: [me, key] } };
  const { rows } = await db.query<{ id: string }>('select user_id as id from chat_members where chat_id = $1 and left_at is null', [key]);
  const people = rows.map((row) => row.id);
  return people.includes(me) ? { people, about: { chat: key } } : null;
}

/** A message in one of this person's chats, and who else can see it. */
export async function openMessage(db: Db, id: string, me: string) {
  const { rows } = await db.query<{ id: string; chat_id: string; sender_id: string; kind: Kind; created_at: Date; admin: boolean; people: string[]; blocked: boolean }>(
    `select m.id, m.chat_id, m.sender_id, m.kind, m.created_at, mine.admin,
       (select array_agg(user_id) from chat_members where chat_id = m.chat_id and left_at is null) as people,
       (select bool_or(blocked) from chat_members where chat_id = m.chat_id) as blocked
     from messages m join chat_members mine on mine.chat_id = m.chat_id and mine.user_id = $2 and mine.left_at is null and m.seq > mine.cleared_seq
     where m.id = $1`,
    [id, me]
  );
  const row = rows[0];
  return row && { ...row, about: isGroup(row.chat_id) ? { chat: row.chat_id } : { between: row.people } };
}

export async function readMessage(db: Db, id: string) {
  const { rows } = await db.query<MessageRow>(`select m.*, ${EXTRAS} from messages m where id = $1`, [id]);
  return toMessage(rows[0]);
}

interface ChatRow {
  id: string;
  name: string | null;
  photo_url: string;
  theme: string;
  muted: boolean;
  blocked: boolean;
  pinned: Date | null;
  archived: boolean;
  flagged: boolean;
  my_delivered: string;
  my_read: string;
  first_seq: string | null;
  members: Member[];
}

/** Someone in a chat, and how far they have got. */
interface Member {
  id: string;
  admin: boolean;
  delivered: number;
  read: number;
}
export const MEMBERS = `(select json_agg(json_build_object('id', user_id, 'admin', admin, 'delivered', delivered_seq, 'read', shown_read_seq) order by joined_at, user_id)
  from chat_members where chat_id = c.id and left_at is null) as members`;

/** Every chat this person is in, each with its newest messages, oldest first. */
export async function listChats(db: Db, userId: string) {
  const [chats, messages] = await Promise.all([
    db.query<ChatRow>(
      `select c.id, c.name, c.photo_url, c.theme, me.muted, me.blocked, me.pinned_at as pinned, me.archived, me.flagged, me.delivered_seq as my_delivered, me.read_seq as my_read, ${MEMBERS},
              (select min(seq) from messages m where chat_id = c.id and seq > me.cleared_seq and ${notHidden('$1')}) as first_seq
       from chat_members me join chats c on c.id = me.chat_id
       where me.user_id = $1 and me.left_at is null`,
      [userId]
    ),
    db.query<MessageRow>(
      `select m.*, ${EXTRAS}
       from chat_members me
         cross join lateral (
           select count(*) as unread from (
             select 1 from messages where chat_id = me.chat_id and seq > greatest(me.read_seq, me.cleared_seq) and sender_id <> $1 limit ${MOST_UNREAD}
           ) counted
         ) u
         cross join lateral (
           select * from messages m where chat_id = me.chat_id and seq > me.cleared_seq and ${notHidden('$1')} order by seq desc limit ${PAGE} + u.unread
         ) m
       where me.user_id = $1 and me.left_at is null order by m.seq`,
      [userId]
    ),
  ]);
  const byChat = Map.groupBy(messages.rows, (row) => row.chat_id);
  return chats.rows.map((chat) => {
    const page = (byChat.get(chat.id) ?? []).map(toMessage);
    const other = chat.members.find((member) => member.id !== userId);
    const isNamed = chat.name !== null;
    return {
      contact: isNamed ? chat.id : (other?.id ?? ''),
      group: isNamed ? { name: chat.name, photoURL: chat.photo_url, members: chat.members } : null,
      theme: chat.theme,
      muted: chat.muted,
      blocked: chat.blocked,
      pinned: chat.pinned,
      archived: chat.archived,
      flagged: chat.flagged,
      myDelivered: Number(chat.my_delivered),
      myRead: Number(chat.my_read),
      delivered: isNamed ? 0 : (other?.delivered ?? 0),
      read: isNamed ? 0 : (other?.read ?? 0),
      hasOlder: page.length > 0 && page[0].seq > Number(chat.first_seq),
      messages: page,
    };
  });
}

/** One page of a chat's older messages, oldest first. */
export async function listOlder(db: Db, chatId: string, me: string, before: number) {
  const { rows } = await db.query<MessageRow>(
    `select m.*, ${EXTRAS} from messages m where chat_id = $1 and seq < $3 and ${KEPT} order by seq desc limit ${PAGE + 1}`,
    [chatId, me, before]
  );
  return { messages: rows.slice(0, PAGE).reverse().map(toMessage), hasOlder: rows.length > PAGE };
}

/** Two characters after it, as in the app, so that every match is something to tap. */
const LINK = `'https?://[^[:space:]<>"]{2}'`;
/** The things people look for later, apart from words. */
const SHARED = {
  media: `kind in ('photo', 'video')`,
  files: `kind = 'file'`,
  links: `kind = 'text' and text ~ ${LINK}`,
  places: `kind = 'location'`,
};
export type SharedKind = keyof typeof SHARED;
export const SHARED_KINDS = Object.keys(SHARED) as SharedKind[];

/** One page of what was shared in a chat, newest first. */
export async function listShared(db: Db, chatId: string, me: string, kind: SharedKind, before: number) {
  const { rows } = await db.query<MessageRow>(
    `select m.*, ${EXTRAS} from messages m where chat_id = $1 and seq < $3 and ${SHARED[kind]} and ${KEPT} order by seq desc limit ${PAGE + 1}`,
    [chatId, me, before]
  );
  return { messages: rows.slice(0, PAGE).map(toMessage), hasOlder: rows.length > PAGE };
}

export async function countShared(db: Db, chatId: string, me: string) {
  const { rows } = await db.query<Record<SharedKind, number>>(
    // One message can hold several links.
    `select ${SHARED_KINDS.map((kind) => `coalesce(sum(${kind === 'links' ? `regexp_count(text, ${LINK})` : 1}) filter (where ${SHARED[kind]}), 0)::int as ${kind}`).join(', ')} from messages m where chat_id = $1 and ${KEPT}`,
    [chatId, me]
  );
  return rows[0];
}

/** The newest messages in a chat that contain some words, oldest first. */
export async function searchChat(db: Db, chatId: string, me: string, words: string) {
  const { rows } = await db.query<MessageRow>(
    `select m.*, ${EXTRAS} from messages m
     where chat_id = $1 and kind = 'text' and position(lower($3) in lower(text)) > 0 and ${KEPT} order by seq desc limit 100`,
    [chatId, me, words]
  );
  return rows.reverse().map(toMessage);
}

/** Finds words, or the starred messages, in all of a person's chats. Newest first, each with the chat it is in. */
export async function findEverywhere(db: Db, me: string, words: string | null, before = Number.MAX_SAFE_INTEGER) {
  const { rows } = await db.query<MessageRow & { contact: string }>(
    `select m.*, ${EXTRAS},
       case when c.name is null then (select user_id from chat_members where chat_id = c.id and user_id <> $1) else c.id end as contact
     from chat_members me
       join chats c on c.id = me.chat_id
       join messages m on m.chat_id = c.id and m.seq > me.cleared_seq
     where me.user_id = $1 and me.left_at is null and m.seq < $3 and ${notHidden('$1')}
       and ${words === null ? '$2::text is null and exists (select 1 from stars where user_id = $1 and message_id = m.id)' : `m.kind = 'text' and position(lower($2) in lower(m.text)) > 0`}
     order by m.seq desc limit ${PAGE + 1}`,
    [me, words, before]
  );
  return { messages: rows.slice(0, PAGE).map((row) => ({ contact: row.contact, ...toMessage(row) })), hasOlder: rows.length > PAGE };
}

export async function listStars(db: Db, me: string) {
  const { rows } = await db.query<{ message_id: string }>('select message_id from stars where user_id = $1', [me]);
  return rows.map((row) => row.message_id);
}

/** Makes sure the chat and its two members exist, and holds it until the transaction ends. */
export async function openChat(client: PoolClient, me: string, key: string) {
  const id = chatIdOf(me, key);
  const { rows } = await client.query<{ last_seq: string | null }>('select last_seq from chats where id = $1 for update', [id]);
  if (rows[0]) return { id, isNew: rows[0].last_seq === null && !isGroup(key) };
  if (isGroup(key)) throw new Error('No such group');
  await client.query('insert into chats (id) values ($1) on conflict do nothing', [id]);
  await client.query('select 1 from chats where id = $1 for update', [id]);
  await client.query('insert into chat_members (chat_id, user_id) values ($1, $2), ($1, $3) on conflict do nothing', [id, me, key]);
  return { id, isNew: true };
}

interface NewMessage {
  id: string;
  from: string;
  /** A person or a group. */
  to: string;
  kind: Kind;
  text: string;
  /** The message it answers. Left out if that isn't in this chat. */
  replyTo?: string | null;
  fileId?: string | null;
  forwarded?: boolean;
}

/** Saves a message. Sending the same id again returns the first copy, so retries are safe. */
export const saveMessage = (db: Db, { id, from, to, kind, text, replyTo = null, fileId = null, forwarded = false }: NewMessage) =>
  inTransaction(db, async (client): Promise<{ message: WireMessage; isNew: boolean; firstInChat: boolean } | null> => {
    const sameId = async () => {
      const { rows } = await client.query<MessageRow>(`select m.*, ${EXTRAS} from messages m where id = $1`, [id]);
      return rows[0];
    };
    const repeated = (row: MessageRow) =>
      row.sender_id === from && row.chat_id === chatIdOf(from, to) && row.kind === kind && row.text === text && row.file_id === fileId
        ? { message: toMessage(row), isNew: false, firstInChat: false }
        : null;

    const before = await sameId();
    if (before) return repeated(before);
    // Holding the chat means its messages are numbered in the order they are saved. Read positions rely on that.
    const chat = await openChat(client, from, to);
    const { rowCount } = await client.query(
      `insert into messages (id, chat_id, sender_id, kind, text, reply_to, file_id, forwarded)
       values ($1, $2, $3, $4, $5, (select id from messages where id = $6 and chat_id = $2), $7, $8)
       on conflict (id) do nothing`,
      [id, chat.id, from, kind, text, replyTo, fileId, forwarded]
    );
    const saved = (await sameId())!;
    if (!rowCount) return repeated(saved);
    await client.query('update chats set last_seq = $2, last_message_at = $3 where id = $1', [chat.id, saved.seq, saved.created_at]);
    await client.query('update chat_members set last_sent_at = $3 where chat_id = $1 and user_id = $2', [chat.id, from, saved.created_at]);
    return { message: toMessage(saved), isNew: true, firstInChat: chat.isNew };
  });

/** True if one of a chat's two people has blocked the other. */
export async function isBlocked(db: Db, chatId: string) {
  const { rowCount } = await db.query('select 1 from chat_members where chat_id = $1 and blocked limit 1', [chatId]);
  return !!rowCount;
}

/** Moves a person's own positions forward, never back and never past the newest message. `shown` is what the others may know. */
export async function markSeen(db: Db, chatId: string, userId: string, seq: number, read: boolean, hideRead: boolean) {
  const { rows } = await db.query<{ delivered_seq: string; read_seq: string; shown_read_seq: string }>(
    `update chat_members m set
       delivered_seq = greatest(delivered_seq, least($3, c.last_seq)),
       read_seq = case when $4 then greatest(read_seq, least($3, c.last_seq)) else read_seq end,
       shown_read_seq = case when $4 and not $5 then greatest(shown_read_seq, least($3, c.last_seq)) else shown_read_seq end,
       flagged = flagged and not $4
     from chats c
     where c.id = m.chat_id and m.chat_id = $1 and m.user_id = $2 and m.left_at is null
       and least($3, c.last_seq) > case when $4 then read_seq else delivered_seq end
     returning m.delivered_seq, m.read_seq, m.shown_read_seq`,
    [chatId, userId, seq, read, hideRead]
  );
  return rows[0] && { delivered: Number(rows[0].delivered_seq), read: Number(rows[0].read_seq), shown: Number(rows[0].shown_read_seq) };
}
