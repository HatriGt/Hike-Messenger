import type { Db } from './db.ts';

export interface UserRow {
  id: string;
  email: string;
  email_verified: boolean;
  display_name: string;
  photo_url: string;
  password_hash: string | null;
  google_id: string | null;
  last_seen: Date | null;
}

/** What other signed-in people may see. */
export const toContact = (user: UserRow) => ({
  id: user.id,
  displayName: user.display_name,
  photoURL: user.photo_url,
  email: user.email,
  lastSeen: user.last_seen,
});

export async function listContacts(db: Db) {
  const { rows } = await db.query<UserRow>('select * from users');
  return rows.map(toContact);
}
