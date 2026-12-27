import fastifyCookie from '@fastify/cookie';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import fastifyWebsocket from '@fastify/websocket';
import Fastify, { type FastifyReply, type FastifyRequest, type FastifyServerOptions } from 'fastify';
import { authRoutes } from './auth.ts';
import { createCalls, type Calls } from './calls.ts';
import { chatRoutes } from './chat.ts';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { fileRoutes } from './files.ts';
import { groupRoutes } from './groups.ts';
import { createGoogle, type GoogleLogin } from './google.ts';
import { Hub } from './hub.ts';
import { liveRoutes } from './live.ts';
import { createMailer, type SendMail } from './mail.ts';
import { mediaRoutes } from './media.ts';
import type { SendToPhone } from './fcm.ts';
import { createPush, pushRoutes, type SendPush } from './push.ts';
import { findByMediaKey, findSession } from './sessions.ts';
import { timelineRoutes } from './timeline.ts';
import type { UserRow } from './users.ts';

declare module 'fastify' {
  interface FastifyRequest {
    user: UserRow;
    token: string;
  }
  interface FastifyContextConfig {
    /** Also opens with a media key in the address, because the phone apps can't add headers to a picture. */
    media?: boolean;
  }
}

export interface Context {
  db: Db;
  hub: Hub;
  config: Config;
  mail: SendMail | null;
  push: Awaited<ReturnType<typeof createPush>>;
  calls: Calls;
  google: GoogleLogin | null;
  /** Who is asking: a phone app sends a token, a browser its cookie. */
  tokenOf: (request: FastifyRequest) => string;
  cookieName: string;
  requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;
}

/** An error the app has a message for. */
export const fail = (reply: FastifyReply, status: number, code: string) => reply.code(status).send({ code });

/** Pages inside the phone apps. Any page can claim to be on localhost, so cookies never count for these. */
const APP_ORIGINS = ['https://localhost', 'capacitor://localhost'];
export const isPhoneApp = (request: FastifyRequest) => APP_ORIGINS.includes(request.headers.origin ?? '');

const CSP = [
  "default-src 'self'",
  "img-src 'self' https: data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self' https://api.giphy.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export interface Extras {
  mail?: SendMail;
  push?: SendPush;
  phonePush?: SendToPhone;
  google?: GoogleLogin;
  logger?: boolean;
  /** How long a call rings, in milliseconds. */
  ringFor?: number;
}

export async function buildApp(db: Db, config: Config, extras: Extras = {}) {
  const options: FastifyServerOptions = {
    logger: extras.logger ? { level: 'warn' } : false,
    trustProxy: (_address, hop) => hop < config.trustProxy,
    bodyLimit: 128 * 1024,
  };
  const app = Fastify(options);
  const secure = config.publicUrl.startsWith('https://');
  const cookieName = secure ? '__Host-hike_session' : 'hike_session';
  const tokenOf = (request: FastifyRequest) => {
    const bearer = /^Bearer (\S+)$/.exec(request.headers.authorization ?? '')?.[1];
    if (bearer) return bearer;
    // A live connection can't have headers either, but it can name protocols: "hike", then the token.
    if (isPhoneApp(request)) return /^hike, ?(\S+)$/.exec(request.headers['sec-websocket-protocol'] ?? '')?.[1] ?? '';
    return request.cookies[cookieName] ?? '';
  };
  const hub = new Hub();
  const push = await createPush(db, config, extras.push, extras.phonePush);
  const context: Context = {
    db,
    hub,
    config,
    mail: extras.mail ?? createMailer(config),
    push,
    calls: createCalls(db, hub, config, push, extras.ringFor),
    google:
      extras.google ??
      (config.google && createGoogle(config.google, `${config.publicUrl}/api/auth/google/callback`)),
    tokenOf,
    cookieName,
    requireUser: async (request, reply) => {
      const { key } = request.query as { key?: unknown };
      if (request.routeOptions.config.media && typeof key === 'string') {
        const owner = await findByMediaKey(db, key);
        if (!owner) return fail(reply, 401, 'signed-out');
        request.user = owner;
        return;
      }
      const token = tokenOf(request);
      const user = token ? await findSession(db, token) : null;
      if (!user) return fail(reply, 401, 'signed-out');
      request.user = user;
      request.token = token;
    },
  };

  app.decorateRequest('user');
  app.decorateRequest('token', '');
  await app.register(fastifyCookie);
  await app.register(fastifyRateLimit, { global: false });
  // Mostly a few words. What two devices tell each other to start a call is longer.
  await app.register(fastifyWebsocket, { options: { maxPayload: 64 * 1024 } });

  // Cookies are sent automatically, so make sure the request comes from our own pages.
  app.addHook('onRequest', async (request, reply) => {
    reply.headers({
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': CSP,
      ...(secure && { 'strict-transport-security': 'max-age=31536000' }),
    });
    if (request.url.startsWith('/api/')) reply.header('cache-control', 'no-store');
    if (isPhoneApp(request)) {
      reply.headers({ 'access-control-allow-origin': request.headers.origin, 'access-control-expose-headers': 'hike-session', vary: 'origin' });
      if (request.method === 'OPTIONS') {
        reply.headers({
          'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE',
          'access-control-allow-headers': 'authorization, content-type',
          'access-control-max-age': '7200',
        });
        return reply.code(204).send();
      }
      return;
    }
    if ((request.method === 'GET' || request.method === 'HEAD') && !request.headers.upgrade) return;
    const origin = request.headers.origin ?? '';
    const own = config.publicUrl
      ? origin === config.publicUrl
      : URL.parse(origin)?.host === request.headers.host;
    if (!own) return fail(reply, 403, 'wrong-origin');
  });

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return fail(reply, status, status === 429 ? 'too-many-requests' : status < 500 ? 'invalid' : 'server-error');
  });

  app.get('/api/health', async () => {
    await db.query('select 1');
    return { ok: true };
  });
  await app.register((scope) => authRoutes(scope, context));
  await app.register((scope) => chatRoutes(scope, context));
  await app.register((scope) => groupRoutes(scope, context));
  await app.register((scope) => pushRoutes(scope, context));
  await app.register((scope) => timelineRoutes(scope, context));
  await app.register((scope) => mediaRoutes(scope, context));
  await app.register((scope) => fileRoutes(scope, context));
  await app.register((scope) => liveRoutes(scope, context));

  if (config.webRoot) {
    await app.register(fastifyStatic, {
      root: config.webRoot,
      setHeaders: (reply, path) => {
        // Build files have a hash in their name. Everything else must be checked for a new version.
        const hashed = /[\\/]assets[\\/]/.test(path);
        reply.header('cache-control', hashed ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }
  app.setNotFoundHandler((request, reply) => {
    const isPage = request.method === 'GET' && request.headers.accept?.includes('text/html');
    if (config.webRoot && isPage && !request.url.startsWith('/api/')) return reply.sendFile('index.html');
    return fail(reply, 404, 'not-found');
  });

  app.addHook('preClose', async () => {
    context.calls.close();
    context.hub.closeAll();
  });
  return app;
}
