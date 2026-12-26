import type { FastifyInstance } from 'fastify';
import { fail, type Context } from './app.ts';
import { inTransaction } from './db.ts';
import { FILE_KINDS } from './files.ts';
import { GIF_ADDRESS } from './media.ts';
import { chatIdFor, countShared, isBlocked, KINDS, listOlder, listShared, markSeen, openChat, saveMessage, searchChat, SHARED_KINDS, type Kind, type SharedKind } from './messages.ts';
import { findUser, toContact, type UserRow } from './users.ts';

export const THEMES = [
  'sky', 'mint', 'sunset', 'grape', 'midnight', 'ocean', 'monsoon', 'love', 'arcade', 'forest', 'festive', 'snow',
];
const ID = { type: 'string', minLength: 1, maxLength: 128 };
/** Latitude and longitude, like "12.97160,77.59460". */
const PLACE = /^-?(90(\.0+)?|[1-8]?\d(\.\d{1,6})?),-?(180(\.0+)?|(1[0-7]\d|\d{1,2})(\.\d{1,6})?)$/;
const SEQ = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER };

export async function chatRoutes(app: FastifyInstance, { db, hub, requireUser }: Context) {
  app.addHook('preHandler', requireUser);

  app.get<{ Params: { contactId: string }; Querystring: { before: number } }>(
    '/api/chats/:contactId/messages',
    { schema: { querystring: { type: 'object', required: ['before'], properties: { before: SEQ } } } },
    (request) => listOlder(db, chatIdFor(request.user.id, request.params.contactId), request.user.id, request.query.before)
  );

  app.get<{ Params: { contactId: string }; Querystring: { kind: SharedKind; before: number } }>(
    '/api/chats/:contactId/shared',
    {
      schema: {
        querystring: { type: 'object', required: ['kind'], properties: { kind: { enum: SHARED_KINDS }, before: { ...SEQ, default: Number.MAX_SAFE_INTEGER } } },
      },
    },
    ({ user, params, query }) => listShared(db, chatIdFor(user.id, params.contactId), user.id, query.kind, query.before)
  );

  app.get<{ Params: { contactId: string } }>('/api/chats/:contactId/shared/counts', ({ user, params }) =>
    countShared(db, chatIdFor(user.id, params.contactId), user.id)
  );

  app.get<{ Params: { contactId: string }; Querystring: { q: string } }>(
    '/api/chats/:contactId/search',
    {
      schema: {
        querystring: { type: 'object', required: ['q'], properties: { q: { type: 'string', pattern: '\\S', maxLength: 100 } } },
      },
      config: { rateLimit: { max: 120, timeWindow: '1 minute', hook: 'preHandler', keyGenerator: (r) => `search:${r.user.id}` } },
    },
    (request) => searchChat(db, chatIdFor(request.user.id, request.params.contactId), request.user.id, request.query.q.trim().replaceAll('\0', ''))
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

  app.post<{ Body: { id: string; to: string; kind: Kind; text: string; replyTo?: string; fileId?: string } }>(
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
          },
        },
      },
      config: {
        rateLimit: { max: 300, timeWindow: '1 minute', hook: 'preHandler', keyGenerator: (request) => `send:${request.user.id}` },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { id, to, kind, replyTo } = request.body;
      const holdsFile = (FILE_KINDS as readonly string[]).includes(kind);
      const fileId = holdsFile ? request.body.fileId : null;
      // Postgres can't store this character.
      const text = kind === 'nudge' ? '' : request.body.text.replaceAll('\0', '');
      // Files may come with a few words, or none.
      const fine = holdsFile || { text: /\S/, sticker: /^[a-z0-9-]{1,40}$/, nudge: /^$/, gif: GIF_ADDRESS, location: PLACE }[kind as 'text'].test(text);
      if (to === me || !fine || fileId === undefined) return fail(reply, 400, 'invalid');
      const { rows } = await db.query<UserRow>('select * from users where id = $1', [to]);
      if (!rows[0]) return fail(reply, 404, 'no-such-user');
      if (await isBlocked(db, chatIdFor(me, to))) return fail(reply, 403, 'blocked');
      if (fileId) {
        const { rowCount } = await db.query('select 1 from files where id::text = $1 and owner_id = $2 and kind = $3 and received = size', [fileId, me, kind]);
        if (!rowCount) return fail(reply, 400, 'invalid');
      }
      const saved = await saveMessage(db, { id, from: me, to, kind, text, replyTo, fileId });
      if (!saved) return fail(reply, 409, 'invalid');
      if (saved.firstInChat) {
        // They may not know each other yet.
        hub.send([to], { type: 'contact', contact: toContact(request.user) });
        hub.send([me], { type: 'contact', contact: toContact(rows[0]) });
      }
      if (saved.isNew) hub.send([me, to], { type: 'message', between: [me, to], message: saved.message });
      return saved.message;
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
      const between = [me, request.params.contactId];
      const { seq, read } = request.body;
      const moved = await markSeen(db, chatIdFor(between[0], between[1]), me, seq, read);
      if (moved) hub.send(between, { type: 'seen', between, by: me, ...moved });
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
      const { rows } = await db.query<{ between: string[]; blocked: boolean }>(
        `select array_agg(them.user_id) as between, bool_or(them.blocked) as blocked
         from messages m
           join chat_members mine on mine.chat_id = m.chat_id and mine.user_id = $2
           join chat_members them on them.chat_id = m.chat_id
         where m.id = $1 group by m.id`,
        [id, me]
      );
      if (!rows[0]) return fail(reply, 404, 'not-found');
      if (rows[0].blocked) return fail(reply, 403, 'blocked');
      if (emoji) {
        await db.query(
          `insert into reactions (message_id, user_id, emoji) values ($1, $2, $3)
           on conflict (message_id, user_id) do update set emoji = excluded.emoji`,
          [id, me, emoji]
        );
      } else await db.query('delete from reactions where message_id = $1 and user_id = $2', [id, me]);
      const { between } = rows[0];
      hub.send(between, { type: 'reaction', between, messageId: id, by: me, emoji });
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
      const { rowCount } = await db.query('select 1 from users where id = $1 and id <> $2', [contactId, me]);
      if (!rowCount) return fail(reply, 404, 'no-such-user');
      if (await isBlocked(db, chatIdFor(me, contactId))) return fail(reply, 403, 'blocked');
      await inTransaction(db, async (client) => {
        const chat = await openChat(client, me, contactId);
        await client.query('update chats set theme = $2 where id = $1', [chat.id, theme]);
      });
      hub.send([me, contactId], { type: 'theme', between: [me, contactId], theme });
      return reply.code(204).send();
    }
  );

  /** Only for the person who asks, on all their devices. */
  app.put<{ Params: { contactId: string }; Body: { muted?: boolean; blocked?: boolean } }>(
    '/api/chats/:contactId/settings',
    {
      schema: {
        body: { type: 'object', minProperties: 1, additionalProperties: false, properties: { muted: { type: 'boolean' }, blocked: { type: 'boolean' } } },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { contactId } = request.params;
      const { muted = null, blocked = null } = request.body;
      const { rowCount } = await db.query('select 1 from users where id = $1 and id <> $2', [contactId, me]);
      if (!rowCount) return fail(reply, 404, 'no-such-user');
      const settings = await inTransaction(db, async (client) => {
        const chat = await openChat(client, me, contactId);
        const { rows } = await client.query<{ muted: boolean; blocked: boolean }>(
          'update chat_members set muted = coalesce($3, muted), blocked = coalesce($4, blocked) where chat_id = $1 and user_id = $2 returning muted, blocked',
          [chat.id, me, muted, blocked]
        );
        return rows[0];
      });
      hub.send([me], { type: 'settings', between: [me, contactId], ...settings });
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
      `update chat_members m set cleared_seq = coalesce(c.last_seq, 0) from chats c
       where c.id = m.chat_id and m.chat_id = $1 and m.user_id = $2 returning cleared_seq`,
      [chatIdFor(me, contactId), me]
    );
    if (!rows[0]) return fail(reply, 404, 'not-found');
    hub.send([me], { type: 'cleared', between: [me, contactId], seq: Number(rows[0].cleared_seq) });
    return reply.code(204).send();
  });
}
