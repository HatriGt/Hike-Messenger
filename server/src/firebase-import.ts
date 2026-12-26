import type { PoolClient } from 'pg';
import { inTransaction, type Db } from './db.ts';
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
    const { rows } = await client.query<{ added: boolean }>(
      `insert into messages (id, sender_id, recipient_id, text, created_at, delivered, read)
       values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (id) do update set delivered = messages.delivered or excluded.delivered,
                                      read = messages.read or excluded.read
       returning xmax = 0 as added`,
      [doc.id, from, to, body, at, doc.delivered === true || doc.read === true, doc.read === true]
    );
    if (rows[0].added) added++;
  }
  return added;
}

async function importRooms(client: PoolClient, docs: Doc[], known: Set<string>) {
  let added = 0;
  for (const doc of docs) {
    const people = Array.isArray(doc.participants) ? doc.participants.filter((id) => known.has(id)).sort() : [];
    if (people.length !== 2) continue;
    if (['sky', 'mint', 'sunset', 'grape'].includes(text(doc.theme))) {
      await client.query('insert into rooms values ($1, $2, $3, $4) on conflict do nothing', [
        people.join('_'),
        people[0],
        people[1],
        doc.theme,
      ]);
    }
    for (const [messageId, byUser] of Object.entries((doc.reactions ?? {}) as Record<string, Record<string, unknown>>)) {
      for (const [userId, emoji] of Object.entries(byUser)) {
        if (!people.includes(userId) || !text(emoji)) continue;
        // Reactions live in a shared document, so check that the message belongs to this chat.
        const { rowCount } = await client.query(
          `insert into reactions select id, $2, $3 from messages
           where id = $1 and sender_id = any($4) and recipient_id = any($4) on conflict do nothing`,
          [messageId, userId, text(emoji).slice(0, 32), people]
        );
        added += rowCount ?? 0;
      }
    }
  }
  return added;
}
