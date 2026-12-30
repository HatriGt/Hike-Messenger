import { randomInt } from 'node:crypto';
import type { Db } from './db.ts';
import type { Hub } from './hub.ts';

export interface UserRow {
  id: string;
  email: string;
  email_verified: boolean;
  display_name: string;
  username: string | null;
  username_suggested: boolean;
  phone: string | null;
  photo_url: string;
  password_hash: string | null;
  google_id: string | null;
  last_seen: Date | null;
  about: string;
  hide_seen: boolean;
  hide_read: boolean;
  created_at: Date;
}

/** What people you chat with may see. Emails and phone numbers stay private. */
export const toContact = (user: UserRow) => ({
  id: user.id,
  displayName: user.display_name,
  username: user.username ?? '',
  photoURL: user.photo_url,
  about: user.about,
  lastSeen: user.hide_seen ? null : user.last_seen,
});

/** What only the person themselves may see. */
export const toMe = (user: UserRow) => ({
  ...toContact(user),
  email: user.email,
  phone: user.phone ?? '',
  pickUsername: user.username_suggested,
  hideSeen: user.hide_seen,
  hideRead: user.hide_read,
  hasPassword: !!user.password_hash,
  joined: user.created_at,
});

/** Everyone this person has exchanged messages with, except where one has blocked the other. */
export async function contactIds(db: Db, userId: string) {
  const { rows } = await db.query<{ id: string }>(
    'select friend_id as id from friends where user_id = $1 and started and not blocked',
    [userId]
  );
  return rows.map((row) => row.id);
}

/** Everyone who shares a group with this person. */
async function groupMateIds(db: Db, userId: string) {
  const { rows } = await db.query<{ id: string }>(
    `select distinct them.user_id as id
     from chat_members me
       join chats c on c.id = me.chat_id and c.name is not null
       join chat_members them on them.chat_id = c.id and them.user_id <> me.user_id
     where me.user_id = $1 and me.left_at is null and them.left_at is null`,
    [userId]
  );
  return rows.map((row) => row.id);
}

/** What people in the same group see of someone they haven't written to. */
export const toStranger = (user: UserRow) => ({ ...toContact(user), lastSeen: null });

/** Shows a person's new details to the people they chat with. Returns what they see themselves. */
export async function announce(db: Db, hub: Hub, user: UserRow) {
  const [friends, mates] = await Promise.all([contactIds(db, user.id), groupMateIds(db, user.id)]);
  hub.send([user.id, ...friends], { type: 'contact', contact: toContact(user) });
  hub.send(mates.filter((id) => !friends.includes(id)), { type: 'contact', contact: toStranger(user) });
  return toMe(user);
}

export async function listContacts(db: Db, userId: string) {
  // Someone blocked, or only known from a group, has a name and a picture, but not when they were last here.
  const { rows } = await db.query<UserRow>(
    `select u.*, case when u.id = $1 or not f.blocked then u.last_seen end as last_seen
     from users u left join friends f on f.user_id = $1 and f.friend_id = u.id and f.started
     where u.id = $1 or f.friend_id is not null or u.id in (
       select them.user_id from chat_members me
         join chats c on c.id = me.chat_id and c.name is not null
         join chat_members them on them.chat_id = c.id
       where me.user_id = $1 and me.left_at is null
     )`,
    [userId]
  );
  return rows.map(toContact);
}

/** Turns what people type into +<country><number>. Ten digits on their own are taken as Indian. */
export function cleanPhone(typed: string) {
  const digits = typed.replace(/[\s().-]/g, '').replace(/^00/, '+');
  const local = /^0?([6-9]\d{9})$/.exec(digits)?.[1];
  const phone = local ? `+91${local}` : digits;
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

/** Only an exact email, phone number or username finds someone, so the list can't be browsed. */
export async function findUser(db: Db, typed: string) {
  const query = typed.trim().toLowerCase();
  const [column, value] = /^[^@]+@/.test(query)
    ? ['email', query]
    : /^[+\d]/.test(query)
      ? ['phone', cleanPhone(query)]
      : ['username', query.replace(/^@/, '')];
  const { rows } = await db.query<UserRow>(`select * from users where ${column} = $1`, [value]);
  return rows[0] as UserRow | undefined;
}

/** A username the way it is stored, or null if it can't be one. */
export function cleanUsername(typed: string) {
  const username = typed.trim().toLowerCase().replace(/^@/, '');
  return /^[a-z][a-z0-9_.]{2,19}$/.test(username) ? username : null;
}

/** Gives a person a username made from their name, so that friends can find them. */
export async function withUsername(db: Db, user: UserRow): Promise<UserRow> {
  if (user.username) return user;
  const letters = user.display_name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^\d+/, '');
  const base = letters.length < 3 ? 'hiker' : letters.slice(0, 14);
  for (let i = 0; i < 20; i++) {
    const { rows } = await db.query<UserRow>(
      `update users set username = coalesce(username, $2), username_suggested = true where id = $1
         and not exists (select 1 from users where username = $2) returning *`,
      [user.id, i ? `${base}${randomInt(10, 99_999)}` : base]
    ).catch((error) => {
      // Someone else took it in the same moment.
      if (error.code === '23505') return { rows: [] };
      throw error;
    });
    if (rows[0]) return rows[0];
  }
  return user;
}
