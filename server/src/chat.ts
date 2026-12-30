import type { FastifyInstance } from 'fastify';
import { fail, type Context } from './app.ts';
import { inTransaction } from './db.ts';
import { CAN_OPEN, FILE_KINDS } from './files.ts';
import { GIF_ADDRESS } from './media.ts';
import {
  audience, chatIdOf, countShared, findEverywhere, isBlocked, isGroup, KINDS, listOlder, listShared, markSeen,
  openChat, openMessage, readMessage, saveMessage, searchChat, SHARED_KINDS, type Kind, type SharedKind,
} from './messages.ts';
import { findUser, toContact, type UserRow } from './users.ts';

export const THEMES = [
  'sky', 'mint', 'sunset', 'grape', 'midnight', 'ocean', 'monsoon', 'love', 'arcade', 'forest', 'festive', 'snow',
  'chai', 'kites', 'campfire', 'holi', 'train', 'space', 'desert', 'blossom', 'aurora',
];
const YES_OR_NO = { type: 'boolean' };
const ID = { type: 'string', minLength: 1, maxLength: 128 };
/** Latitude and longitude, like "12.97160,77.59460". */
const PLACE = /^-?(90(\.0+)?|[1-8]?\d(\.\d{1,6})?),-?(180(\.0+)?|(1[0-7]\d|\d{1,2})(\.\d{1,6})?)$/;
/** How long after sending it a message can still be changed, or taken back from everyone. */
const EDIT_FOR = 60 * 60_000;
const TAKE_BACK_FOR = 2 * 24 * 60 * 60_000;
const BEFORE = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER, default: Number.MAX_SAFE_INTEGER };
const SEQ = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER };

export async function chatRoutes(app: FastifyInstance, { db, hub, push, requireUser }: Context) {
  app.addHook('preHandler', requireUser);

  /** A chat this person can have: with anyone else, or a group they are in. */
  async function findChat(me: string, key: string) {
    if (!isGroup(key)) {
      const { rowCount } = await db.query('select 1 from users where id = $1 and id <> $2', [key, me]);
      if (!rowCount) return null;
    }
    return audience(db, me, key);
  }

  app.get<{ Params: { contactId: string }; Querystring: { before: number } }>(
    '/api/chats/:contactId/messages',
    { schema: { querystring: { type: 'object', required: ['before'], properties: { before: SEQ } } } },
    (request) => listOlder(db, chatIdOf(request.user.id, request.params.contactId), request.user.id, request.query.before)
  );

  app.get<{ Params: { contactId: string }; Querystring: { kind: SharedKind; before: number } }>(
    '/api/chats/:contactId/shared',
    {
      schema: {
        querystring: { type: 'object', required: ['kind'], properties: { kind: { enum: SHARED_KINDS }, before: { ...SEQ, default: Number.MAX_SAFE_INTEGER } } },
      },
    },
    ({ user, params, query }) => listShared(db, chatIdOf(user.id, params.contactId), user.id, query.kind, query.before)
  );

  app.get<{ Params: { contactId: string } }>('/api/chats/:contactId/shared/counts', ({ user, params }) =>
    countShared(db, chatIdOf(user.id, params.contactId), user.id)
  );

  app.get<{ Params: { contactId: string }; Querystring: { q: string } }>(
    '/api/chats/:contactId/search',
    {
      schema: {
        querystring: { type: 'object', required: ['q'], properties: { q: { type: 'string', pattern: '\\S', maxLength: 100 } } },
      },
      config: { rateLimit: { max: 120, timeWindow: '1 minute', hook: 'preHandler', keyGenerator: (r) => `search:${r.user.id}` } },
    },
    (request) => searchChat(db, chatIdOf(request.user.id, request.params.contactId), request.user.id, request.query.q.trim().replaceAll('\0', ''))
  );

  /** Words in any chat. */
  app.get<{ Querystring: { q: string } }>(
    '/api/search',
    {
      schema: { querystring: { type: 'object', required: ['q'], properties: { q: { type: 'string', pattern: '\\S', maxLength: 100 } } } },
      config: { rateLimit: { max: 120, timeWindow: '1 minute', hook: 'preHandler', keyGenerator: (r) => `search:${r.user.id}` } },
    },
    async (request) => (await findEverywhere(db, request.user.id, request.query.q.trim().replaceAll('\0', ''))).messages
  );

  app.get<{ Querystring: { before: number } }>(
    '/api/stars',
    { schema: { querystring: { type: 'object', properties: { before: BEFORE } } } },
    (request) => findEverywhere(db, request.user.id, null, request.query.before)
  );

  app.get<{ Querystring: { q: string } }>(
    '/api/people',
    {
      schema: { querystring: { type: 'object', required: ['q'], properties: { q: { type: 'string', maxLength: 254 } } } },
      // Slow enough that nobody can try out a list of phone numbers.
      config: { rateLimit: { max: 30, timeWindow: '10 minutes', hook: 'preHandler', keyGenerator: (r) => `find:${r.user.id}` } },
    },
    async (request, reply) => {
      const found = await findUser(db, request.query.q);
      if (!found || found.id === request.user.id) return fail(reply, 404, found ? 'yourself' : 'no-such-user');
      return { ...toContact(found), lastSeen: null };
    }
  );

  app.post<{ Body: { id: string; to: string; kind: Kind; text: string; replyTo?: string; fileId?: string; forwarded?: boolean } }>(
    '/api/messages',
    {
      schema: {
        body: {
          type: 'object',
          required: ['id', 'to'],
          properties: {
            id: { type: 'string', pattern: '^[A-Za-z0-9-]{20,64}$' },
            to: ID,
            kind: { enum: KINDS, default: 'text' },
            text: { type: 'string', maxLength: 2000, default: '' },
            replyTo: ID,
            fileId: { type: 'string', pattern: '^[0-9a-f-]{36}$' },
            forwarded: { type: 'boolean' },
          },
        },
      },
      config: {
        rateLimit: { max: 300, timeWindow: '1 minute', hook: 'preHandler', keyGenerator: (request) => `send:${request.user.id}` },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { id, to, kind, replyTo, forwarded } = request.body;
      const holdsFile = (FILE_KINDS as readonly string[]).includes(kind);
      const fileId = holdsFile ? request.body.fileId : null;
      // Postgres can't store this character.
      const text = kind === 'nudge' ? '' : request.body.text.replaceAll('\0', '');
      // Files may come with a few words, or none.
      const fine = kind === 'voice' ? /^[0-9a-f]{0,64}$/.test(text) : holdsFile || { text: /\S/, sticker: /^[a-z0-9-]{1,40}$/, nudge: /^$/, gif: GIF_ADDRESS, location: PLACE }[kind as 'text'].test(text);
      if (to === me || !fine || fileId === undefined) return fail(reply, 400, 'invalid');
      const group = isGroup(to) ? await audience(db, me, to) : null;
      let person: UserRow | undefined;
      if (!isGroup(to)) {
        const { rows } = await db.query<UserRow>('select * from users where id = $1 and deleted_at is null', [to]);
        person = rows[0];
      }
      if (!group && !person) return fail(reply, 404, isGroup(to) ? 'not-found' : 'no-such-user');
      if (await isBlocked(db, chatIdOf(me, to))) return fail(reply, 403, 'blocked');
      if (fileId) {
        const { rowCount } = await db.query(`select 1 from files f where id = $1 and ${CAN_OPEN} and kind = $3`, [fileId, me, kind]);
        if (!rowCount) return fail(reply, 400, 'invalid');
      }
      const saved = await saveMessage(db, { id, from: me, to, kind, text, replyTo, fileId, forwarded });
      if (!saved) return fail(reply, 409, 'invalid');
      if (saved.firstInChat && person) {
        // They may not know each other yet.
        hub.send([to], { type: 'contact', contact: toContact(request.user) });
        hub.send([me], { type: 'contact', contact: toContact(person) });
      }
      if (saved.isNew) {
        const people = group?.people ?? [me, to];
        hub.send(people, { type: 'message', ...(group?.about ?? { between: [me, to] }), message: saved.message });
        // Not awaited: sending mustn't wait for other companies' servers.
        push.notify(request.user, to, people, saved.message).catch((error) => request.log.error(error));
      }
      return saved.message;
    }
  );

  /** Changes the words of one of your own messages. */
  app.put<{ Params: { id: string }; Body: { text: string } }>(
    '/api/messages/:id',
    { schema: { body: { type: 'object', required: ['text'], properties: { text: { type: 'string', pattern: '\\S', maxLength: 2000 } } } } },
    async (request, reply) => {
      const { id } = request.params;
      const message = await openMessage(db, id, request.user.id);
      if (!message || message.sender_id !== request.user.id) return fail(reply, 404, 'not-found');
      if (message.blocked) return fail(reply, 403, 'blocked');
      const text = request.body.text.replaceAll('\0', '').trim();
      if (message.kind !== 'text' || !text) return fail(reply, 400, 'invalid');
      if (Date.now() - message.created_at.getTime() > EDIT_FOR) return fail(reply, 403, 'too-late');
      // It may have been taken back in the meantime.
      await db.query(`update messages set text = $2, edited_at = now() where id = $1 and kind = 'text' and text <> $2`, [id, text]);
      hub.send(message.people, { type: 'changed', ...message.about, message: await readMessage(db, id) });
      return reply.code(204).send();
    }
  );

  /** Deletes a message only for you, or takes back your own from everyone. A group's admins can take back anyone's. */
  app.delete<{ Params: { id: string }; Querystring: { everyone: boolean } }>(
    '/api/messages/:id',
    { schema: { querystring: { type: 'object', properties: { everyone: { type: 'boolean', default: false } } } } },
    async (request, reply) => {
      const me = request.user.id;
      const { id } = request.params;
      const message = await openMessage(db, id, me);
      if (!message) return fail(reply, 404, 'not-found');
      if (!request.query.everyone) {
        await db.query('insert into hidden_messages values ($1, $2) on conflict do nothing', [id, me]);
        await db.query('delete from stars where message_id = $1 and user_id = $2', [id, me]);
        hub.send([me], { type: 'hidden', ...message.about, messageId: id });
        return reply.code(204).send();
      }
      if (message.kind === 'system' || (message.sender_id !== me && !(message.admin && isGroup(message.chat_id)))) return fail(reply, 403, 'not-yours');
      if (Date.now() - message.created_at.getTime() > TAKE_BACK_FOR) return fail(reply, 403, 'too-late');
      await inTransaction(db, async (client) => {
        // Its file goes too, once nothing else uses it.
        await client.query(`update messages set kind = 'deleted', text = '', file_id = null, reply_to = null, edited_at = null, forwarded = false where id = $1`, [id]);
        await client.query('delete from reactions where message_id = $1', [id]);
        await client.query('delete from stars where message_id = $1', [id]);
      });
      hub.send(message.people, { type: 'changed', ...message.about, message: await readMessage(db, id) });
      return reply.code(204).send();
    }
  );

  app.put<{ Params: { id: string }; Body: { starred: boolean } }>(
    '/api/messages/:id/star',
    { schema: { body: { type: 'object', required: ['starred'], properties: { starred: { type: 'boolean' } } } } },
    async (request, reply) => {
      const me = request.user.id;
      const { id } = request.params;
      const { starred } = request.body;
      const message = await openMessage(db, id, me);
      if (!message || message.kind === 'deleted' || message.kind === 'system') return fail(reply, 404, 'not-found');
      await db.query(
        starred ? 'insert into stars (message_id, user_id) values ($1, $2) on conflict do nothing' : 'delete from stars where message_id = $1 and user_id = $2',
        [id, me]
      );
      hub.send([me], { type: 'star', messageId: id, starred });
      return reply.code(204).send();
    }
  );

  /** Says that everything up to a message has arrived, or has been read. */
  app.post<{ Params: { contactId: string }; Body: { seq: number; read: boolean } }>(
    '/api/chats/:contactId/seen',
    {
      schema: {
        body: { type: 'object', required: ['seq', 'read'], properties: { seq: SEQ, read: { type: 'boolean' } } },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { contactId } = request.params;
      const { seq, read } = request.body;
      const moved = await markSeen(db, chatIdOf(me, contactId), me, seq, read, request.user.hide_read);
      const chat = moved && (await audience(db, me, contactId));
      if (chat) {
        const event = { type: 'seen', ...chat.about, by: me, delivered: moved.delivered };
        hub.send([me], { ...event, read: moved.read });
        hub.send(chat.people.filter((id) => id !== me), { ...event, read: moved.shown });
      }
      return reply.code(204).send();
    }
  );

  app.put<{ Params: { id: string }; Body: { emoji: string | null } }>(
    '/api/messages/:id/reaction',
    {
      schema: {
        body: {
          type: 'object',
          required: ['emoji'],
          properties: { emoji: { type: ['string', 'null'], minLength: 1, maxLength: 32 } },
        },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { id } = request.params;
      const { emoji } = request.body;
      const message = await openMessage(db, id, me);
      if (!message || message.kind === 'deleted' || message.kind === 'system') return fail(reply, 404, 'not-found');
      if (message.blocked) return fail(reply, 403, 'blocked');
      if (emoji) {
        await db.query(
          `insert into reactions (message_id, user_id, emoji) values ($1, $2, $3)
           on conflict (message_id, user_id) do update set emoji = excluded.emoji`,
          [id, me, emoji]
        );
      } else await db.query('delete from reactions where message_id = $1 and user_id = $2', [id, me]);
      hub.send(message.people, { type: 'reaction', ...message.about, messageId: id, by: me, emoji });
      return reply.code(204).send();
    }
  );

  app.put<{ Params: { contactId: string }; Body: { theme: string } }>(
    '/api/chats/:contactId/theme',
    {
      schema: { body: { type: 'object', required: ['theme'], properties: { theme: { enum: THEMES } } } },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { contactId } = request.params;
      const { theme } = request.body;
      const about = await findChat(me, contactId);
      if (!about) return fail(reply, 404, 'no-such-user');
      if (await isBlocked(db, chatIdOf(me, contactId))) return fail(reply, 403, 'blocked');
      await inTransaction(db, async (client) => {
        const chat = await openChat(client, me, contactId);
        await client.query('update chats set theme = $2 where id = $1', [chat.id, theme]);
      });
      hub.send(about.people, { type: 'theme', ...about.about, theme });
      return reply.code(204).send();
    }
  );

  /** Only for the person who asks, on all their devices. */
  app.put<{ Params: { contactId: string }; Body: Partial<Record<'muted' | 'blocked' | 'pinned' | 'archived' | 'flagged', boolean>> }>(
    '/api/chats/:contactId/settings',
    {
      schema: {
        body: { type: 'object', minProperties: 1, additionalProperties: false, properties: { muted: YES_OR_NO, blocked: YES_OR_NO, pinned: YES_OR_NO, archived: YES_OR_NO, flagged: YES_OR_NO } },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { contactId } = request.params;
      const { muted = null, blocked = null, pinned = null, archived = null, flagged = null } = request.body;
      const found = await findChat(me, contactId);
      if (!found) return fail(reply, 404, 'no-such-user');
      if (blocked !== null && isGroup(contactId)) return fail(reply, 400, 'invalid');
      const settings = await inTransaction(db, async (client) => {
        const chat = await openChat(client, me, contactId);
        const { rows } = await client.query(
          // An archived chat is out of the way, so it can't be pinned as well.
          `update chat_members set muted = coalesce($3, muted), blocked = coalesce($4, blocked), flagged = coalesce($7, flagged),
             archived = coalesce($6, archived) and not coalesce($5, false),
             pinned_at = case when $5 then coalesce(pinned_at, now()) when $5 is null and not coalesce($6, false) then pinned_at end
           where chat_id = $1 and user_id = $2 returning muted, blocked, pinned_at as pinned, archived, flagged`,
          [chat.id, me, muted, blocked, pinned, archived, flagged]
        );
        return rows[0];
      });
      hub.send([me], { type: 'settings', ...found.about, ...settings });
      // Their posts and stories come or go with it.
      if (blocked !== null) hub.send([me], { type: 'timeline', by: contactId, about: 'person' });
      return reply.code(204).send();
    }
  );

  /** Deletes the chat for the person who asks. The other one keeps theirs. */
  app.delete<{ Params: { contactId: string } }>('/api/chats/:contactId', async (request, reply) => {
    const me = request.user.id;
    const { contactId } = request.params;
    const { rows } = await db.query<{ cleared_seq: string }>(
      `update chat_members m set cleared_seq = coalesce(c.last_seq, 0), pinned_at = null, archived = false, flagged = false from chats c
       where c.id = m.chat_id and m.chat_id = $1 and m.user_id = $2 and m.left_at is null returning cleared_seq`,
      [chatIdOf(me, contactId), me]
    );
    if (!rows[0]) return fail(reply, 404, 'not-found');
    hub.send([me], { type: 'cleared', ...(isGroup(contactId) ? { chat: contactId } : { between: [me, contactId] }), seq: Number(rows[0].cleared_seq) });
    return reply.code(204).send();
  });
}
