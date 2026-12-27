import { randomUUID, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { fail, isPhoneApp, type Context } from './app.ts';
import { inTransaction } from './db.ts';
import type { GoogleProfile } from './google.ts';
import { leaveGroup } from './groups.ts';
import { checkPassword, hashPassword } from './passwords.ts';
import { createSession, endOthers, endSession, extendSession, hashToken, newToken, SESSION_DAYS, sessionId } from './sessions.ts';
import { announce, cleanPhone, cleanUsername, toMe, withUsername, type UserRow } from './users.ts';

const GOOGLE_COOKIE = 'hike_google';
/** Opens the phone app from its browser window. */
const APP_ADDRESS = 'com.hatrigt.hike://signed-in';
const EMAIL = { type: 'string', maxLength: 254, pattern: '^\\s*[^@\\s]+@[^@\\s]+\\.[^@\\s]+\\s*$' };
const NAME = { type: 'string', maxLength: 50, pattern: '\\S' };
const NEW_PASSWORD = { type: 'string', minLength: 8, maxLength: 200 };

const body = (properties: Record<string, object>) => ({
  body: { type: 'object', required: Object.keys(properties), properties },
});
const cleanEmail = (email: string) => email.trim().toLowerCase();
/** What someone else already uses, if that is why saving a person failed. */
const takenCode = (error: unknown) => {
  const { code, constraint } = error as { code?: string; constraint?: string };
  if (code !== '23505') return null;
  return constraint === 'users_phone_key' ? 'phone-taken' : constraint === 'users_email_key' ? 'email-taken' : 'username-taken';
};
const perVisitor = (max: number) => ({ rateLimit: { max, timeWindow: '5 minutes' } });

export async function authRoutes(app: FastifyInstance, context: Context) {
  const { db, hub, config, mail, google, cookieName, tokenOf, requireUser } = context;
  const secure = config.publicUrl.startsWith('https://');
  const cookie = { path: '/', httpOnly: true, secure, sameSite: 'lax' } as const;

  // Also limited per account, for guesses that come from many addresses.
  const perAccount = app.createRateLimit({
    max: 20,
    timeWindow: '15 minutes',
    keyGenerator: (request) => `account:${cleanEmail((request.body as { email: string }).email)}`,
  });

  const setSession = (reply: FastifyReply, token: string) =>
    reply.setCookie(cookieName, token, { ...cookie, maxAge: SESSION_DAYS * 86_400 });

  async function leave(request: FastifyRequest) {
    const token = tokenOf(request);
    const userId = token && (await endSession(db, token));
    if (token && userId) hub.signOut(userId, sessionId(token));
  }

  async function enter(request: FastifyRequest, reply: FastifyReply, userId: string) {
    await leave(request);
    const { token, mediaKey } = await createSession(db, userId);
    // The phone apps keep these in the phone's own safe.
    if (isPhoneApp(request)) reply.header('hike-session', `${token} ${mediaKey}`);
    else setSession(reply, token);
    const { rows } = await db.query<UserRow>('update users set last_seen = now() where id = $1 returning *', [userId]);
    return announce(db, hub, await withUsername(db, rows[0]));
  }

  app.get('/api/options', async () => ({ google: !!google, reset: !!mail }));

  /** Lets the sign-up form say early on that a username is taken. */
  app.get<{ Params: { username: string } }>('/api/usernames/:username', { config: perVisitor(100) }, async (request, reply) => {
    const username = cleanUsername(request.params.username);
    if (!username) return fail(reply, 400, 'bad-username');
    const { rowCount } = await db.query('select 1 from users where username = $1', [username]);
    return { free: !rowCount };
  });

  app.post<{ Body: { name: string; username: string; email: string; password: string } }>(
    '/api/auth/signup',
    {
      schema: body({ name: NAME, username: { type: 'string', maxLength: 50 }, email: EMAIL, password: NEW_PASSWORD }),
      config: perVisitor(10),
    },
    async (request, reply) => {
      const { name, email, password } = request.body;
      const username = cleanUsername(request.body.username);
      if (!username) return fail(reply, 400, 'bad-username');
      const id = randomUUID();
      try {
        await db.query('insert into users (id, email, display_name, username, password_hash) values ($1, $2, $3, $4, $5)', [
          id,
          cleanEmail(email),
          name.trim(),
          username,
          await hashPassword(password),
        ]);
      } catch (error) {
        const code = takenCode(error);
        if (!code) throw error;
        return fail(reply, 409, code);
      }
      return enter(request, reply, id);
    }
  );

  app.post<{ Body: { email: string; password: string } }>(
    '/api/auth/signin',
    { schema: body({ email: EMAIL, password: { type: 'string', maxLength: 200 } }), config: perVisitor(30) },
    async (request, reply) => {
      const limit = await perAccount(request);
      if (!limit.isAllowed && limit.isExceeded) return fail(reply, 429, 'too-many-requests');
      const { email, password } = request.body;
      const { rows } = await db.query<UserRow>('select * from users where email = $1', [cleanEmail(email)]);
      const user = rows[0];
      const { ok, outdated } = await checkPassword(password, user?.password_hash, config.firebaseHash);
      if (!ok) return fail(reply, 401, 'wrong-password');
      if (outdated) {
        await db.query('update users set password_hash = $2 where id = $1', [user.id, await hashPassword(password)]);
      }
      return enter(request, reply, user.id);
    }
  );

  app.post('/api/auth/signout', async (request, reply) => {
    await leave(request);
    return reply.clearCookie(cookieName, cookie).code(204).send();
  });

  app.get('/api/me', { preHandler: requireUser }, async (request, reply) => {
    await extendSession(db, request.token);
    if (!isPhoneApp(request)) setSession(reply, request.token);
    return toMe(await withUsername(db, request.user));
  });

  app.patch<{ Body: { name?: string; username?: string; phone?: string; about?: string; hideSeen?: boolean; hideRead?: boolean } }>(
    '/api/me',
    {
      schema: {
        body: {
          type: 'object',
          properties: {
            name: NAME,
            username: { type: 'string', maxLength: 50 },
            phone: { type: 'string', maxLength: 40 },
            about: { type: 'string', maxLength: 140 },
            hideSeen: { type: 'boolean' },
            hideRead: { type: 'boolean' },
          },
        },
      },
      preHandler: requireUser,
      config: perVisitor(60),
    },
    async (request, reply) => {
      const { user, body } = request;
      const name = body.name?.trim() ?? user.display_name;
      const username = body.username === undefined ? user.username : cleanUsername(body.username);
      const phone = body.phone === undefined ? user.phone : body.phone.trim() ? cleanPhone(body.phone) : null;
      if (body.username !== undefined && !username) return fail(reply, 400, 'bad-username');
      if (body.phone?.trim() && !phone) return fail(reply, 400, 'bad-phone');
      try {
        const { rows } = await db.query<UserRow>(
          `update users set display_name = $2, username = $3, phone = $4, username_suggested = username_suggested and not $5,
             about = $6, hide_seen = $7, hide_read = $8
           where id = $1 returning *`,
          [user.id, name, username, phone, body.username !== undefined, body.about?.replaceAll('\0', '').trim() ?? user.about, body.hideSeen ?? user.hide_seen, body.hideRead ?? user.hide_read]
        );
        return announce(db, hub, rows[0]);
      } catch (error) {
        const code = takenCode(error);
        if (!code) throw error;
        return fail(reply, 409, code);
      }
    }
  );

  /** Asks for the password again before something that can't be undone. People who only use Google have none. */
  async function isReally(request: FastifyRequest, password = '') {
    const { user } = request;
    if (!user.password_hash) return true;
    return (await checkPassword(password, user.password_hash, config.firebaseHash)).ok;
  }

  app.put<{ Body: { current?: string; password: string } }>(
    '/api/me/password',
    {
      schema: { body: { type: 'object', required: ['password'], properties: { current: { type: 'string', maxLength: 200 }, password: NEW_PASSWORD } } },
      preHandler: requireUser,
      config: perVisitor(10),
    },
    async (request, reply) => {
      const { user, token } = request;
      if (!(await isReally(request, request.body.current))) return fail(reply, 403, 'wrong-password');
      const { rows } = await db.query<UserRow>('update users set password_hash = $2 where id = $1 returning *', [user.id, await hashPassword(request.body.password)]);
      // Whoever knew the old one is out.
      await endOthers(db, user.id, token);
      hub.signOutOthers(user.id, sessionId(token));
      return toMe(rows[0]);
    }
  );

  /** Deletes the account and everything only its owner had. The people they wrote to keep their chats, with "Deleted account". */
  app.post<{ Body: { password?: string } }>(
    '/api/me/delete',
    {
      schema: { body: { type: 'object', properties: { password: { type: 'string', maxLength: 200 } } } },
      preHandler: requireUser,
      config: perVisitor(10),
    },
    async (request, reply) => {
      const me = request.user.id;
      if (!(await isReally(request, request.body.password))) return fail(reply, 403, 'wrong-password');
      const { rows: groups } = await db.query<{ id: string }>(
        'select c.id from chats c join chat_members m on m.chat_id = c.id where c.name is not null and m.user_id = $1 and m.left_at is null',
        [me]
      );
      for (const { id } of groups) await leaveGroup(db, hub, id, me, me);
      const user = await inTransaction(db, async (client) => {
        for (const [table, column] of [
          ['posts', 'author_id'], ['comments', 'author_id'], ['likes', 'user_id'], ['story_views', 'user_id'], ['user_photos', 'user_id'],
          ['stars', 'user_id'], ['hidden_messages', 'user_id'], ['password_resets', 'user_id'], ['sessions', 'user_id'],
        ]) await client.query(`delete from ${table} where ${column} = $1`, [me]);
        const { rows } = await client.query<UserRow>(
          `update users set email = $2, email_verified = false, display_name = 'Deleted account', username = null, username_suggested = false, phone = null,
             photo_url = '', about = '', password_hash = null, google_id = null, last_seen = null, deleted_at = now()
           where id = $1 returning *`,
          [me, `deleted-${randomUUID()}@hike.invalid`]
        );
        return rows[0];
      });
      await announce(db, hub, user);
      hub.signOut(me);
      return reply.clearCookie(cookieName, cookie).code(204).send();
    }
  );

  app.post<{ Body: { email: string } }>(
    '/api/auth/forgot',
    { schema: body({ email: EMAIL }), config: perVisitor(5) },
    async (request, reply) => {
      if (!mail) return fail(reply, 503, 'reset-off');
      const email = cleanEmail(request.body.email);
      const send = async () => {
        const token = newToken();
        const { rowCount } = await db.query(
          `insert into password_resets select $1, id, now() + interval '1 hour' from users where email = $2`,
          [hashToken(token), email]
        );
        if (!rowCount) return;
        const base = config.publicUrl || request.headers.origin;
        // After the # so the token never reaches server logs.
        const link = `${base}/#reset=${token}`;
        await mail(
          email,
          'Choose a new Hike password',
          `Open this link to choose a new Hike password. It works once, for one hour.\n\n${link}\n\nIf you didn’t ask for this, you can ignore this email.`
        );
      };
      // Not awaited, so the response time doesn't reveal whether the account exists.
      send().catch((error) => request.log.error(error, 'Could not send a reset email'));
      return reply.code(204).send();
    }
  );

  app.post<{ Body: { token: string; password: string } }>(
    '/api/auth/reset',
    { schema: body({ token: { type: 'string', maxLength: 100 }, password: NEW_PASSWORD }), config: perVisitor(10) },
    async (request, reply) => {
      const hash = await hashPassword(request.body.password);
      const userId = await inTransaction(db, async (client) => {
        const { rows } = await client.query<{ user_id: string }>(
          'delete from password_resets where token_hash = $1 and expires_at > now() returning user_id',
          [hashToken(request.body.token)]
        );
        if (!rows[0]) return null;
        const id = rows[0].user_id;
        await client.query('update users set password_hash = $2, email_verified = true where id = $1', [id, hash]);
        await client.query('delete from password_resets where user_id = $1', [id]);
        await client.query('delete from sessions where user_id = $1', [id]);
        return id;
      });
      if (!userId) return fail(reply, 400, 'reset-expired');
      hub.signOut(userId);
      return enter(request, reply, userId);
    }
  );

  if (!google) return;

  /**
   * Google doesn't allow its sign-in page inside apps, so the phone apps open a browser window and get a code back.
   * Another app could catch that code, so it only works together with the secret whose hash came in `app`.
   */
  const handovers = new Map<string, { userId: string; challenge: string; until: number }>();

  app.post<{ Body: { code: string; secret: string } }>(
    '/api/auth/app',
    { schema: body({ code: { type: 'string', maxLength: 100 }, secret: { type: 'string', maxLength: 100 } }), config: perVisitor(30) },
    async (request, reply) => {
      const { code, secret } = request.body;
      const found = handovers.get(code);
      handovers.delete(code);
      if (!found || found.until < Date.now() || hashToken(secret).toString('hex') !== found.challenge) return fail(reply, 400, 'google');
      return enter(request, reply, found.userId);
    }
  );

  app.get<{ Querystring: { app?: string } }>('/api/auth/google', { config: perVisitor(30) }, async (request, reply) => {
    const state = newToken();
    const verifier = newToken();
    const challenge = /^[0-9a-f]{64}$/.exec(String(request.query.app ?? ''))?.[0] ?? '';
    reply.setCookie(GOOGLE_COOKIE, `${state}.${verifier}.${challenge}`, { ...cookie, path: '/api/auth/google', maxAge: 600 });
    return reply.redirect(google.startUrl(state, verifier));
  });

  app.get<{ Querystring: { code?: string; state?: string } }>(
    '/api/auth/google/callback',
    { config: perVisitor(30) },
    async (request, reply) => {
      const [state = '', verifier = '', challenge = ''] = (request.cookies[GOOGLE_COOKIE] ?? '').split('.');
      reply.clearCookie(GOOGLE_COOKIE, { ...cookie, path: '/api/auth/google' });
      const { code } = request.query;
      const ours =
        !!state && timingSafeEqual(hashToken(state), hashToken(String(request.query.state ?? '')));
      const failed = challenge ? `${APP_ADDRESS}?error=google` : '/#error=google';
      if (!ours || !code) return reply.redirect(failed);
      try {
        const profile = await google.finish(code, verifier);
        if (!profile) return reply.redirect(failed);
        const userId = await googleUser(profile);
        if (challenge) {
          const now = Date.now();
          handovers.forEach(({ until }, old) => until < now && handovers.delete(old));
          const handover = newToken();
          handovers.set(handover, { userId, challenge, until: now + 120_000 });
          return reply.redirect(`${APP_ADDRESS}?code=${handover}`);
        }
        await enter(request, reply, userId);
        return reply.redirect('/');
      } catch (error) {
        request.log.error(error);
        return reply.redirect(failed);
      }
    }
  );

  /** Finds the account for a Google login, links one with the same email, or creates one. */
  async function googleUser(profile: GoogleProfile) {
    const known = await db.query<UserRow>('select * from users where google_id = $1', [profile.sub]);
    if (known.rows[0]) return known.rows[0].id;
    const { rows } = await db.query<UserRow>('select * from users where email = $1', [profile.email]);
    const user = rows[0];
    if (user) {
      // Someone else may have signed up with this address. Google proves who owns it, so lock them out.
      if (!user.email_verified) {
        await db.query('delete from sessions where user_id = $1', [user.id]);
        hub.signOut(user.id);
      }
      await db.query(
        `update users set google_id = $2, email_verified = true,
           password_hash = case when email_verified then password_hash end,
           photo_url = case when photo_url = '' then $3 else photo_url end
         where id = $1`,
        [user.id, profile.sub, profile.picture]
      );
      return user.id;
    }
    const id = randomUUID();
    await db.query(
      `insert into users (id, email, email_verified, display_name, photo_url, google_id)
       values ($1, $2, true, $3, $4, $5)`,
      [id, profile.email, (profile.name.trim() || profile.email.split('@')[0]).slice(0, 50), profile.picture, profile.sub]
    );
    return id;
  }
}
