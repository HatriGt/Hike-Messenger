import type { Db } from './db.ts';

interface MessageRow {
  id: string;
  seq: string;
  sender_id: string;
  recipient_id: string;
  text: string;
  created_at: Date;
  delivered: boolean;
  read: boolean;
  reactions?: Record<string, string> | null;
}

export const toMessage = (row: MessageRow) => ({
  id: row.id,
  seq: Number(row.seq),
  from: row.sender_id,
  to: row.recipient_id,
  text: row.text,
  at: row.created_at,
  delivered: row.delivered,
  read: row.read,
  reactions: row.reactions ?? {},
});

/** One page of a user's own messages across all chats, oldest first. */
export async function listMessages(db: Db, userId: string, limit: number, before?: number) {
  const { rows } = await db.query<MessageRow>(
    `select page.*, (select json_object_agg(user_id, emoji) from reactions where message_id = page.id) as reactions
     from (
       (select * from messages where sender_id = $1 and ($3::bigint is null or seq < $3) order by seq desc limit $2)
       union all
       (select * from messages where recipient_id = $1 and ($3::bigint is null or seq < $3) order by seq desc limit $2)
     ) page
     order by seq desc limit $2`,
    [userId, limit + 1, before ?? null]
  );
  const hasOlder = rows.length > limit;
  return { messages: rows.slice(0, limit).reverse().map(toMessage), hasOlder };
}

/** Saves a message. Sending the same id again returns the first copy, so retries are safe. */
export async function saveMessage(db: Db, id: string, from: string, to: string, text: string) {
  const added = await db.query<MessageRow>(
    `insert into messages (id, sender_id, recipient_id, text) values ($1, $2, $3, $4)
     on conflict (id) do nothing returning *`,
    [id, from, to, text]
  );
  if (added.rows[0]) return { message: toMessage(added.rows[0]), isNew: true };
  const { rows } = await db.query<MessageRow>(
    'select * from messages where id = $1 and sender_id = $2 and recipient_id = $3 and text = $4',
    [id, from, to, text]
  );
  return rows[0] ? { message: toMessage(rows[0]), isNew: false } : null;
}

/** Only the recipient can do this. Reading a message also means it was delivered. */
export async function markMessages(db: Db, userId: string, ids: string[], read: boolean) {
  const { rows } = await db.query<{ id: string; sender_id: string }>(
    `update messages set delivered = true, read = read or $3
     where id = any($2) and recipient_id = $1 and (not delivered or ($3 and not read))
     returning id, sender_id`,
    [userId, ids, read]
  );
  return rows;
}
