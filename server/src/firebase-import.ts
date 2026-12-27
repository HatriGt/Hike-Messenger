import type { PoolClient } from 'pg';
import { inTransaction, type Db } from './db.ts';
import { chatIdFor, openChat, type Kind } from './messages.ts';
import { importedHash } from './passwords.ts';

/** An account as Firebase's admin API lists it. */
export interface FirebaseAccount {
  localId: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
  photoUrl?: string;
  passwordHash?: string;
  salt?: string;
  createdAt?: string;
  providerUserInfo?: { providerId: string; rawId: string }[];
}

/** A Firestore document with its values already converted to plain ones. */
export type Doc = { id: string } & Record<string, unknown>;

export interface FirebaseData {
  accounts: FirebaseAccount[];
  users: Doc[];
  messages: Doc[];
  rooms: Doc[];
}

const text = (value: unknown) => (typeof value === 'string' ? value.replaceAll('\0', '').trim() : '');
const date = (value: unknown) => (value instanceof Date ? value : null);

/** Copies everything over. Safe to run again: it only adds what is missing and updates ticks. */
export const importFirebase = (db: Db, data: FirebaseData) =>
  inTransaction(db, async (client) => {
    const known = new Set((await client.query<{ id: string }>('select id from users')).rows.map((row) => row.id));
    const skipped: string[] = [];
    const users = await importUsers(client, data, known, skipped);
    const messages = await importMessages(client, data.messages, known, skipped);
    const reactions = await importRooms(client, data.rooms, known);
    return { users, messages, reactions, skipped };
  });

async function importUsers(client: PoolClient, data: FirebaseData, known: Set<string>, skipped: string[]) {
  const profiles = new Map(data.users.map((user) => [user.id, user]));
  let added = 0;
  for (const account of data.accounts) {
    const id = account.localId;
    const profile = profiles.get(id);
    const email = text(account.email || profile?.email).toLowerCase();
    if (!email) {
      skipped.push(`user ${id}: no email address`);
      continue;
    }
    const name = text(account.displayName) || text(profile?.displayName) || email.split('@')[0];
    const { rowCount } = await client.query(
      `insert into users (id, email, email_verified, display_name, photo_url, password_hash, google_id, created_at, last_seen)
       values ($1, $2, $3, $4, $5, $6, $7, coalesce($8, now()), $9) on conflict do nothing`,
      [
        id,
        email,
        account.emailVerified === true,
        name.slice(0, 50),
        text(account.photoUrl) || text(profile?.photoURL),
        account.passwordHash && account.salt ? importedHash(account.salt, account.passwordHash) : null,
        account.providerUserInfo?.find((provider) => provider.providerId === 'google.com')?.rawId ?? null,
        account.createdAt ? new Date(Number(account.createdAt)) : null,
        date(profile?.lastSignIn),
      ]
    );
    if (rowCount) {
      known.add(id);
      added++;
    } else if (!known.has(id)) skipped.push(`user ${id}: the email or Google login is already used here`);
  }
  return added;
}

async function importMessages(client: PoolClient, docs: Doc[], known: Set<string>, skipped: string[]) {
  let added = 0;
  const sorted = docs
    .map((doc) => ({ doc, at: date(doc.createdAt) }))
    .sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0));
  for (const { doc, at } of sorted) {
    const from = text(doc.uid);
    const to = text(doc.recipientUid);
    const body = typeof doc.text === 'string' ? doc.text.replaceAll('\0', '') : '';
    if (!at || !body || from === to || !known.has(from) || !known.has(to)) {
      skipped.push(`message ${doc.id}: ${!at ? 'no time' : !body ? 'no text' : 'its sender or recipient has no account'}`);
      continue;
    }
    const chat = await openChat(client, from, to);
    const { kind, words } = kindOf(body);
    const { rowCount } = await client.query(
      `insert into messages (id, chat_id, sender_id, kind, text, created_at) values ($1, $2, $3, $4, $5, $6) on conflict (id) do nothing`,
      [doc.id, chat.id, from, kind, words, at]
    );
    if (doc.delivered === true || doc.read === true) {
      await client.query(
        `update chat_members c set
           delivered_seq = greatest(c.delivered_seq, m.seq),
           read_seq = case when $3 then greatest(c.read_seq, m.seq) else c.read_seq end,
           shown_read_seq = case when $3 then greatest(c.shown_read_seq, m.seq) else c.shown_read_seq end
         from messages m where m.id = $1 and c.chat_id = m.chat_id and c.user_id = $2`,
        [doc.id, to, doc.read === true]
      );
    }
    if (rowCount) added++;
  }
  await client.query(
    `update chats c set last_seq = m.seq, last_message_at = m.at
     from (select chat_id, max(seq) as seq, max(created_at) as at from messages group by chat_id) m
     where m.chat_id = c.id and c.last_seq is distinct from m.seq`
  );
  await client.query(
    `update chat_members c set last_sent_at = m.at
     from (select chat_id, sender_id, max(created_at) as at from messages group by chat_id, sender_id) m
     where m.chat_id = c.chat_id and m.sender_id = c.user_id`
  );
  return added;
}

/** The old app wrote stickers and nudges as text. */
function kindOf(body: string): { kind: Kind; words: string } {
  if (body === ':nudge:') return { kind: 'nudge', words: '' };
  const sticker = /^:sticker:([a-z]+):$/.exec(body)?.[1];
  return sticker ? { kind: 'sticker', words: sticker } : { kind: 'text', words: body };
}

async function importRooms(client: PoolClient, docs: Doc[], known: Set<string>) {
  let added = 0;
  for (const doc of docs) {
    const people = Array.isArray(doc.participants) ? doc.participants.filter((id) => known.has(id)).sort() : [];
    if (people.length !== 2) continue;
    if (['sky', 'mint', 'sunset', 'grape'].includes(text(doc.theme))) {
      const chat = await openChat(client, people[0], people[1]);
      // Someone may have picked another one here since the last import.
      await client.query(`update chats set theme = $2 where id = $1 and theme = 'sky'`, [chat.id, doc.theme]);
    }
    for (const [messageId, byUser] of Object.entries((doc.reactions ?? {}) as Record<string, Record<string, unknown>>)) {
      for (const [userId, emoji] of Object.entries(byUser)) {
        if (!people.includes(userId) || !text(emoji)) continue;
        // Reactions live in a shared document, so check that the message belongs to this chat.
        const { rowCount } = await client.query(
          `insert into reactions select id, $2, $3 from messages
           where id = $1 and chat_id = $4 on conflict do nothing`,
          [messageId, userId, text(emoji).slice(0, 32), chatIdFor(people[0], people[1])]
        );
        added += rowCount ?? 0;
      }
    }
  }
  return added;
}
