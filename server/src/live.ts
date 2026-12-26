import type { FastifyInstance } from 'fastify';
import type { Context } from './app.ts';
import { SIGNED_OUT, type Client } from './hub.ts';
import { listMessages } from './messages.ts';
import { findSession, sessionId } from './sessions.ts';
import { contactIds, listContacts, toContact, type UserRow } from './users.ts';

const PING_EVERY = 30_000;

/** The live connection: a snapshot first, then every change as it happens. */
export async function liveRoutes(app: FastifyInstance, { db, hub, requireUser }: Context) {
  /** Saved at most once every 50 seconds per person, however many tabs they have. */
  async function markSeen(userId: string) {
    const { rows } = await db.query<UserRow>(
      `update users set last_seen = now()
       where id = $1 and (last_seen is null or last_seen < now() - interval '50 seconds') returning *`,
      [userId]
    );
    if (rows[0]) hub.send([userId, ...(await contactIds(db, userId))], { type: 'contact', contact: toContact(rows[0]) });
  }

  app.get<{ Querystring: { limit: number } }>(
    '/api/live',
    {
      websocket: true,
      preHandler: requireUser,
      schema: {
        querystring: {
          type: 'object',
          properties: { limit: { type: 'integer', minimum: 1, maximum: 5000, default: 500 } },
        },
      },
    },
    (socket, request) => {
      const { user, token } = request;
      const client: Client = { socket, userId: user.id, session: sessionId(token), queue: [] };
      const report = (error: unknown) => request.log.error(error);

      // Listen before reading the database, so nothing is missed in between.
      hub.add(client);
      let alive = true;
      const timer = setInterval(() => {
        if (!alive) return socket.terminate();
        alive = false;
        socket.ping();
      }, PING_EVERY);
      socket.on('pong', () => (alive = true));
      socket.on('error', report);
      socket.on('close', () => {
        clearInterval(timer);
        hub.remove(client);
      });

      socket.on('message', async (data) => {
        try {
          const event = parse(String(data));
          if (event?.type === 'typing' && typeof event.to === 'string') {
            hub.send([event.to], { type: 'typing', from: user.id, typing: event.typing === true });
          } else if (event?.type === 'ping') {
            if (!(await findSession(db, token))) return socket.close(SIGNED_OUT);
            socket.send('{"type":"pong"}');
            if (event.active === true) await markSeen(user.id);
          }
        } catch (error) {
          report(error);
        }
      });

      sendSnapshot().catch((error) => {
        report(error);
        socket.close(1011);
      });

      async function sendSnapshot() {
        const [contacts, page, themes] = await Promise.all([
          listContacts(db, user.id),
          listMessages(db, user.id, request.query.limit),
          db.query<{ id: string; theme: string }>('select id, theme from rooms where user_a = $1 or user_b = $1', [
            user.id,
          ]),
        ]);
        socket.send(JSON.stringify({ type: 'snapshot', contacts, ...page, themes: themes.rows }));
        client.queue?.forEach((data) => socket.send(data));
        client.queue = null;
      }
    }
  );
}

function parse(data: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(data);
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
