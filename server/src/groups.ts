import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { PoolClient } from 'pg';
import { fail, type Context } from './app.ts';
import { inTransaction, type Db } from './db.ts';
import type { Hub } from './hub.ts';
import { MAX_AVATAR, readJpeg } from './media.ts';
import { MEMBERS, saveMessage } from './messages.ts';
import { toStranger, type UserRow } from './users.ts';

const MOST_MEMBERS = 100;
const ID = { type: 'string', minLength: 1, maxLength: 128 };
const NAME = { type: 'string', maxLength: 50, pattern: '\\S' };
const IDS = { type: 'array', items: ID, minItems: 1, maxItems: MOST_MEMBERS - 1 };
/** What happened, for the line in the chat that says so. `who` are the people it happened to. */
type Happened = { did: 'create' | 'add' | 'remove' | 'leave' | 'name' | 'photo' | 'admin'; who?: string[]; name?: string };

/** Sends a group's name, picture and members to everyone in it. */
async function tellGroup(db: Db, hub: Hub, id: string) {
  const { rows } = await db.query<{ name: string; photo_url: string; members: { id: string }[] | null }>(
    `select c.name, c.photo_url, ${MEMBERS} from chats c where c.id = $1`,
    [id]
  );
  const { name, photo_url: photoURL, members } = rows[0];
  if (!members) return;
  const ids = members.map((member) => member.id);
  const { rows: people } = await db.query<UserRow>('select * from users where id = any($1)', [ids]);
  hub.send(ids, { type: 'group', chat: id, group: { name, photoURL, members }, people: people.map(toStranger) });
}

async function say(db: Db, hub: Hub, id: string, from: string, happened: Happened) {
  const saved = await saveMessage(db, { id: randomUUID(), from, to: id, kind: 'system', text: JSON.stringify(happened) });
  const { rows } = await db.query<{ user_id: string }>('select user_id from chat_members where chat_id = $1 and left_at is null', [id]);
  hub.send(rows.map((row) => row.user_id), { type: 'message', chat: id, message: saved!.message });
}

/** Only people this person already chats with, so that strangers can't be pulled into groups. */
async function friendsAmong(client: PoolClient, me: string, ids: string[]) {
  const { rows } = await client.query<{ friend_id: string }>(
    `select distinct friend_id from friends join users u on u.id = friend_id
     where user_id = $1 and friend_id = any($2) and started and not blocked and u.deleted_at is null`,
    [me, ids]
  );
  return rows.map((row) => row.friend_id);
}

/** New members see what is said from now on. */
const join = (client: PoolClient, id: string, people: string[]) =>
  client.query(
    `insert into chat_members (chat_id, user_id, cleared_seq)
       select c.id, u.id, coalesce(c.last_seq, 0) from chats c, unnest($2::text[]) as u (id) where c.id = $1
     on conflict (chat_id, user_id) do update
       set left_at = null, joined_at = now(), admin = false, cleared_seq = excluded.cleared_seq, archived = false, pinned_at = null, flagged = false`,
    [id, people]
  );

/** Takes someone out of a group. If that leaves nobody in charge, whoever has been there longest takes over. */
export async function leaveGroup(db: Db, hub: Hub, id: string, person: string, by: string) {
  const left = await inTransaction(db, async (client) => {
    await client.query('select 1 from chats where id = $1 for update', [id]);
    const { rowCount } = await client.query('update chat_members set left_at = now(), admin = false where chat_id = $1 and user_id = $2 and left_at is null', [id, person]);
    await client.query(
      `update chat_members set admin = true where chat_id = $1
         and not exists (select 1 from chat_members where chat_id = $1 and admin and left_at is null)
         and user_id = (select user_id from chat_members where chat_id = $1 and left_at is null order by joined_at, user_id limit 1)`,
      [id]
    );
    return !!rowCount;
  });
  if (!left) return false;
  hub.send([person], { type: 'gone', chat: id });
  await say(db, hub, id, by, person === by ? { did: 'leave' } : { did: 'remove', who: [person] });
  await tellGroup(db, hub, id);
  return true;
}

export async function groupRoutes(app: FastifyInstance, { db, hub, requireUser }: Context) {
  app.addHook('preHandler', requireUser);
  const limit = { rateLimit: { max: 60, timeWindow: '10 minutes', hook: 'preHandler' as const, keyGenerator: (r: { user: { id: string } }) => `group:${r.user.id}` } };

  /** This person's place in a group, or nothing if they aren't in it. */
  async function memberOf(id: string, me: string) {
    const { rows } = await db.query<{ admin: boolean }>(
      'select admin from chat_members m join chats c on c.id = m.chat_id and c.name is not null where chat_id = $1 and user_id = $2 and left_at is null',
      [id, me]
    );
    return rows[0] as { admin: boolean } | undefined;
  }

  app.post<{ Body: { id: string; name: string; members: string[] } }>(
    '/api/groups',
    {
      config: limit,
      schema: {
        body: { type: 'object', required: ['id', 'name', 'members'], properties: { id: { type: 'string', pattern: '^g-[0-9a-f-]{36}$' }, name: NAME, members: IDS } },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { id } = request.body;
      const name = request.body.name.replaceAll('\0', '').trim();
      if (!name) return fail(reply, 400, 'invalid');
      const made = await inTransaction(db, async (client) => {
        const people = await friendsAmong(client, me, request.body.members);
        if (!people.length) return null;
        const { rowCount } = await client.query('insert into chats (id, name) values ($1, $2) on conflict do nothing', [id, name]);
        if (!rowCount) return null;
        await client.query('insert into chat_members (chat_id, user_id, admin) values ($1, $2, true)', [id, me]);
        await join(client, id, people);
        return people;
      });
      if (!made) return fail(reply, (await memberOf(id, me)) ? 409 : 400, 'invalid');
      await tellGroup(db, hub, id);
      await say(db, hub, id, me, { did: 'create', name });
      return reply.code(204).send();
    }
  );

  /** A new name or picture. An empty picture takes the old one away. */
  app.patch<{ Params: { id: string }; Body: { name?: string; photo?: string } }>(
    '/api/groups/:id',
    {
      config: limit,
      bodyLimit: 1024 * 1024,
      schema: { body: { type: 'object', minProperties: 1, additionalProperties: false, properties: { name: NAME, photo: { type: 'string' } } } },
    },
    async (request, reply) => {
      const { id } = request.params;
      const me = request.user.id;
      const name = request.body.name?.replaceAll('\0', '').trim();
      const { photo } = request.body;
      if (!(await memberOf(id, me))?.admin) return fail(reply, 403, 'not-admin');
      if (name === '') return fail(reply, 400, 'invalid');
      const jpeg = photo ? readJpeg(photo, MAX_AVATAR) : null;
      if (photo && !jpeg) return fail(reply, 400, 'bad-photo');
      if (name) await db.query('update chats set name = $2 where id = $1', [id, name]);
      if (jpeg) {
        await db.query(
          `with photo as (
             insert into chat_photos values ($1, $2, $3) on conflict (chat_id) do update set key = excluded.key, jpeg = excluded.jpeg returning key
           ) update chats set photo_url = '/api/photos/' || (select key from photo) where id = $1`,
          [id, randomUUID(), jpeg]
        );
      } else if (photo === '') await db.query(`with photo as (delete from chat_photos where chat_id = $1) update chats set photo_url = '' where id = $1`, [id]);
      await tellGroup(db, hub, id);
      if (name) await say(db, hub, id, me, { did: 'name', name });
      if (photo !== undefined) await say(db, hub, id, me, { did: 'photo' });
      return reply.code(204).send();
    }
  );

  app.post<{ Params: { id: string }; Body: { members: string[] } }>(
    '/api/groups/:id/members',
    { config: limit, schema: { body: { type: 'object', required: ['members'], properties: { members: IDS } } } },
    async (request, reply) => {
      const { id } = request.params;
      const me = request.user.id;
      if (!(await memberOf(id, me))?.admin) return fail(reply, 403, 'not-admin');
      const added = await inTransaction(db, async (client) => {
        await client.query('select 1 from chats where id = $1 for update', [id]);
        const { rows } = await client.query<{ user_id: string }>('select user_id from chat_members where chat_id = $1 and left_at is null', [id]);
        const here = rows.map((row) => row.user_id);
        const people = (await friendsAmong(client, me, request.body.members)).filter((person) => !here.includes(person));
        if (here.length + people.length > MOST_MEMBERS) return null;
        if (people.length) await join(client, id, people);
        return people;
      });
      if (!added) return fail(reply, 400, 'group-full');
      if (!added.length) return fail(reply, 400, 'invalid');
      await tellGroup(db, hub, id);
      await say(db, hub, id, me, { did: 'add', who: added });
      return reply.code(204).send();
    }
  );

  /** Admins can take anyone out. Everyone can leave. */
  app.delete<{ Params: { id: string; person: string } }>('/api/groups/:id/members/:person', { config: limit }, async (request, reply) => {
    const { id, person } = request.params;
    const me = request.user.id;
    const member = await memberOf(id, me);
    if (!member || (person !== me && !member.admin)) return fail(reply, 403, 'not-admin');
    return (await leaveGroup(db, hub, id, person, me)) ? reply.code(204).send() : fail(reply, 404, 'not-found');
  });

  app.put<{ Params: { id: string; person: string }; Body: { admin: boolean } }>(
    '/api/groups/:id/admins/:person',
    { config: limit, schema: { body: { type: 'object', required: ['admin'], properties: { admin: { type: 'boolean' } } } } },
    async (request, reply) => {
      const { id, person } = request.params;
      const { admin } = request.body;
      const me = request.user.id;
      if (!(await memberOf(id, me))?.admin) return fail(reply, 403, 'not-admin');
      // Nobody gives up their own place, so a group always has someone in charge.
      if (person === me) return fail(reply, 400, 'invalid');
      const { rowCount } = await db.query('update chat_members set admin = $3 where chat_id = $1 and user_id = $2 and left_at is null and admin <> $3', [id, person, admin]);
      if (!rowCount) return fail(reply, 404, 'not-found');
      await tellGroup(db, hub, id);
      if (admin) await say(db, hub, id, me, { did: 'admin', who: [person] });
      return reply.code(204).send();
    }
  );
}
