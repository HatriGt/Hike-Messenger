import type { FastifyInstance } from 'fastify';
import type { Context } from './app.ts';
import { SIGNED_OUT, type Client } from './hub.ts';
import { audience, chatIdFor, isBlocked, isGroup, listChats, listStars } from './messages.ts';
import { findSession, sessionId } from './sessions.ts';
import { contactIds, listContacts, toContact, toStranger, type UserRow } from './users.ts';

const PING_EVERY = 30_000;

/** The live connection: a snapshot first, then every change as it happens. */
export async function liveRoutes(app: FastifyInstance, { db, hub, calls, requireUser }: Context) {
  /** Saved at most once every 50 seconds per person, however many tabs they have. */
  async function markSeen(userId: string) {
    const { rows } = await db.query<UserRow>(
      `update users set last_seen = now()
       where id = $1 and (last_seen is null or last_seen < now() - interval '50 seconds') returning *`,
      [userId]
    );
    if (rows[0]) hub.send([userId, ...(rows[0].hide_seen ? [] : await contactIds(db, userId))], { type: 'contact', contact: toContact(rows[0]) });
  }

  app.get(
    '/api/live',
    { websocket: true, preHandler: requireUser },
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
        calls.left(client);
      });

      socket.on('message', async (data) => {
        try {
          const event = parse(String(data));
          if (event?.type === 'typing' && typeof event.to === 'string') {
            const typing = { type: 'typing', from: user.id, typing: event.typing === true };
            if (isGroup(event.to)) {
              const group = await audience(db, user.id, event.to);
              if (group) hub.send(group.people.filter((id) => id !== user.id), { ...typing, chat: event.to });
              return;
            }
            if (await isBlocked(db, chatIdFor(user.id, event.to))) return;
            hub.send([event.to], typing);
          } else if (event?.type === 'ping') {
            if (!(await findSession(db, token))) return socket.close(SIGNED_OUT);
            socket.send('{"type":"pong"}');
            if (event.active === true) await markSeen(user.id);
          } else if (typeof event?.type === 'string' && event.type.startsWith('call-')) await calls.handle(client, user, event);
        } catch (error) {
          report(error);
        }
      });

      sendSnapshot().catch((error) => {
        report(error);
        socket.close(1011);
      });

      async function sendSnapshot() {
        const [contacts, chats, starred] = await Promise.all([listContacts(db, user.id), listChats(db, user.id), listStars(db, user.id)]);
        // People rung into a call they are in keep their names when the connection comes back.
        const unknown = calls.peopleFor(user.id).filter((id) => !contacts.some((contact) => contact.id === id));
        if (unknown.length) {
          const { rows } = await db.query<UserRow>('select * from users where id = any($1) and deleted_at is null', [unknown]);
          contacts.push(...rows.map(toStranger));
        }
        socket.send(JSON.stringify({ type: 'snapshot', contacts, chats, starred, calls: calls.listFor(user.id) }));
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
