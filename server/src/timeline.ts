import type { FastifyInstance } from 'fastify';
import { fail, type Context } from './app.ts';
import { readJpeg } from './media.ts';

const PAGE = 20;
const NEW_ID = { type: 'string', pattern: '^[A-Za-z0-9-]{20,64}$' };
/** Photos arrive as JPEG, already made smaller by the app. */
const MAX_PHOTO = 2 * 1024 * 1024;
/** Few enough words to read before a story moves on. */
const MAX_STORY = 200;

/** Backgrounds for stories made of words. */
const STYLES = ['sky', 'candy', 'sunset', 'mint', 'night', 'gold'];

/**
 * Whether user $1 may see post p. People choose their audience by who they write to, so a stranger who
 * finds and messages you doesn't get to see your posts. Stories end after a day.
 */
const VISIBLE = `(p.author_id = $1 or exists (
    select 1 from chat_members me join chat_members them using (chat_id)
    where me.user_id = $1 and them.user_id = p.author_id and them.last_sent_at is not null and not me.blocked and not them.blocked))
  and (p.expires_at is null or p.expires_at > now())`;

const PERSON = `json_build_object('id', u.id, 'displayName', u.display_name, 'photoURL', u.photo_url) as author`;
const POST = `select p.id, p.seq::int, p.expires_at is not null as story, p.text, p.style, p.has_photo as photo, p.created_at as at, ${PERSON},
    (select count(*)::int from likes where post_id = p.id) as likes,
    exists (select 1 from likes where post_id = p.id and user_id = $1) as liked,
    (select count(*)::int from comments where post_id = p.id) as comments,
    exists (select 1 from story_views where post_id = p.id and user_id = $1) as seen,
    case when p.author_id = $1 then (select count(*)::int from story_views where post_id = p.id) else 0 end as views
  from posts p join users u on u.id = p.author_id`;

export async function timelineRoutes(app: FastifyInstance, { db, hub, requireUser }: Context) {
  app.addHook('preHandler', requireUser);

  const limit = (name: string, max: number, timeWindow: string) => ({
    rateLimit: { max, timeWindow, hook: 'preHandler' as const, keyGenerator: (r: { user: { id: string } }) => `${name}:${r.user.id}` },
  });

  /** The author of a post this person may see. */
  async function authorOf(postId: string, userId: string) {
    const { rows } = await db.query<{ author_id: string }>(
      `select author_id from posts p where p.id = $2 and ${VISIBLE}`,
      [userId, postId]
    );
    return rows[0]?.author_id;
  }

  app.get<{ Querystring: { before?: number } }>(
    '/api/timeline',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: { before: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER } },
        },
      },
    },
    async (request) => {
      const me = request.user.id;
      const [posts, stories] = await Promise.all([
        db.query(
          `${POST} where p.expires_at is null and ($2::bigint is null or p.seq < $2) and ${VISIBLE} order by p.seq desc limit ${PAGE + 1}`,
          [me, request.query.before ?? null]
        ),
        db.query(`${POST} where p.expires_at is not null and ${VISIBLE} order by p.seq`, [me]),
      ]);
      return { posts: posts.rows.slice(0, PAGE), hasOlder: posts.rows.length > PAGE, stories: stories.rows };
    }
  );

  app.post<{ Body: { id: string; text?: string; photo?: string; story?: boolean; style?: string } }>(
    '/api/posts',
    {
      bodyLimit: 3 * 1024 * 1024,
      schema: {
        body: {
          type: 'object',
          required: ['id'],
          properties: {
            id: NEW_ID,
            text: { type: 'string', maxLength: 1000 },
            photo: { type: 'string' },
            story: { type: 'boolean' },
            style: { enum: STYLES },
          },
        },
      },
      config: limit('post', 50, '1 day'),
    },
    async (request, reply) => {
      const me = request.user.id;
      const { id, text = '', photo, story = false, style = STYLES[0] } = request.body;
      const bytes = photo ? readJpeg(photo, MAX_PHOTO) : null;
      if (photo && !bytes) return fail(reply, 400, 'bad-photo');
      const words = text.replaceAll('\0', '').trim();
      if ((!bytes && !words) || (story && words.length > MAX_STORY)) return fail(reply, 400, 'invalid');
      await db.query('delete from posts where expires_at < now()');
      const { rowCount } = await db.query(
        `with post as (
           insert into posts (id, author_id, text, has_photo, style, expires_at)
           values ($1, $2, $3, $4::bytea is not null, $5, case when $6 then now() + interval '24 hours' end)
           on conflict (id) do nothing returning id
         ), photo as (
           insert into post_photos select id, $4 from post where $4::bytea is not null
         )
         select id from post`,
        [id, me, words, bytes, story && !bytes ? style : '', story]
      );
      if (rowCount) {
        const { rows } = await db.query<{ id: string }>(
          `select them.user_id as id from chat_members me join chat_members them using (chat_id)
           where me.user_id = $1 and me.last_sent_at is not null and them.user_id <> $1 and not me.blocked and not them.blocked`,
          [me]
        );
        hub.send([me, ...rows.map((row) => row.id)], { type: 'timeline', by: me, about: 'post' });
      }
      return reply.code(204).send();
    }
  );

  app.get<{ Params: { id: string } }>('/api/posts/:id/photo', async (request, reply) => {
    const { rows } = await db.query<{ jpeg: Buffer }>(
      `select jpeg from posts p join post_photos on post_id = p.id where p.id = $2 and ${VISIBLE}`,
      [request.user.id, request.params.id]
    );
    if (!rows[0]) return fail(reply, 404, 'not-found');
    return reply.headers({ 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' }).send(rows[0].jpeg);
  });

  /** Remembers that this person has seen a story. Their own don't count. */
  app.put<{ Params: { id: string } }>('/api/posts/:id/view', async (request, reply) => {
    const me = request.user.id;
    const { id } = request.params;
    const author = await authorOf(id, me);
    if (!author) return fail(reply, 404, 'not-found');
    if (author !== me) {
      const { rowCount } = await db.query('insert into story_views (post_id, user_id) values ($1, $2) on conflict do nothing', [id, me]);
      if (rowCount) hub.send([author, me], { type: 'timeline', by: me, about: 'view' });
    }
    return reply.code(204).send();
  });

  /** Who has seen a story, newest first. Only its author may ask. */
  app.get<{ Params: { id: string } }>('/api/posts/:id/views', async (request, reply) => {
    const { id } = request.params;
    if ((await authorOf(id, request.user.id)) !== request.user.id) return fail(reply, 404, 'not-found');
    const { rows } = await db.query(
      `select v.seen_at as at, ${PERSON} from story_views v join users u on u.id = v.user_id
       where v.post_id = $1 order by v.seen_at desc limit 200`,
      [id]
    );
    return rows;
  });

  app.delete<{ Params: { id: string } }>('/api/posts/:id', async (request, reply) => {
    const me = request.user.id;
    const { rowCount } = await db.query('delete from posts where id = $1 and author_id = $2', [request.params.id, me]);
    if (!rowCount) return fail(reply, 404, 'not-found');
    hub.send([me], { type: 'timeline', by: me, about: 'delete' });
    return reply.code(204).send();
  });

  app.put<{ Params: { id: string }; Body: { liked: boolean } }>(
    '/api/posts/:id/like',
    { schema: { body: { type: 'object', required: ['liked'], properties: { liked: { type: 'boolean' } } } } },
    async (request, reply) => {
      const me = request.user.id;
      const { id } = request.params;
      const author = await authorOf(id, me);
      if (!author) return fail(reply, 404, 'not-found');
      const { rowCount } = request.body.liked
        ? await db.query('insert into likes (post_id, user_id) values ($1, $2) on conflict do nothing', [id, me])
        : await db.query('delete from likes where post_id = $1 and user_id = $2', [id, me]);
      if (rowCount) hub.send([author], { type: 'timeline', by: me, about: request.body.liked ? 'like' : 'unlike' });
      return reply.code(204).send();
    }
  );

  app.get<{ Params: { id: string } }>('/api/posts/:id/comments', async (request, reply) => {
    const { id } = request.params;
    if (!(await authorOf(id, request.user.id))) return fail(reply, 404, 'not-found');
    const { rows } = await db.query(
      `select c.id, c.text, c.created_at as at, ${PERSON} from comments c join users u on u.id = c.author_id
       where c.post_id = $1 order by c.seq desc limit 200`,
      [id]
    );
    return rows.reverse();
  });

  app.post<{ Params: { id: string }; Body: { id: string; text: string } }>(
    '/api/posts/:id/comments',
    {
      schema: {
        body: {
          type: 'object',
          required: ['id', 'text'],
          properties: { id: NEW_ID, text: { type: 'string', pattern: '\\S', maxLength: 500 } },
        },
      },
      config: limit('comment', 30, '1 minute'),
    },
    async (request, reply) => {
      const me = request.user.id;
      const author = await authorOf(request.params.id, me);
      if (!author) return fail(reply, 404, 'not-found');
      const text = request.body.text.replaceAll('\0', '').trim();
      if (!text) return fail(reply, 400, 'invalid');
      const { rowCount } = await db.query(
        'insert into comments (id, post_id, author_id, text) values ($1, $2, $3, $4) on conflict (id) do nothing',
        [request.body.id, request.params.id, me, text]
      );
      if (rowCount) hub.send([author], { type: 'timeline', by: me, about: 'comment' });
      return reply.code(204).send();
    }
  );

  /** You can take back your own comment, or remove anyone's from your own post. */
  app.delete<{ Params: { id: string } }>('/api/comments/:id', async (request, reply) => {
    const { rowCount } = await db.query(
      `delete from comments c using posts p
       where c.id = $1 and p.id = c.post_id and $2 in (c.author_id, p.author_id)`,
      [request.params.id, request.user.id]
    );
    return rowCount ? reply.code(204).send() : fail(reply, 404, 'not-found');
  });

  /** The latest likes and comments from others on this person's posts. */
  app.get('/api/activity', async (request) => {
    const { rows } = await db.query(
      `select a.kind, a.text, a.at, p.id as "postId", p.text as "postText", ${PERSON}
       from (
         select 'like' as kind, post_id, user_id, '' as text, created_at as at from likes
         union all
         select 'comment', post_id, author_id, text, created_at from comments
       ) a join posts p on p.id = a.post_id join users u on u.id = a.user_id
       where p.author_id = $1 and a.user_id <> $1 order by a.at desc limit 30`,
      [request.user.id]
    );
    return rows;
  });
}
