import { randomUUID, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { fail, type Context } from './app.ts';
import { inTransaction } from './db.ts';
import type { GoogleProfile } from './google.ts';
import { checkPassword, hashPassword } from './passwords.ts';
import { createSession, endSession, extendSession, hashToken, newToken, SESSION_DAYS, sessionId } from './sessions.ts';
import { toContact, type UserRow } from './users.ts';

const GOOGLE_COOKIE = 'hike_google';
const EMAIL = { type: 'string', maxLength: 254, pattern: '^\\s*[^@\\s]+@[^@\\s]+\\.[^@\\s]+\\s*$' };
const NAME = { type: 'string', maxLength: 50, pattern: '\\S' };
const NEW_PASSWORD = { type: 'string', minLength: 8, maxLength: 200 };

const body = (properties: Record<string, object>) => ({
  body: { type: 'object', required: Object.keys(properties), properties },
});
const cleanEmail = (email: string) => email.trim().toLowerCase();
const perVisitor = (max: number) => ({ rateLimit: { max, timeWindow: '5 minutes' } });

export async function authRoutes(app: FastifyInstance, context: Context) {
  const { db, hub, config, mail, google, cookieName, requireUser } = context;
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
    const token = request.cookies[cookieName];
    const userId = token && (await endSession(db, token));
    if (token && userId) hub.signOut(userId, sessionId(token));
  }

  async function enter(request: FastifyRequest, reply: FastifyReply, userId: string) {
    await leave(request);
    setSession(reply, await createSession(db, userId));
    const { rows } = await db.query<UserRow>('update users set last_seen = now() where id = $1 returning *', [userId]);
    const contact = toContact(rows[0]);
    hub.sendAll({ type: 'contact', contact });
    return contact;
  }

  app.get('/api/options', async () => ({ google: !!google, reset: !!mail }));

  app.post<{ Body: { name: string; email: string; password: string } }>(
    '/api/auth/signup',
    { schema: body({ name: NAME, email: EMAIL, password: NEW_PASSWORD }), config: perVisitor(10) },
    async (request, reply) => {
      const { name, email, password } = request.body;
      const { rows } = await db.query<{ id: string }>(
        `insert into users (id, email, display_name, password_hash) values ($1, $2, $3, $4)
         on conflict (email) do nothing returning id`,
        [randomUUID(), cleanEmail(email), name.trim(), await hashPassword(password)]
      );
      if (!rows[0]) return fail(reply, 409, 'email-taken');
      return enter(request, reply, rows[0].id);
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
    setSession(reply, request.token);
    return toContact(request.user);
  });

  app.patch<{ Body: { name: string } }>(
    '/api/me',
    { schema: body({ name: NAME }), preHandler: requireUser },
    async (request) => {
      const { rows } = await db.query<UserRow>('update users set display_name = $2 where id = $1 returning *', [
        request.user.id,
        request.body.name.trim(),
      ]);
      const contact = toContact(rows[0]);
      hub.sendAll({ type: 'contact', contact });
      return contact;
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

  app.get('/api/auth/google', { config: perVisitor(30) }, async (_request, reply) => {
    const state = newToken();
    const verifier = newToken();
    reply.setCookie(GOOGLE_COOKIE, `${state}.${verifier}`, { ...cookie, path: '/api/auth/google', maxAge: 600 });
    return reply.redirect(google.startUrl(state, verifier));
  });

  app.get<{ Querystring: { code?: string; state?: string } }>(
    '/api/auth/google/callback',
    { config: perVisitor(30) },
    async (request, reply) => {
      const [state = '', verifier = ''] = (request.cookies[GOOGLE_COOKIE] ?? '').split('.');
      reply.clearCookie(GOOGLE_COOKIE, { ...cookie, path: '/api/auth/google' });
      const { code } = request.query;
      const ours =
        !!state && timingSafeEqual(hashToken(state), hashToken(String(request.query.state ?? '')));
      if (!ours || !code) return reply.redirect('/#error=google');
      try {
        const profile = await google.finish(code, verifier);
        if (!profile) return reply.redirect('/#error=google');
        await enter(request, reply, await googleUser(profile));
        return reply.redirect('/');
      } catch (error) {
        request.log.error(error);
        return reply.redirect('/#error=google');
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
