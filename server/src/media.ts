import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { fail, type Context } from './app.ts';
import { announce, type UserRow } from './users.ts';

export const MAX_AVATAR = 512 * 1024;
const MAX_GIF = 5 * 1024 * 1024;
/** Pictures never change under the same address. */
export const FOREVER = 'private, max-age=31536000, immutable';

/** Where a GIF message may point, followed by its size. Anything else could be used to track whoever opens the chat. */
export const GIF_ADDRESS =
  /^(\/api\/gifs\/[0-9a-f-]{36}|https:\/\/(?:media\d?|i)\.giphy\.com\/[^\s#]+|https:\/\/fonts\.gstatic\.com\/s\/e\/notoemoji\/latest\/[0-9a-f_]+\/512\.webp)#[1-9]\d{0,3}x[1-9]\d{0,3}$/;

/** A JPEG that arrived as base64, or null if it's something else or too big. */
export function readJpeg(base64: string, max: number) {
  const bytes = Buffer.from(base64, 'base64');
  return bytes.length <= max && bytes.toString('hex', 0, 3) === 'ffd8ff' ? bytes : null;
}

const dataBody = { body: { type: 'object', required: ['data'], properties: { data: { type: 'string' } } } };

export async function mediaRoutes(app: FastifyInstance, { db, hub, config, requireUser }: Context) {
  app.addHook('preHandler', requireUser);

  const limit = (name: string, max: number, timeWindow: string) => ({
    rateLimit: { max, timeWindow, hook: 'preHandler' as const, keyGenerator: (r: { user: { id: string } }) => `${name}:${r.user.id}` },
  });

  app.put<{ Body: { data: string } }>(
    '/api/me/photo',
    { bodyLimit: 1024 * 1024, schema: dataBody, config: limit('avatar', 30, '1 hour') },
    async (request, reply) => {
      const jpeg = readJpeg(request.body.data, MAX_AVATAR);
      if (!jpeg) return fail(reply, 400, 'bad-photo');
      const key = randomUUID();
      const { rows } = await db.query<UserRow>(
        `with photo as (
           insert into user_photos values ($1, $2, $3) on conflict (user_id) do update set key = excluded.key, jpeg = excluded.jpeg
         )
         update users set photo_url = '/api/photos/' || $2 where id = $1 returning *`,
        [request.user.id, key, jpeg]
      );
      return announce(db, hub, rows[0]);
    }
  );

  app.delete('/api/me/photo', async (request) => {
    const { rows } = await db.query<UserRow>(
      `with photo as (delete from user_photos where user_id = $1)
       update users set photo_url = '' where id = $1 returning *`,
      [request.user.id]
    );
    return announce(db, hub, rows[0]);
  });

  // The keys can't be guessed, so only people who were shown a picture or GIF can open it.
  app.get<{ Params: { key: string } }>('/api/photos/:key', { config: { media: true } }, async (request, reply) => {
    const { rows } = await db.query<{ jpeg: Buffer }>(
      'select jpeg from user_photos where key = $1 union all select jpeg from chat_photos where key = $1',
      [request.params.key]
    );
    if (!rows[0]) return fail(reply, 404, 'not-found');
    return reply.headers({ 'content-type': 'image/jpeg', 'cache-control': FOREVER }).send(rows[0].jpeg);
  });

  app.get<{ Params: { id: string } }>('/api/gifs/:id', { config: { media: true } }, async (request, reply) => {
    const { rows } = await db.query<{ gif: Buffer }>('select gif from gifs where id = $1', [request.params.id]);
    if (!rows[0]) return fail(reply, 404, 'not-found');
    return reply.headers({ 'content-type': 'image/gif', 'cache-control': FOREVER }).send(rows[0].gif);
  });

  /** Saves a GIF from someone's device. Answers with the text of a message that shows it. */
  app.post<{ Body: { data: string } }>(
    '/api/gifs',
    { bodyLimit: 7 * 1024 * 1024, schema: dataBody, config: limit('gif', 40, '1 day') },
    async (request, reply) => {
      const gif = Buffer.from(request.body.data, 'base64');
      if (gif.length > MAX_GIF) return fail(reply, 400, 'gif-too-big');
      if (gif.length < 14 || !/^GIF8[79]a$/.test(gif.toString('latin1', 0, 6))) return fail(reply, 400, 'bad-gif');
      const [width, height] = [gif.readUInt16LE(6), gif.readUInt16LE(8)];
      const id = randomUUID();
      const text = `/api/gifs/${id}#${width}x${height}`;
      if (!GIF_ADDRESS.test(text)) return fail(reply, 400, 'bad-gif');
      await db.query('insert into gifs (id, owner_id, gif) values ($1, $2, $3)', [id, request.user.id, gif]);
      return { text };
    }
  );

  /** GIPHY wants searches to come straight from the app, so signed-in people get the key. Empty means no search. */
  app.get('/api/gif-search', async () => ({ key: config.giphyKey }));
}
