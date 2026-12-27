import type { FastifyInstance } from 'fastify';
import webpush, { type PushSubscription } from 'web-push';
import { fail, type Context } from './app.ts';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { createFcm, type SendToPhone } from './fcm.ts';
import { chatIdOf, isGroup, type toMessage } from './messages.ts';
import { hashToken } from './sessions.ts';
import type { UserRow } from './users.ts';

/** Browsers bring their own address to send to. Only the ones run by browser makers are used, so it can't be pointed at anything else. */
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
/** Old news isn't worth waking a phone for. */
const KEEP_FOR = 86_400;

export type SendPush = (to: PushSubscription, payload: string) => Promise<unknown>;

export function isPushAddress(address: string) {
  const url = URL.parse(address);
  return url?.protocol === 'https:' && !url.port && !url.username && PUSH_HOSTS.test(url.hostname);
}

/** The server's own key pair. Made once, because browsers only accept messages from the key they signed up with. */
async function readKeys(db: Db) {
  await db.query(`insert into server_values (name, value) values ('push-keys', $1) on conflict do nothing`, [webpush.generateVAPIDKeys()]);
  const { rows } = await db.query<{ value: { publicKey: string; privateKey: string } }>(`select value from server_values where name = 'push-keys'`);
  return rows[0].value;
}

const WORDS: Record<string, string> = {
  sticker: 'Sticker', nudge: 'Nudged you', gif: 'GIF', photo: 'Photo', video: 'Video', file: 'Document', voice: 'Voice message', location: 'Location',
};

export async function createPush(db: Db, config: Config, custom?: SendPush, customPhone?: SendToPhone) {
  const keys = await readKeys(db);
  const sendToPhone = customPhone ?? (config.fcm && createFcm(config.fcm, KEEP_FOR));
  const send: SendPush =
    custom ??
    ((to, payload) =>
      webpush.sendNotification(to, payload, {
        TTL: KEEP_FOR,
        urgency: 'high',
        timeout: 10_000,
        vapidDetails: { subject: config.publicUrl.startsWith('https://') ? config.publicUrl : 'https://example.com', ...keys },
      }));

  /** Tells the others about a new message, on every device that asked for it. The app itself keeps quiet while it is open. */
  function notify(from: UserRow, key: string, people: string[], message: ReturnType<typeof toMessage>) {
    const caption = message.kind === 'text' || ['photo', 'video', 'file'].includes(message.kind) ? message.text : '';
    return tell(from, key, people, (caption || message.file?.name && message.kind === 'file' && message.file.name || WORDS[message.kind]).slice(0, 300));
  }

  /** A call that is ringing, or one that was missed. Both take the place of whatever that chat's notification said before. */
  const ring = (from: UserRow, key: string, people: string[], words: string, ringing: boolean) => tell(from, key, people, words, ringing);

  async function tell(from: UserRow, key: string, people: string[], words: string, ringing?: boolean) {
    const { rows } = await db.query<{ endpoint: string; p256dh: string; auth: string; phone: boolean; sound: string | null; group: string | null }>(
      `select p.endpoint, p.p256dh, p.auth, p.phone, p.sound, c.name as "group"
       from (
         select endpoint, user_id, session, p256dh, auth, false as phone, null as sound from push_subscriptions
         union all select token, user_id, session, '', '', true, sound from phones
       ) p
         join sessions s on s.token_hash = p.session and s.expires_at > now()
         join chats c on c.id = $1
         join chat_members m on m.chat_id = c.id and m.user_id = p.user_id and m.left_at is null
       where p.user_id = any($2) and p.user_id <> $3 and not m.muted and not m.archived`,
      [chatIdOf(from.id, key), people, from.id]
    );
    if (!rows.length) return;
    await Promise.all(
      rows.map(async ({ endpoint, p256dh, auth, phone, sound, group }) => {
        const note = {
          chat: isGroup(key) ? key : from.id,
          title: group ?? from.display_name,
          body: group ? `${from.display_name.split(' ')[0]}: ${words}` : words,
          ...(ringing !== undefined && { ring: ringing }),
        };
        try {
          if (!phone) await send({ endpoint, keys: { p256dh, auth } }, JSON.stringify(note));
          else if (sendToPhone && !(await sendToPhone(endpoint, { ...note, sound }))) await db.query('delete from phones where token = $1', [endpoint]);
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          // The browser no longer wants them.
          if (status === 404 || status === 410) await db.query('delete from push_subscriptions where endpoint = $1', [endpoint]);
          else console.error('Could not send a notification:', status ?? (error as Error).message);
        }
      })
    );
  }
  return { publicKey: keys.publicKey, phones: !!sendToPhone, notify, ring };
}

export async function pushRoutes(app: FastifyInstance, { db, push, requireUser }: Context) {
  app.addHook('preHandler', requireUser);

  app.get('/api/push', async () => ({ key: push.publicKey, phones: push.phones }));

  app.put<{ Body: { token: string; sound?: string } }>(
    '/api/push/phone',
    {
      schema: { body: { type: 'object', required: ['token'], properties: { token: { type: 'string', pattern: '^[A-Za-z0-9_:-]{20,1000}$' }, sound: { type: 'string', pattern: '^[a-z]{1,20}$' } } } },
      config: { rateLimit: { max: 60, timeWindow: '1 hour', hook: 'preHandler', keyGenerator: (r) => `push:${r.user.id}` } },
    },
    async (request, reply) => {
      await db.query(
        `insert into phones (token, user_id, session, sound) values ($1, $2, $3, $4)
         on conflict (token) do update set user_id = excluded.user_id, session = excluded.session, sound = excluded.sound`,
        [request.body.token, request.user.id, hashToken(request.token), request.body.sound ?? null]
      );
      return reply.code(204).send();
    }
  );

  app.put<{ Body: { endpoint: string; p256dh: string; auth: string } }>(
    '/api/push',
    {
      schema: {
        body: {
          type: 'object',
          required: ['endpoint', 'p256dh', 'auth'],
          properties: {
            endpoint: { type: 'string', maxLength: 1000 },
            p256dh: { type: 'string', pattern: '^[A-Za-z0-9_-]{87}=?$' },
            auth: { type: 'string', pattern: '^[A-Za-z0-9_-]{22}(==)?$' },
          },
        },
      },
      config: { rateLimit: { max: 60, timeWindow: '1 hour', hook: 'preHandler', keyGenerator: (r) => `push:${r.user.id}` } },
    },
    async (request, reply) => {
      const { endpoint, p256dh, auth } = request.body;
      if (!isPushAddress(endpoint)) return fail(reply, 400, 'invalid');
      await db.query(
        `insert into push_subscriptions (endpoint, user_id, session, p256dh, auth) values ($1, $2, $3, $4, $5)
         on conflict (endpoint) do update set user_id = excluded.user_id, session = excluded.session, p256dh = excluded.p256dh, auth = excluded.auth`,
        [endpoint, request.user.id, hashToken(request.token), p256dh, auth]
      );
      return reply.code(204).send();
    }
  );

  /** Stops them on this device. */
  app.delete('/api/push', async (request, reply) => {
    await db.query('delete from push_subscriptions where session = $1', [hashToken(request.token)]);
    await db.query('delete from phones where session = $1', [hashToken(request.token)]);
    return reply.code(204).send();
  });
}
