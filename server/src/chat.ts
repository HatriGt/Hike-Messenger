import type { FastifyInstance } from 'fastify';
import { fail, type Context } from './app.ts';
import { listMessages, markMessages, saveMessage } from './messages.ts';
import { findUser, toContact, type UserRow } from './users.ts';

const PAGE = 500;
const THEMES = ['sky', 'mint', 'sunset', 'grape'];
const ID = { type: 'string', minLength: 1, maxLength: 128 };

/** Same id for both people, whoever asks. */
const roomIdFor = (a: string, b: string) => [a, b].sort().join('_');

export async function chatRoutes(app: FastifyInstance, { db, hub, requireUser }: Context) {
  app.addHook('preHandler', requireUser);

  app.get<{ Querystring: { before: number } }>(
    '/api/messages',
    {
      schema: {
        querystring: {
          type: 'object',
          required: ['before'],
          properties: { before: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER } },
        },
      },
    },
    (request) => listMessages(db, request.user.id, PAGE, request.query.before)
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

  app.post<{ Body: { id: string; to: string; text: string } }>(
    '/api/messages',
    {
      schema: {
        body: {
          type: 'object',
          required: ['id', 'to', 'text'],
          properties: {
            id: { type: 'string', pattern: '^[A-Za-z0-9-]{20,64}$' },
            to: ID,
            text: { type: 'string', pattern: '\\S', maxLength: 2000 },
          },
        },
      },
      config: {
        rateLimit: { max: 120, timeWindow: '1 minute', hook: 'preHandler', keyGenerator: (request) => `send:${request.user.id}` },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { id, to, text } = request.body;
      if (to === me) return fail(reply, 400, 'invalid');
      const { rows } = await db.query<UserRow>('select * from users where id = $1', [to]);
      if (!rows[0]) return fail(reply, 404, 'no-such-user');
      // Postgres can't store this character.
      const saved = await saveMessage(db, id, me, to, text.replaceAll('\0', ''));
      if (!saved) return fail(reply, 409, 'invalid');
      if (saved.isNew) {
        // They may not know each other yet.
        hub.send([to], { type: 'contact', contact: toContact(request.user) });
        hub.send([me], { type: 'contact', contact: toContact(rows[0]) });
        hub.send([me, to], { type: 'message', message: saved.message });
      }
      return saved.message;
    }
  );

  app.post<{ Body: { ids: string[]; read: boolean } }>(
    '/api/messages/mark',
    {
      schema: {
        body: {
          type: 'object',
          required: ['ids', 'read'],
          properties: { ids: { type: 'array', items: ID, maxItems: 500 }, read: { type: 'boolean' } },
        },
      },
    },
    async (request, reply) => {
      const me = request.user.id;
      const { ids, read } = request.body;
      const changed = await markMessages(db, me, ids, read);
      const bySender = Map.groupBy(changed, (row) => row.sender_id);
      bySender.forEach((rows, sender) =>
        hub.send([sender, me], { type: 'marked', ids: rows.map((row) => row.id), read })
      );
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
      const { rows } = await db.query<{ sender_id: string; recipient_id: string }>(
        'select sender_id, recipient_id from messages where id = $1 and $2 in (sender_id, recipient_id)',
        [id, me]
      );
      if (!rows[0]) return fail(reply, 404, 'not-found');
      if (emoji) {
        await db.query(
          `insert into reactions (message_id, user_id, emoji) values ($1, $2, $3)
           on conflict (message_id, user_id) do update set emoji = excluded.emoji`,
          [id, me, emoji]
        );
      } else await db.query('delete from reactions where message_id = $1 and user_id = $2', [id, me]);
      const { sender_id, recipient_id } = rows[0];
      hub.send([sender_id, recipient_id], {
        type: 'reaction',
        room: roomIdFor(sender_id, recipient_id),
        messageId: id,
        userId: me,
        emoji,
      });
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
      const room = roomIdFor(me, contactId);
      const { rowCount } = await db.query(
        `insert into rooms (id, user_a, user_b, theme) select $1, $2, id, $4 from users where id = $3 and id <> $2
         on conflict (id) do update set theme = excluded.theme`,
        [room, me, contactId, theme]
      );
      if (!rowCount) return fail(reply, 404, 'no-such-user');
      hub.send([me, contactId], { type: 'theme', room, theme });
      return reply.code(204).send();
    }
  );
}
