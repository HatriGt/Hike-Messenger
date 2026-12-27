import { createHash, randomBytes } from 'node:crypto';
import type { Db } from './db.ts';
import type { UserRow } from './users.ts';

export const SESSION_DAYS = 30;

export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token: string) => createHash('sha256').update(token).digest();
/** Safe to keep in memory: it can't be turned back into the cookie. */
export const sessionId = (token: string) => hashToken(token).toString('hex');

/** The media key only opens pictures, sounds and files. Phone apps put it in addresses, where the token itself must never be. */
export async function createSession(db: Db, userId: string) {
  const token = newToken();
  const mediaKey = newToken();
  await db.query(
    `insert into sessions (token_hash, user_id, expires_at, media_hash) values ($1, $2, now() + $3 * interval '1 day', $4)`,
    [hashToken(token), userId, SESSION_DAYS, hashToken(mediaKey)]
  );
  return { token, mediaKey };
}

export async function findSession(db: Db, token: string): Promise<UserRow | null> {
  const { rows } = await db.query<UserRow>(
    `select users.* from sessions join users on users.id = user_id
     where token_hash = $1 and expires_at > now()`,
    [hashToken(token)]
  );
  return rows[0] ?? null;
}

export async function findByMediaKey(db: Db, mediaKey: string): Promise<UserRow | null> {
  const { rows } = await db.query<UserRow>(
    `select users.* from sessions join users on users.id = user_id
     where media_hash = $1 and expires_at > now()`,
    [hashToken(mediaKey)]
  );
  return rows[0] ?? null;
}

export const extendSession = (db: Db, token: string) =>
  db.query(`update sessions set expires_at = now() + $2 * interval '1 day' where token_hash = $1`, [
    hashToken(token),
    SESSION_DAYS,
  ]);

export async function endSession(db: Db, token: string) {
  const { rows } = await db.query<{ user_id: string }>(
    'delete from sessions where token_hash = $1 returning user_id',
    [hashToken(token)]
  );
  return rows[0]?.user_id ?? null;
}

/** Signs a person out everywhere else, or everywhere. */
export const endOthers = (db: Db, userId: string, keep = '') =>
  db.query('delete from sessions where user_id = $1 and token_hash <> $2', [userId, hashToken(keep)]);

export async function removeExpired(db: Db) {
  await db.query('delete from sessions where expires_at < now()');
  await db.query('delete from password_resets where expires_at < now()');
}
