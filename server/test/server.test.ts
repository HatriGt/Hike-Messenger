import assert from 'node:assert/strict';
import { createHash, createVerify, generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import type { FastifyInstance } from 'fastify';
import { WebSocket } from 'ws';
import { buildApp } from '../src/app.ts';
import { readConfig, type Config } from '../src/config.ts';
import { connect, migrate, type Db } from '../src/db.ts';
import { removeUnsent } from '../src/files.ts';
import { createFcm, type PhoneNote } from '../src/fcm.ts';
import { importFirebase } from '../src/firebase-import.ts';
import { createGoogle } from '../src/google.ts';
import { startPostgres } from '../scripts/local-postgres.ts';

// The example from github.com/firebase/scrypt.
const FIREBASE = {
  signerKey: 'jxspr8Ki0RYycVU8zykbdLGjFQ3McFUH0uiiTvC8pVMXAn210wjLNmdZJzxUECKbm0QsEmYUSDzZvpjeJ9WmXA==',
  saltSeparator: 'Bw==',
  rounds: 8,
  memCost: 14,
};
const FIREBASE_USER = {
  password: 'user1password',
  salt: '42xEC+ixf3L2lw==',
  hash: 'lSrfV15cpx95/sZS2W9c9Kp6i/LVgQNDNC/qzrCnh1SAyZvqmZqAjTdn3aoItz+VHjoZilo78198JAdRuid5lQ==',
};

let folder: string;
let postgres: Awaited<ReturnType<typeof startPostgres>>;
let db: Db;
let config: Config;
let app: FastifyInstance;
let base: string;
const mails: { to: string; text: string }[] = [];
const pushes: { to: string; chat: string; title: string; body: string; ring?: boolean }[] = [];

const phoneNotes: ({ token: string } & PhoneNote)[] = [];

const googleClaims: Record<string, unknown> = {};
const googleRequests: URLSearchParams[] = [];
const fakeGoogle = createServer(async (request, response) => {
  let body = '';
  for await (const chunk of request) body += chunk;
  googleRequests.push(new URLSearchParams(body));
  const token = `x.${Buffer.from(JSON.stringify({ aud: 'client', exp: Date.now() / 1000 + 60, ...googleClaims })).toString('base64url')}.x`;
  response.setHeader('content-type', 'application/json').end(JSON.stringify({ id_token: token }));
});

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'hike-test-'));
  postgres = await startPostgres(join(folder, 'db'), Number(process.env.TEST_DB_PORT ?? 5435));
  db = connect(postgres.url);
  await migrate(db);
  await migrate(db); // Running it again must be harmless.
  await new Promise<void>((resolve) => fakeGoogle.listen(0, '127.0.0.1', resolve));
  config = { ...readConfig({ DATABASE_URL: postgres.url }), firebaseHash: FIREBASE, trustProxy: 1, filesDir: join(folder, 'files') };
  app = await buildApp(db, config, {
    mail: async (to, _subject, text) => mails.push({ to, text }),
    push: async (to, payload) => {
      pushes.push({ to: to.endpoint, ...JSON.parse(payload) });
      if (to.endpoint.endsWith('gone')) throw Object.assign(new Error('Gone'), { statusCode: 410 });
    },
    phonePush: async (token, note) => {
      phoneNotes.push({ token, ...note });
      return !token.endsWith('gone');
    },
    ringFor: 1200,
    google: createGoogle(
      { id: 'client', secret: 'secret' },
      'http://localhost/api/auth/google/callback',
      `http://127.0.0.1:${(fakeGoogle.address() as AddressInfo).port}`
    ),
  });
  base = await app.listen({ host: '127.0.0.1', port: 0 });
});

after(async () => {
  await app?.close();
  await db?.end();
  fakeGoogle.close();
  await postgres?.stop();
  await rm(folder, { recursive: true, force: true });
});

/** A browser: keeps cookies and has its own address, so rate limits don't mix between tests. */
class Browser {
  static count = 0;
  cookies = new Map<string, string>();
  ip = `10.0.0.${++Browser.count}`;
  id = '';
  get cookie() {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  }
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const response = await fetch(base + path, {
      method,
      redirect: 'manual',
      headers: {
        origin: base,
        cookie: this.cookie,
        'x-forwarded-for': this.ip,
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const line of response.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(line)!;
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
    const text = await response.text();
    return { status: response.status, headers: response.headers, data: text ? JSON.parse(text) : null };
  }
}

async function join_(name: string) {
  const browser = new Browser();
  const email = `${name}.${randomUUID().slice(0, 8)}@example.com`.toLowerCase();
  const username = `${name}_${randomUUID().slice(0, 8)}`.toLowerCase();
  const { status, data } = await browser.call('POST', '/api/auth/signup', { name, username, email, password: 'correct horse' });
  assert.equal(status, 200);
  browser.id = data.id;
  return Object.assign(browser, { email, username });
}

/** Opens a live connection and collects everything it receives. */
async function live(browser: Browser) {
  const socket = new WebSocket(`${base.replace('http', 'ws')}/api/live`, {
    headers: { cookie: browser.cookie, origin: base },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const events: any[] = [];
  let closed = 0;
  socket.on('message', (data) => events.push(JSON.parse(String(data))));
  socket.on('close', (code) => (closed = code));
  const until = async <T>(find: () => T | undefined | false | 0) => {
    for (let i = 0; i < 200; i++) {
      const found = find();
      if (found) return found;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`Never arrived. Got: ${JSON.stringify(events).slice(0, 500)}`);
  };
  const next = (type: string, match: (event: any) => boolean = () => true) => // eslint-disable-line @typescript-eslint/no-explicit-any
    until(() => events.find((event) => event.type === type && match(event)));
  const snapshot = await next('snapshot');
  return { socket, events, next, snapshot, closed: () => until(() => closed) };
}

const send = (from: Browser, to: string, text: string, id: string = randomUUID()) =>
  from.call('POST', '/api/messages', { id, to, text });
const seen = (who: Browser, by: string, seq: number, read: boolean) => who.call('POST', `/api/chats/${by}/seen`, { seq, read });

test('sign up, sign in and sign out', async () => {
  const ann = await join_('Ann');
  assert.equal((await ann.call('GET', '/api/me')).data.displayName, 'Ann');

  const other = new Browser();
  const details = { name: 'X', username: 'someone.else', email: ann.email.toUpperCase(), password: 'something else' };
  assert.equal((await other.call('POST', '/api/auth/signup', details)).data.code, 'email-taken');
  const sameName = { ...details, username: ` @${ann.username.toUpperCase()}`, email: 'x@example.com' };
  assert.equal((await other.call('POST', '/api/auth/signup', sameName)).data.code, 'username-taken');
  const me = (await ann.call('GET', '/api/me')).data;
  assert.deepEqual([me.username, me.pickUsername], [ann.username, false]);
  for (const [name, status, free] of [[ann.username, 200, false], ['nobody.has.this', 200, true], ['1x', 400, undefined]] as const) {
    const answer = await other.call('GET', `/api/usernames/${name}`);
    assert.deepEqual([answer.status, answer.data.free], [status, free], name);
  }
  assert.equal((await other.call('POST', '/api/auth/signin', { email: ann.email, password: 'nope' })).status, 401);
  assert.equal((await other.call('POST', '/api/auth/signin', { email: 'no@one.com', password: 'nope' })).status, 401);
  const signedIn = await other.call('POST', '/api/auth/signin', { email: ` ${ann.email.toUpperCase()} `, password: 'correct horse' });
  assert.equal(signedIn.data.id, ann.id);
  assert.match(signedIn.headers.get('set-cookie')!, /HttpOnly; SameSite=Lax/);

  const stolen = ann.cookie;
  const connection = await live(ann);
  await ann.call('POST', '/api/auth/signout');
  assert.equal(await connection.closed(), 4401);
  assert.equal((await ann.call('GET', '/api/me', undefined, { cookie: stolen })).status, 401);
  assert.equal((await other.call('GET', '/api/me')).status, 200, 'other devices stay signed in');
});

test('bad sign-up details are refused', async () => {
  const good = { name: 'A', username: 'good_name', email: 'a@example.com', password: '12345678' };
  for (const change of [{ name: '  ' }, { name: 'a'.repeat(51) }, { email: 'nope' }, { password: '1234567' }, { name: null }, { username: 'ab' }, { username: 'a b c' }, { username: null }]) {
    const { status } = await new Browser().call('POST', '/api/auth/signup', { ...good, ...change });
    assert.equal(status, 400, JSON.stringify(change));
  }
});

test('requests from other sites are refused', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  const message = { id: randomUUID(), to: bob.id, text: 'hi' };
  for (const origin of ['https://evil.example', 'null', '']) {
    assert.equal((await ann.call('POST', '/api/messages', message, { origin })).status, 403);
  }
  const socket = new WebSocket(`${base.replace('http', 'ws')}/api/live`, {
    headers: { cookie: ann.cookie, origin: 'https://evil.example' },
  });
  const status = await new Promise((resolve) => socket.on('unexpected-response', (_req, res) => resolve(res.statusCode)));
  assert.equal(status, 403);
});

test('nothing is available when signed out', async () => {
  const nobody = new Browser();
  for (const [method, path, body] of [
    ['GET', '/api/me'],
    ['PATCH', '/api/me', { name: 'x' }],
    ['GET', '/api/chats/x/messages?before=99'],
    ['POST', '/api/messages', { id: randomUUID(), to: 'x', text: 'x' }],
    ['GET', '/api/chats/x/search?q=x'],
    ['POST', '/api/chats/x/seen', { seq: 1, read: true }],
    ['PUT', '/api/messages/x', { text: 'x' }],
    ['DELETE', '/api/messages/x'],
    ['PUT', '/api/messages/x/star', { starred: true }],
    ['GET', '/api/search?q=x'],
    ['GET', '/api/stars'],
    ['POST', '/api/groups', { id: `g-${randomUUID()}`, name: 'x', members: ['x'] }],
    ['PATCH', '/api/groups/x', { name: 'x' }],
    ['POST', '/api/groups/x/members', { members: ['x'] }],
    ['DELETE', '/api/groups/x/members/x'],
    ['PUT', '/api/groups/x/admins/x', { admin: true }],
    ['GET', '/api/push'],
    ['PUT', '/api/me/password', { password: 'long enough' }],
    ['POST', '/api/me/delete', {}],
    ['PUT', '/api/messages/x/reaction', { emoji: 'x' }],
    ['PUT', '/api/chats/x/theme', { theme: 'mint' }],
    ['GET', '/api/people?q=ann'],
    ['GET', '/api/timeline'],
    ['GET', '/api/activity'],
    ['GET', '/api/posts/x/photo'],
    ['GET', '/api/posts/x/comments'],
    ['GET', '/api/posts/x/views'],
    ['PUT', '/api/posts/x/view'],
    ['POST', '/api/posts', { id: randomUUID(), text: 'x' }],
    ['POST', '/api/posts/x/comments', { id: randomUUID(), text: 'x' }],
    ['PUT', '/api/posts/x/like', { liked: true }],
    ['DELETE', '/api/posts/x'],
    ['DELETE', '/api/comments/x'],
    ['PUT', '/api/me/photo', { data: 'x' }],
    ['DELETE', '/api/me/photo'],
    ['GET', '/api/photos/x'],
    ['POST', '/api/gifs', { data: 'x' }],
    ['GET', '/api/gifs/x'],
    ['GET', '/api/gif-search'],
    ['POST', '/api/files', { id: randomUUID(), kind: 'file', name: 'x', type: '', size: 1 }],
    ['GET', `/api/files/${randomUUID()}`],
    ['GET', `/api/files/${randomUUID()}/preview`],
  ] as const) {
    assert.equal((await nobody.call(method, path, body)).status, 401, `${method} ${path}`);
  }
  const socket = new WebSocket(`${base.replace('http', 'ws')}/api/live`, { headers: { origin: base } });
  const status = await new Promise((resolve) => socket.on('unexpected-response', (_req, res) => resolve(res.statusCode)));
  assert.equal(status, 401);
});

test('messages, ticks, reactions, typing and themes reach both people and nobody else', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  const [annLive, bobLive, eveLive] = [await live(ann), await live(bob), await live(eve)];
  const id = randomUUID();
  const sent = await send(ann, bob.id, '  hello 👋  ', id);
  assert.equal(sent.status, 200);
  assert.equal(sent.data.text, '  hello 👋  ');
  const got = await bobLive.next('message');
  assert.deepEqual([got.message.id, got.message.from, got.message.kind, got.between], [id, ann.id, 'text', [ann.id, bob.id]]);
  await annLive.next('message');

  // Everyone only moves their own position, so the sender and strangers can't fake ticks.
  const { seq } = sent.data;
  await seen(ann, bob.id, seq, true);
  for (const other of [ann.id, bob.id]) await seen(eve, other, seq, true);
  const chatOf = async (who: Browser, other: string) =>
    (await live(who)).snapshot.chats.find((chat: { contact: string }) => chat.contact === other);
  assert.deepEqual([(await chatOf(ann, bob.id)).delivered, (await chatOf(ann, bob.id)).read], [0, 0]);
  await seen(bob, ann.id, seq, false);
  await annLive.next('seen', (event) => event.by === bob.id && event.delivered === seq && event.read === 0);
  await seen(bob, ann.id, seq + 1000, true);
  await annLive.next('seen', (event) => event.by === bob.id && event.read === seq);
  await seen(bob, ann.id, 1, true);
  assert.equal((await chatOf(ann, bob.id)).read, seq, 'positions never go back');

  assert.equal((await eve.call('PUT', `/api/messages/${id}/reaction`, { emoji: '😈' })).status, 404);
  await bob.call('PUT', `/api/messages/${id}/reaction`, { emoji: '👍' });
  await bob.call('PUT', `/api/messages/${id}/reaction`, { emoji: '❤️' });
  await annLive.next('reaction', (event) => event.emoji === '❤️' && event.by === bob.id);

  bobLive.socket.send(JSON.stringify({ type: 'typing', to: ann.id, typing: true }));
  assert.equal((await annLive.next('typing')).from, bob.id);
  await ann.call('PUT', `/api/chats/${bob.id}/theme`, { theme: 'mint' });
  await bobLive.next('theme', (event) => event.theme === 'mint');
  assert.equal((await ann.call('PUT', `/api/chats/${bob.id}/theme`, { theme: 'x' })).status, 400);
  assert.equal((await ann.call('PUT', `/api/chats/${ann.id}/theme`, { theme: 'mint' })).status, 404);

  const again = await live(ann);
  const [chat] = again.snapshot.chats;
  assert.deepEqual([chat.contact, chat.theme, chat.messages.length, chat.hasOlder], [bob.id, 'mint', 1, false]);
  assert.deepEqual(chat.messages[0].reactions, { [bob.id]: '❤️' });
  await bob.call('PUT', `/api/messages/${id}/reaction`, { emoji: null });
  await again.next('reaction', (event) => event.emoji === null);

  assert.deepEqual((await live(eve)).snapshot.chats, []);
  for (const other of [ann.id, bob.id]) {
    assert.deepEqual((await eve.call('GET', `/api/chats/${other}/messages?before=999999`)).data.messages, []);
  }
  const leaked = eveLive.events.filter((event) => !['snapshot', 'contact'].includes(event.type));
  assert.deepEqual(leaked, []);
  assert.ok(!JSON.stringify(eveLive.events).match(/password|scrypt|google_id/));
});

test('a repeated send is stored once, and ids can’t be reused', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  const connection = await live(bob);
  const id = randomUUID();
  const results = await Promise.all([1, 2, 3].map(() => send(ann, bob.id, 'once', id)));
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
  assert.equal(new Set(results.map((r) => r.data.seq)).size, 1);
  const stolen = await send(eve, bob.id, 'once', id);
  assert.equal(stolen.status, 409);
  assert.ok(!JSON.stringify(stolen.data).includes('once'));
  await send(ann, bob.id, 'last');
  await connection.next('message', (event) => event.message.text === 'last');
  assert.equal(connection.events.filter((event) => event.type === 'message').length, 2);
});

test('bad messages are refused', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  assert.equal((await send(ann, bob.id, '')).status, 400);
  assert.equal((await send(ann, bob.id, ' \n ')).status, 400);
  assert.equal((await send(ann, bob.id, 'x'.repeat(2001))).status, 400);
  assert.equal((await send(ann, bob.id, 'x'.repeat(2000))).status, 200);
  assert.equal((await send(ann, ann.id, 'me')).status, 400);
  assert.equal((await send(ann, 'nobody', 'x')).status, 404);
  assert.equal((await send(ann, bob.id, `a'; drop table messages; --\0`)).data.text, `a'; drop table messages; --`);
  const kind = (body: object) => ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, ...body });
  assert.deepEqual([(await kind({ kind: 'nudge', text: 'x' })).data.text, (await kind({ kind: 'sticker', text: 'chai' })).data.kind], ['', 'sticker']);
  assert.equal((await kind({ kind: 'sticker', text: '<b>' })).status, 400);
  assert.equal((await kind({ kind: 'video', text: 'x' })).status, 400);
  // Sender and time always come from the server.
  const forged = await ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, text: 'x', from: bob.id, at: 0 });
  assert.equal(forged.data.from, ann.id);
});

test('replies quote a message from the same chat, and never from another one', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  const post = async (from: typeof ann, to: typeof ann, body: object) =>
    (await from.call('POST', '/api/messages', { id: randomUUID(), to: to.id, ...body })).data;
  const first = await post(ann, bob, { text: 'x'.repeat(500) });
  assert.equal(first.reply, null);
  const secret = await post(ann, eve, { text: 'secret' });

  const bobLive = await live(bob);
  const answer = await post(bob, ann, { kind: 'sticker', text: 'hi', replyTo: first.id });
  const quote = { id: first.id, from: ann.id, kind: 'text', text: 'x'.repeat(200), file: null };
  assert.deepEqual(answer.reply, quote);
  const event = await bobLive.next('message');
  assert.deepEqual(event.message.reply, quote);

  assert.equal((await post(bob, ann, { text: 'a', replyTo: secret.id })).reply, null);
  assert.equal((await post(bob, ann, { text: 'b', replyTo: 'gone' })).reply, null);
  const { data } = await ann.call('GET', `/api/chats/${bob.id}/messages?before=${answer.seq + 1}`);
  assert.deepEqual(data.messages.at(-1).reply, quote);
});

test('nothing sent while connecting is lost', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  const texts = Array.from({ length: 30 }, (_, i) => `m${i}`);
  const sending = (async () => {
    for (const text of texts) await send(ann, bob.id, text);
  })();
  const connections = await Promise.all(Array.from({ length: 8 }, () => live(bob)));
  await sending;
  for (const { snapshot, events, next } of connections) {
    await next('message', (event) => event.message.text === 'm29').catch(() => undefined);
    const received = [...(snapshot.chats[0]?.messages ?? []), ...events.filter((e) => e.type === 'message').map((e) => e.message)];
    assert.deepEqual([...new Set(received.map((message) => message.text))], texts);
  }
});

test('older messages load page by page, in order', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  const { seq } = (await send(ann, bob.id, '0')).data;
  await db.query(
    `insert into messages (id, chat_id, sender_id, text)
     select 'bulk-' || $1 || n, $3, case n % 2 when 0 then $1 else $2 end, n::text as body from generate_series(1, 200) n order by n`,
    [ann.id, bob.id, [ann.id, bob.id].sort().join('_')]
  );
  await db.query('update chats set last_seq = (select max(seq) from messages) where last_seq = $1', [seq]);
  // Nothing is read yet, so all of the unread ones come along, up to 100 of them.
  assert.equal((await live(bob)).snapshot.chats[0].messages.length, 140);
  await seen(ann, bob.id, seq + 200, true);
  const [chat] = (await live(ann)).snapshot.chats;
  assert.deepEqual([chat.messages.length, chat.hasOlder, chat.myRead], [40, true, seq + 200]);
  const all = [...chat.messages];
  for (let more = true; more; ) {
    const { data } = await ann.call('GET', `/api/chats/${bob.id}/messages?before=${all[0].seq}`);
    all.unshift(...data.messages);
    more = data.hasOlder;
  }
  assert.deepEqual(all.map((message) => Number(message.text)), Array.from({ length: 201 }, (_, i) => i));
});

test('search finds words anywhere in your own chat', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  for (const text of ['Chai at 5?', 'no', '100% chai', 'a_b']) await send(ann, bob.id, text);
  const find = async (who: Browser, other: string, q: string) =>
    (await who.call('GET', `/api/chats/${other}/search?q=${encodeURIComponent(q)}`)).data.map((m: { text: string }) => m.text);
  assert.deepEqual(await find(bob, ann.id, ' CHAI '), ['Chai at 5?', '100% chai']);
  assert.deepEqual([await find(ann, bob.id, '%'), await find(ann, bob.id, '_')], [['100% chai'], ['a_b']]);
  assert.deepEqual(await find(eve, ann.id, 'chai'), []);
});

test('both people writing first at the same moment share one chat, numbered in order', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  const connection = await live(ann);
  const sent = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? send(ann, bob.id, `${i}`) : send(bob, ann.id, `${i}`))));
  assert.ok(sent.every((r) => r.status === 200));
  const { chats } = (await live(ann)).snapshot;
  assert.deepEqual([chats.length, chats[0].messages.length], [1, 20]);
  assert.equal(connection.events.filter((event) => event.type === 'message').length, 20);
});

test('renaming and being active show up for others', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  await send(ann, bob.id, 'hi');
  const [annLive, bobLive] = [await live(ann), await live(bob)];
  await ann.call('PATCH', '/api/me', { name: '  Annie ' });
  await bobLive.next('contact', (event) => event.contact.id === ann.id && event.contact.displayName === 'Annie');
  await db.query(`update users set last_seen = now() - interval '1 hour' where id = $1`, [ann.id]);
  annLive.socket.send('{"type":"ping","active":true}');
  await annLive.next('pong');
  await bobLive.next('contact', (event) => event.contact.id === ann.id && Date.now() - Date.parse(event.contact.lastSeen) < 5000);
  for (const junk of ['', 'null', '[]', '{"type":"typing","to":5}']) annLive.socket.send(junk);
  annLive.socket.send('{"type":"typing","to":"' + bob.id + '","typing":true}');
  await bobLive.next('typing');
});

test('profile pictures can be changed and removed, and others see it', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  await send(ann, bob.id, 'hi');
  const bobLive = await live(bob);
  const base64 = (hex: string) => Buffer.from(hex, 'hex').toString('base64');
  const put = (data: string) => ann.call('PUT', '/api/me/photo', { data });
  const first = await put(base64('ffd8ff01'));
  assert.match(first.data.photoURL, /^\/api\/photos\/[0-9a-f-]{36}$/);
  await bobLive.next('contact', (event) => event.contact.photoURL === first.data.photoURL);
  const open = (path: string) => fetch(base + path, { headers: { cookie: bob.cookie } });
  const picture = await open(first.data.photoURL);
  assert.deepEqual([picture.headers.get('content-type'), Buffer.from(await picture.arrayBuffer()).toString('hex')], ['image/jpeg', 'ffd8ff01']);

  const second = await put(base64('ffd8ff02'));
  assert.notEqual(second.data.photoURL, first.data.photoURL);
  assert.equal((await open(first.data.photoURL)).status, 404, 'the old picture is gone');
  assert.equal((await put(base64('89504e47'))).data.code, 'bad-photo');
  assert.equal((await put(base64('ffd8ff' + '00'.repeat(512 * 1024)))).data.code, 'bad-photo');

  assert.equal((await ann.call('DELETE', '/api/me/photo')).data.photoURL, '');
  await bobLive.next('contact', (event) => event.contact.photoURL === '' && event.contact.id === ann.id);
  assert.equal((await open(second.data.photoURL)).status, 404);
  assert.equal((await db.query('select 1 from user_photos where user_id = $1', [ann.id])).rowCount, 0);
});

test('GIFs can be uploaded and sent, and only from known places', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  const bobLive = await live(bob);
  const upload = (bytes: Buffer) => ann.call('POST', '/api/gifs', { data: bytes.toString('base64') });
  const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.from([0x40, 1, 0xf0, 0, 0, 0, 0, 0x3b])]);
  const { data } = await upload(gif);
  assert.match(data.text, /^\/api\/gifs\/[0-9a-f-]{36}#320x240$/);
  const sendGif = (text: string) => ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, kind: 'gif', text });
  assert.equal((await sendGif(data.text)).status, 200);
  const got = await bobLive.next('message');
  assert.deepEqual([got.message.kind, got.message.text], ['gif', data.text]);
  const opened = await fetch(base + data.text.split('#')[0], { headers: { cookie: bob.cookie } });
  assert.deepEqual([opened.headers.get('content-type'), Buffer.from(await opened.arrayBuffer())], ['image/gif', gif]);

  assert.equal((await upload(Buffer.from('<svg onload=alert(1)>'))).data.code, 'bad-gif');
  assert.equal((await upload(Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(20)]))).data.code, 'bad-gif', 'no size');
  assert.equal((await upload(Buffer.concat([gif, Buffer.alloc(5 * 1024 * 1024)]))).data.code, 'gif-too-big');
  assert.equal((await sendGif('https://media2.giphy.com/media/v1.a/b/200w.webp?cid=1&rid=200w.webp#200x200')).status, 200);
  for (const text of ['', 'https://evil.example/a.gif#1x1', 'https://media2.giphy.com.evil.example/a#1x1', 'https://media2.giphy.com/a.gif', `${data.text}\n`, '/api/me#1x1', 'javascript:alert(1)#1x1']) {
    assert.equal((await sendGif(text)).status, 400, text);
  }
  assert.deepEqual((await ann.call('GET', '/api/gif-search')).data, { key: '' });
});

test('photos, videos and files are sent in pieces, and only the two people can open them', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  const bobLive = await live(bob);
  const jpeg = Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(1_500_000, 7)]);
  const preview = Buffer.from('ffd8ffe000', 'hex').toString('base64');
  const announce = (body: object, who = ann) => who.call('POST', '/api/files', { name: 'a.jpg', type: 'image/jpeg', preview, width: 40, height: 30, ...body });
  const put = async (id: string, at: number, bytes: Buffer, who = ann) => {
    const response = await fetch(`${base}/api/files/${id}?at=${at}`, {
      method: 'PUT',
      headers: { origin: base, cookie: who.cookie, 'content-type': 'application/octet-stream' },
      body: new Uint8Array(bytes),
    });
    return { status: response.status, data: (await response.json()) as { received?: number; code?: string } };
  };
  const get = (path: string, who: Browser, range = '') => fetch(`${base}/api/files/${path}`, { headers: { cookie: who.cookie, ...(range && { range }) } });
  const sendFile = (body: object, who = ann) => who.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, ...body });

  const id = randomUUID();
  assert.deepEqual((await announce({ id, kind: 'photo', size: jpeg.length })).data, { received: 0 });
  const MB = 1024 * 1024;
  assert.deepEqual((await put(id, 0, jpeg.subarray(0, MB))).data, { received: MB });
  assert.equal((await sendFile({ kind: 'photo', fileId: id })).status, 400, 'not all there yet');
  assert.deepEqual((await announce({ id, kind: 'photo', size: jpeg.length })).data, { received: MB }, 'carries on');
  assert.deepEqual((await put(id, 0, jpeg.subarray(0, MB))).data, { received: MB }, 'a repeated piece changes nothing');
  assert.equal((await put(id, MB, jpeg.subarray(MB), eve)).status, 404);
  assert.equal((await put(id, MB, jpeg.subarray(MB - 1))).status, 400, 'more than announced');
  assert.deepEqual((await put(id, MB, jpeg.subarray(MB))).data, { received: jpeg.length });

  assert.equal((await sendFile({ kind: 'photo', fileId: id }, eve)).status, 400, 'not theirs');
  assert.equal((await sendFile({ kind: 'video', fileId: id })).status, 400, 'wrong kind');
  assert.equal((await sendFile({ kind: 'photo' })).status, 400, 'no file');
  assert.equal((await get(id, bob)).status, 404, 'not sent yet');
  const sent = await sendFile({ kind: 'photo', fileId: id, text: 'Look' });
  const file = { id, name: 'a.jpg', size: jpeg.length, width: 40, height: 30, seconds: null };
  assert.deepEqual([sent.status, sent.data.file, sent.data.text], [200, file, 'Look']);
  assert.deepEqual((await bobLive.next('message')).message.file, file);
  assert.deepEqual((await live(bob)).snapshot.chats[0].messages[0].file, file);
  const answer = await bob.call('POST', '/api/messages', { id: randomUUID(), to: ann.id, text: 'Nice', replyTo: sent.data.id });
  assert.deepEqual(answer.data.reply.file, file);

  const whole = await get(id, bob);
  assert.deepEqual([whole.status, whole.headers.get('content-type')], [200, 'image/jpeg']);
  assert.ok(Buffer.from(await whole.arrayBuffer()).equals(jpeg));
  const part = await get(id, bob, 'bytes=10-19');
  assert.deepEqual([part.status, part.headers.get('content-range'), (await part.arrayBuffer()).byteLength], [206, `bytes 10-19/${jpeg.length}`, 10]);
  assert.equal((await (await get(id, bob, 'bytes=-5')).arrayBuffer()).byteLength, 5);
  assert.equal((await get(id, bob, `bytes=${jpeg.length}-`)).status, 416);
  assert.equal((await get(`${id}/preview`, bob)).status, 200);
  assert.deepEqual([(await get(id, eve)).status, (await get(`${id}/preview`, eve)).status], [404, 404]);

  // A page or script only ever downloads, whatever it says it is.
  const page = randomUUID();
  const html = Buffer.from('<script>alert(1)</script>');
  await announce({ id: page, kind: 'file', name: '../été "x"\u202e.html', type: 'text/html', size: html.length, preview: undefined });
  await put(page, 0, html);
  assert.equal((await sendFile({ kind: 'file', fileId: page })).data.file.name, '..été "x".html');
  const opened = await get(page, bob);
  assert.equal(opened.headers.get('content-type'), 'application/octet-stream');
  assert.match(opened.headers.get('content-disposition')!, /^attachment; filename\*=UTF-8''[\w.%-]+$/);

  const fake = randomUUID();
  await announce({ id: fake, kind: 'photo', size: html.length });
  assert.equal((await put(fake, 0, html)).data.code, 'bad-file');
  assert.equal((await announce({ id: randomUUID(), kind: 'video', type: 'text/html', size: 5 })).status, 400);
  assert.equal((await announce({ id: randomUUID(), kind: 'photo', size: 5, preview: undefined })).status, 400);
  assert.equal((await announce({ id: randomUUID(), kind: 'file', size: 101 * MB })).data.code, 'file-too-big');
  assert.equal((await announce({ id, kind: 'photo', size: jpeg.length }, eve)).status, 409);

  // Yesterday's unsent file goes. The ones in chats stay.
  const unsent = randomUUID();
  await announce({ id: unsent, kind: 'file', size: 3 });
  await put(unsent, 0, Buffer.from('abc'));
  await db.query(`update files set created_at = now() - interval '2 days' where owner_id = $1`, [ann.id]);
  await removeUnsent(db, config.filesDir);
  const left = await readdir(config.filesDir);
  assert.deepEqual([left.includes(unsent), left.includes(id), left.includes(page)], [false, true, true]);
});

test('locations can be sent, and must be real places', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  const place = (text: string) => ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, kind: 'location', text });
  for (const text of ['12.9716,77.5946', '-33.86882,151.209296', '0,0', '90,-180']) assert.equal((await place(text)).status, 200, text);
  for (const text of ['', '91,0', '0,181', '90.5,0', '1,2,3', '12.97', 'javascript:alert(1)', '1,2\n']) assert.equal((await place(text)).status, 400, text);
});

test('people are found by exact username, phone or email, and strangers stay hidden', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  const [annLive, bobLive] = [await live(ann), await live(bob)];
  assert.deepEqual(annLive.snapshot.contacts.map((c: { id: string }) => c.id), [ann.id], 'strangers are not listed');

  const mine = (await bob.call('GET', '/api/me')).data;
  assert.equal(mine.username, bob.username);
  const digits = String(Math.floor(Math.random() * 1e8)).padStart(8, '0');
  const saved = await bob.call('PATCH', '/api/me', { username: `@Bob_${digits}`, phone: `98${digits.slice(0, 3)} ${digits.slice(3)}` });
  assert.deepEqual([saved.data.username, saved.data.phone, saved.data.displayName], [`bob_${digits}`, `+9198${digits}`, 'Bob']);

  const find = (q: string) => ann.call('GET', `/api/people?q=${encodeURIComponent(q)}`);
  for (const q of [`bob_${digits}`, `@BOB_${digits} `, `98${digits}`, `+91 98${digits}`, `098${digits}`, ` ${bob.email.toUpperCase()}`]) {
    const { status, data } = await find(q);
    assert.equal(status, 200, q);
    assert.deepEqual(Object.keys(data).sort(), ['about', 'displayName', 'id', 'lastSeen', 'photoURL', 'username']);
    assert.deepEqual([data.id, data.lastSeen], [bob.id, null]);
  }
  for (const q of [`bob_${digits.slice(1)}`, 'bob_', '%', '', '98', bob.email.slice(0, -1), ann.email]) assert.equal((await find(q)).status, 404, q);

  assert.equal((await eve.call('PATCH', '/api/me', { username: `bob_${digits}` })).data.code, 'username-taken');
  assert.equal((await eve.call('PATCH', '/api/me', { phone: `+9198${digits}` })).data.code, 'phone-taken');
  for (const username of ['ab', '1abc', 'a b c', 'ünal', 'a'.repeat(21), '']) {
    assert.equal((await eve.call('PATCH', '/api/me', { username })).data.code, 'bad-username', username);
  }
  assert.equal((await eve.call('PATCH', '/api/me', { phone: '12345' })).data.code, 'bad-phone');
  assert.equal((await bob.call('PATCH', '/api/me', { phone: '' })).data.phone, '');
  assert.equal((await find(`98${digits}`)).status, 404);

  // The first message introduces them to each other.
  await send(ann, bob.id, 'hello');
  await bobLive.next('contact', (event) => event.contact.id === ann.id);
  await annLive.next('contact', (event) => event.contact.id === bob.id);
  const shown = JSON.stringify([bobLive.events, (await live(bob)).snapshot]);
  assert.ok(!shown.includes(ann.email) && !shown.includes(bob.email), 'emails stay private');
  assert.ok(!shown.includes(eve.id));

  const tries = await Promise.all(Array.from({ length: 31 }, () => eve.call('GET', '/api/people?q=nobody')));
  assert.equal(tries.filter((r) => r.status === 429).length, 1);
});

test('posts, stories, likes and comments reach only people the author writes to', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  await send(ann, bob.id, 'hi');
  await send(eve, ann.id, 'you do not know me');
  const [annLive, bobLive, eveLive] = [await live(ann), await live(bob), await live(eve)];
  const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');
  const [post, story] = [randomUUID(), randomUUID()];
  assert.equal((await ann.call('POST', '/api/posts', { id: post, text: ' Goa! #fun ' })).status, 204);
  assert.equal((await ann.call('POST', '/api/posts', { id: post, text: 'again' })).status, 204, 'retries are safe');
  assert.equal((await ann.call('POST', '/api/posts', { id: story, photo, story: true })).status, 204);
  await bobLive.next('timeline');

  const timeline = async (who: Browser) => (await who.call('GET', '/api/timeline')).data;
  const shown = await timeline(bob);
  assert.deepEqual(shown.posts.map((p: { id: string; text: string }) => [p.id, p.text]), [[post, 'Goa! #fun']]);
  assert.deepEqual(shown.stories.map((p: { id: string; photo: boolean }) => [p.id, p.photo]), [[story, true]]);
  assert.deepEqual(Object.keys(shown.posts[0].author).sort(), ['displayName', 'id', 'photoURL']);
  const picture = await fetch(`${base}/api/posts/${story}/photo`, { headers: { cookie: bob.cookie } });
  assert.deepEqual([picture.status, picture.headers.get('content-type'), (await picture.arrayBuffer()).byteLength], [200, 'image/jpeg', 7]);

  // A stranger who wrote to Ann sees and can do nothing.
  assert.deepEqual(await timeline(eve), { posts: [], hasOlder: false, stories: [] });
  const comment = randomUUID();
  for (const [method, path, body] of [
    ['GET', `/api/posts/${story}/photo`],
    ['GET', `/api/posts/${post}/comments`],
    ['POST', `/api/posts/${post}/comments`, { id: randomUUID(), text: 'x' }],
    ['PUT', `/api/posts/${post}/like`, { liked: true }],
    ['DELETE', `/api/posts/${post}`],
    ['PUT', `/api/posts/${story}/view`],
    ['GET', `/api/posts/${story}/views`],
  ] as const) assert.equal((await eve.call(method, path, body)).status, 404, `${method} ${path}`);
  assert.ok(!eveLive.events.some((event) => event.type === 'timeline'));

  // A story counts everyone who saw it once, and only its author can see who they are.
  for (const who of [bob, bob, ann]) assert.equal((await who.call('PUT', `/api/posts/${story}/view`)).status, 204);
  assert.equal((await bob.call('GET', `/api/posts/${story}/views`)).status, 404);
  assert.deepEqual((await ann.call('GET', `/api/posts/${story}/views`)).data.map((v: { author: { id: string } }) => v.author.id), [bob.id]);
  const [toBob, toAnn] = [(await timeline(bob)).stories[0], (await timeline(ann)).stories[0]];
  assert.deepEqual([toBob.seen, toBob.views, toAnn.views], [true, 0, 1]);
  const words = randomUUID();
  await ann.call('POST', '/api/posts', { id: words, text: 'Just words', story: true, style: 'candy' });
  const wordy = (await timeline(bob)).stories[1];
  assert.deepEqual([wordy.text, wordy.style, wordy.photo, wordy.seen], ['Just words', 'candy', false, false]);

  for (const liked of [true, true]) await bob.call('PUT', `/api/posts/${post}/like`, { liked });
  await bob.call('POST', `/api/posts/${post}/comments`, { id: comment, text: ' Nice ' });
  await annLive.next('timeline', (event) => event.about === 'comment');
  const [mine] = (await timeline(ann)).posts;
  assert.deepEqual([mine.likes, mine.liked, mine.comments], [1, false, 1]);
  assert.equal((await timeline(bob)).posts[0].liked, true);
  assert.deepEqual((await ann.call('GET', '/api/activity')).data.map((a: { kind: string; text: string }) => [a.kind, a.text]), [['comment', 'Nice'], ['like', '']]);
  assert.deepEqual((await bob.call('GET', '/api/activity')).data, []);
  assert.equal((await eve.call('DELETE', `/api/comments/${comment}`)).status, 404);
  assert.equal((await ann.call('DELETE', `/api/comments/${comment}`)).status, 204);
  await bob.call('PUT', `/api/posts/${post}/like`, { liked: false });
  assert.equal((await timeline(ann)).posts[0].likes, 0);

  await db.query(`update posts set created_at = created_at - interval '25 hours', expires_at = expires_at - interval '25 hours'`);
  const later = await timeline(bob);
  assert.deepEqual([later.posts.length, later.stories.length], [1, 0]);
  assert.equal((await bob.call('GET', `/api/posts/${story}/photo`)).status, 404);
  assert.equal((await bob.call('DELETE', `/api/posts/${post}`)).status, 404);
  assert.equal((await ann.call('DELETE', `/api/posts/${post}`)).status, 204);

  for (const bad of [{}, { text: ' ' }, { text: 'x'.repeat(201), story: true }, { text: 'x', style: 'url(x)' }, { photo: 'aGVsbG8gd29ybGQ=' }, { photo: 'eA==' }, { text: 'x'.repeat(1001) }]) {
    assert.equal((await ann.call('POST', '/api/posts', { id: randomUUID(), ...bad })).status, 400, JSON.stringify(bad).slice(0, 60));
  }
  await Promise.all(Array.from({ length: 23 }, (_, i) => ann.call('POST', '/api/posts', { id: randomUUID(), text: `p${i}` })));
  const first = await timeline(ann);
  const second = (await ann.call('GET', `/api/timeline?before=${first.posts.at(-1).seq}`)).data;
  assert.deepEqual([first.posts.length, first.hasOlder, second.posts.length, second.hasOlder], [20, true, 3, false]);
});

test('forgot password', async () => {
  const ann = await join_('Ann');
  const connection = await live(ann);
  const visitor = new Browser();
  assert.equal((await visitor.call('POST', '/api/auth/forgot', { email: 'nobody@example.com' })).status, 204);
  assert.equal((await visitor.call('POST', '/api/auth/forgot', { email: ann.email })).status, 204);
  for (let i = 0; i < 100 && !mails.length; i++) await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(mails.map((mail) => mail.to), [ann.email]);
  const token = /#reset=(\S+)/.exec(mails[0].text)![1];
  const reset = await visitor.call('POST', '/api/auth/reset', { token, password: 'brand new one' });
  assert.equal(reset.data.id, ann.id);
  assert.equal(await connection.closed(), 4401, 'other devices are signed out');
  assert.equal((await visitor.call('POST', '/api/auth/reset', { token, password: 'again again' })).data.code, 'reset-expired');
  const signIn = (password: string) => new Browser().call('POST', '/api/auth/signin', { email: ann.email, password });
  assert.equal((await signIn('correct horse')).status, 401);
  assert.equal((await signIn('brand new one')).status, 200);
});

test('Google sign-in', async () => {
  const google = async (browser: Browser, claims: object, tamper = false) => {
    Object.assign(googleClaims, { sub: '', email: '', email_verified: true, name: '', picture: '' }, claims);
    const start = await browser.call('GET', '/api/auth/google');
    const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
    return browser.call('GET', `/api/auth/google/callback?code=c&state=${tamper ? 'wrong' : state}`);
  };
  const visitor = new Browser();
  const first = await google(visitor, { sub: 'g1', email: 'Gina@Example.com', name: 'Gina' });
  assert.equal(first.headers.get('location'), '/');
  assert.ok(googleRequests[0].get('code_verifier'));
  const gina = (await visitor.call('GET', '/api/me')).data;
  assert.deepEqual([gina.email, gina.displayName, gina.username, gina.pickUsername], ['gina@example.com', 'Gina', 'gina', true]);
  await visitor.call('PATCH', '/api/me', { name: 'Gina G' });
  assert.equal((await visitor.call('GET', '/api/me')).data.pickUsername, true);
  assert.equal((await visitor.call('PATCH', '/api/me', { username: 'gina' })).data.pickUsername, false);
  const again = new Browser();
  await google(again, { sub: 'g1', email: 'changed@example.com' });
  assert.equal((await again.call('GET', '/api/me')).data.id, gina.id);

  for (const [claims, tamper] of [[{ sub: 'g2', email: 'u@example.com', email_verified: false }, false], [{ sub: 'g1' }, true]] as const) {
    const bad = new Browser();
    assert.equal((await google(bad, claims, tamper)).headers.get('location'), '/#error=google');
    assert.equal((await bad.call('GET', '/api/me')).status, 401);
  }

  // Someone signed up with an address they don't own. The real owner arrives with Google.
  const squatter = await join_('Squatter');
  const owner = new Browser();
  await google(owner, { sub: 'g3', email: squatter.email });
  assert.equal((await owner.call('GET', '/api/me')).data.id, squatter.id);
  assert.equal((await squatter.call('GET', '/api/me')).status, 401);
  const details = { email: squatter.email, password: 'correct horse' };
  assert.equal((await squatter.call('POST', '/api/auth/signin', details)).status, 401);
});

test('password guessing is slowed down', async () => {
  const ann = await join_('Ann');
  const guess = (browser: Browser) => browser.call('POST', '/api/auth/signin', { email: ann.email, password: 'guess' });
  // Many addresses, one account.
  const results = await Promise.all(Array.from({ length: 24 }, () => guess(new Browser())));
  assert.equal(results.filter((r) => r.status === 401).length, 20);
  assert.equal(results.filter((r) => r.data.code === 'too-many-requests').length, 4);
  // One address, many accounts.
  const one = new Browser();
  const spread = await Promise.all(
    Array.from({ length: 34 }, (_, i) => one.call('POST', '/api/auth/signin', { email: `p${i}@example.com`, password: 'guess' }))
  );
  assert.equal(spread.filter((r) => r.status === 429).length, 4);
});

test('Firebase accounts, passwords and messages carry over', async () => {
  const at = (minute: number) => new Date(Date.UTC(2025, 0, 1, 0, minute));
  const message = (id: string, minute: number, extra: object) => ({
    id: `firebase-message-${id}`, uid: 'fb1', recipientUid: 'fb2', text: id, createdAt: at(minute), delivered: false, read: false, ...extra,
  });
  const data = {
    accounts: [
      { localId: 'fb1', email: 'One@Example.com', displayName: 'One', passwordHash: FIREBASE_USER.hash, salt: FIREBASE_USER.salt, createdAt: '1735689600000' },
      { localId: 'fb2', email: 'two@example.com', emailVerified: true, providerUserInfo: [{ providerId: 'google.com', rawId: 'g-two' }] },
      { localId: 'fb3' },
    ],
    users: [{ id: 'fb2', displayName: 'Two from profile', photoURL: 'https://example.com/2.png', lastSignIn: at(9) }],
    messages: [
      message('later', 5, { read: true }),
      message('early', 1, {}),
      message('poke', 6, { text: ':nudge:' }),
      message('orphan', 2, { recipientUid: 'gone' }),
      message('empty', 3, { text: '' }),
    ],
    rooms: [
      { id: 'fb1_fb2', participants: ['fb1', 'fb2'], theme: 'grape', typing: {}, reactions: { 'firebase-message-early': { fb2: '👍', stranger: '👎' } } },
    ],
  };
  const first = await importFirebase(db, data);
  assert.deepEqual([first.users, first.messages, first.reactions, first.skipped.length], [2, 3, 1, 3]);
  data.messages[1] = message('early', 1, { delivered: true });
  const second = await importFirebase(db, data);
  assert.deepEqual([second.users, second.messages, second.reactions], [0, 0, 0]);

  const one = new Browser();
  const signIn = (password: string) => one.call('POST', '/api/auth/signin', { email: 'one@example.com', password });
  assert.equal((await signIn('wrong')).status, 401);
  assert.equal((await signIn(FIREBASE_USER.password)).status, 200);
  const { rows } = await db.query(`select password_hash from users where id = 'fb1'`);
  assert.match(rows[0].password_hash, /^scrypt\$/, 'the old hash is replaced after the first sign-in');
  assert.equal((await signIn(FIREBASE_USER.password)).status, 200);

  const { snapshot } = await live(one);
  const [chat] = snapshot.chats;
  assert.deepEqual(chat.messages.map((m: { text: string }) => m.text), ['early', 'later', '']);
  assert.deepEqual(chat.messages.map((m: { at: string }) => m.at), [at(1).toISOString(), at(5).toISOString(), at(6).toISOString()]);
  assert.deepEqual([chat.messages[2].kind, chat.read, chat.delivered, chat.theme], ['nudge', chat.messages[1].seq, chat.messages[1].seq, 'grape']);
  assert.equal(snapshot.contacts.find((c: { id: string }) => c.id === 'fb2').displayName, 'Two from profile');
});

test('the move to conversations keeps everything that was there', async () => {
  await db.query('create database old');
  const url = new URL(postgres.url);
  url.pathname = '/old';
  const old = connect(url.href);
  try {
    await old.query('create table migrations (name text primary key)');
    for (const name of ['001_start.sql', '002_search_and_timeline.sql']) {
      await old.query(await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
      await old.query('insert into migrations values ($1)', [name]);
    }
    await old.query(`
      insert into users (id, email, display_name) values ('Zed', 'z@x.y', 'Zed'), ('amy', 'a@x.y', 'Amy'), ('bo', 'b@x.y', 'Bo');
      insert into messages (id, sender_id, recipient_id, text, delivered, read) values
        ('1', 'Zed', 'amy', 'hello', true, true), ('2', 'amy', 'Zed', ':sticker:chai:', true, false),
        ('3', 'Zed', 'amy', ':nudge:', true, false), ('4', 'Zed', 'amy', 'last', false, false), ('5', 'bo', 'amy', 'hey', false, false);
      insert into reactions values ('1', 'amy', '👍');
      insert into rooms values ('Zed_amy', 'Zed', 'amy', 'mint'), ('Zed_bo', 'Zed', 'bo', 'grape');
      insert into posts (id, author_id, story, text, photo, created_at) values
        ('p', 'amy', false, 'words', null, now()), ('s', 'amy', true, '', '\\xffd8ff01', now() - interval '1 hour');
    `);
    await migrate(old);
    const all = async (sql: string) => (await old.query({ text: sql, rowMode: 'array' })).rows;
    assert.deepEqual(await all('select id, chat_id, sender_id, kind, text from messages order by seq'), [
      ['1', 'Zed_amy', 'Zed', 'text', 'hello'],
      ['2', 'Zed_amy', 'amy', 'sticker', 'chai'],
      ['3', 'Zed_amy', 'Zed', 'nudge', ''],
      ['4', 'Zed_amy', 'Zed', 'text', 'last'],
      ['5', 'amy_bo', 'bo', 'text', 'hey'],
    ]);
    assert.deepEqual(await all('select id, theme, last_seq::int from chats order by id collate "C"'), [
      ['Zed_amy', 'mint', 4], ['Zed_bo', 'grape', null], ['amy_bo', 'sky', 5],
    ]);
    assert.deepEqual(
      await all('select chat_id, user_id, delivered_seq::int, read_seq::int, last_sent_at is not null from chat_members order by chat_id collate "C", user_id collate "C"'),
      [
        ['Zed_amy', 'Zed', 2, 0, true], ['Zed_amy', 'amy', 3, 1, true],
        ['Zed_bo', 'Zed', 0, 0, false], ['Zed_bo', 'bo', 0, 0, false],
        ['amy_bo', 'amy', 0, 0, false], ['amy_bo', 'bo', 0, 0, true],
      ]
    );
    assert.deepEqual(await all('select emoji from reactions'), [['👍']]);
    assert.deepEqual(
      await all(`select p.id, has_photo, expires_at = created_at + interval '24 hours', encode(jpeg, 'hex') from posts p left join post_photos on post_id = p.id order by seq`),
      [['p', false, null, null], ['s', true, true, 'ffd8ff01']]
    );
  } finally {
    await old.end();
  }
});

test('what was shared in a chat is listed by kind, page by page', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  const say = (kind: string, text: string) => ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, kind, text });
  await say('text', 'no link here, just http:// and words');
  await say('text', 'look https://example.com/a and https://example.org');
  await say('location', '12.9716,77.5946');
  for (let i = 0; i < 41; i++) await say('text', `https://example.com/${i}`);
  const shared = (who: Browser, query: string, other = ann.id) => who.call('GET', `/api/chats/${other}/shared${query}`);
  assert.deepEqual((await shared(bob, '/counts')).data, { media: 0, files: 0, links: 43, places: 1 });
  const first = (await shared(bob, '?kind=links')).data;
  assert.deepEqual([first.messages.length, first.hasOlder, first.messages[0].text], [40, true, 'https://example.com/40']);
  const second = (await shared(bob, `?kind=links&before=${first.messages[39].seq}`)).data;
  assert.deepEqual([second.messages.length, second.hasOlder, second.messages[1].text], [2, false, 'look https://example.com/a and https://example.org']);
  assert.equal((await shared(bob, '?kind=places')).data.messages[0].text, '12.9716,77.5946');
  assert.equal((await shared(bob, '?kind=secrets')).status, 400);
  assert.deepEqual((await shared(eve, '/counts')).data, { media: 0, files: 0, links: 0, places: 0 });
});

test('muting is private, and reaches all of your devices', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  await send(ann, bob.id, 'hi');
  const [annLive, bobLive] = [await live(ann), await live(bob)];
  assert.equal((await ann.call('PUT', `/api/chats/${bob.id}/settings`, { muted: true })).status, 204);
  const event = await annLive.next('settings');
  assert.deepEqual([event.muted, event.blocked], [true, false]);
  assert.deepEqual([(await live(ann)).snapshot.chats[0].muted, (await live(bob)).snapshot.chats[0].muted], [true, false]);
  assert.ok(!bobLive.events.some((e) => e.type === 'settings'));
  assert.equal((await ann.call('PUT', `/api/chats/${bob.id}/settings`, {})).status, 400);
  assert.equal((await ann.call('PUT', `/api/chats/${ann.id}/settings`, { muted: true })).status, 404);
});

test('blocking stops messages, reactions, typing, posts and presence both ways', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  const { data: hello } = await send(ann, bob.id, 'hi');
  await send(bob, ann.id, 'hey');
  const post = randomUUID();
  await bob.call('POST', '/api/posts', { id: post, text: 'from bob' });
  const posts = async (who: Browser) => (await who.call('GET', '/api/timeline')).data.posts.map((p: { text: string }) => p.text);
  assert.deepEqual(await posts(ann), ['from bob']);
  const [annLive, bobLive] = [await live(ann), await live(bob)];
  await ann.call('PUT', `/api/chats/${bob.id}/settings`, { blocked: true });
  await annLive.next('settings', (event) => event.blocked === true);

  assert.deepEqual((await send(bob, ann.id, 'hello?')).data, { code: 'blocked' });
  assert.equal((await send(ann, bob.id, 'bye')).status, 403);
  assert.equal((await bob.call('PUT', `/api/messages/${hello.id}/reaction`, { emoji: '👍' })).status, 403);
  assert.equal((await bob.call('PUT', `/api/chats/${ann.id}/theme`, { theme: 'mint' })).status, 403);
  const before = annLive.events.length;
  bobLive.socket.send(JSON.stringify({ type: 'typing', to: ann.id, typing: true }));
  await db.query(`update users set last_seen = now() - interval '5 minutes' where id = $1`, [bob.id]);
  bobLive.socket.send('{"type":"ping","active":true}');
  await bobLive.next('contact', (event) => event.contact.id === bob.id);
  assert.equal(annLive.events.length, before, 'nothing from them arrives');
  assert.deepEqual([await posts(ann), await posts(bob)], [[], ['from bob']]);
  assert.equal((await ann.call('PUT', `/api/posts/${post}/like`, { liked: true })).status, 404);
  const { contacts, chats } = (await live(ann)).snapshot;
  const theirs = contacts.find((c: { id: string }) => c.id === bob.id);
  assert.deepEqual([theirs.displayName, theirs.lastSeen, chats[0].blocked, chats[0].messages.length], ['Bob', null, true, 2]);
  assert.equal((await live(bob)).snapshot.chats[0].blocked, false);

  await ann.call('PUT', `/api/chats/${bob.id}/settings`, { blocked: false });
  assert.equal((await send(bob, ann.id, 'back')).status, 200);
  assert.deepEqual(await posts(ann), ['from bob']);
  assert.ok((await live(ann)).snapshot.contacts.find((c: { id: string }) => c.id === bob.id).lastSeen);
});

test('deleting a chat only empties your own copy', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  await send(ann, bob.id, 'old https://example.com');
  const { data: last } = await send(bob, ann.id, 'older words');
  const annLive = await live(ann);
  assert.equal((await ann.call('DELETE', `/api/chats/${bob.id}`)).status, 204);
  assert.equal((await annLive.next('cleared')).seq, last.seq);
  assert.equal((await eve.call('DELETE', `/api/chats/${bob.id}`)).status, 404);
  const chatOf = async (who: Browser) => (await live(who)).snapshot.chats[0];
  assert.deepEqual([(await chatOf(ann)).messages.length, (await chatOf(ann)).hasOlder, (await chatOf(bob)).messages.length], [0, false, 2]);
  const { data: fresh } = await send(bob, ann.id, 'new words');
  assert.deepEqual((await chatOf(ann)).messages.map((m: { id: string }) => m.id), [fresh.id]);
  assert.equal((await chatOf(ann)).hasOlder, false);
  const ask = async (who: Browser, other: string, path: string) => (await who.call('GET', `/api/chats/${other}/${path}`)).data;
  assert.equal((await ask(ann, bob.id, `messages?before=${fresh.seq}`)).messages.length, 0);
  assert.deepEqual([(await ask(ann, bob.id, 'search?q=words')).length, (await ask(bob, ann.id, 'search?q=words')).length], [1, 2]);
  assert.deepEqual([(await ask(ann, bob.id, 'shared/counts')).links, (await ask(bob, ann.id, 'shared/counts')).links], [0, 1]);
});

/** Two people who have written to each other. */
async function pals(first = 'Ann', second = 'Bob') {
  const ann = await join_(first);
  const bob = await join_(second);
  await send(ann, bob.id, 'hi');
  await send(bob, ann.id, 'hello');
  return { ann, bob };
}

test('your own words can be changed for an hour, and everyone sees it', async () => {
  const { ann, bob } = await pals();
  const { data: sent } = await send(ann, bob.id, 'see you at 5');
  await bob.call('POST', '/api/messages', { id: randomUUID(), to: ann.id, text: 'ok', replyTo: sent.id });
  const bobLive = await live(bob);
  assert.equal((await ann.call('PUT', `/api/messages/${sent.id}`, { text: ' see you at 6 ' })).status, 204);
  const { message } = await bobLive.next('changed');
  assert.equal(message.text, 'see you at 6');
  assert.equal(message.edited, true);
  assert.equal((await live(bob)).snapshot.chats[0].messages.at(-1).reply.text, 'see you at 6');
  assert.equal((await bob.call('PUT', `/api/messages/${sent.id}`, { text: 'no' })).status, 404);
  assert.equal((await ann.call('PUT', `/api/messages/${sent.id}`, { text: '  ' })).status, 400);
  const nudge = randomUUID();
  await ann.call('POST', '/api/messages', { id: nudge, to: bob.id, kind: 'nudge' });
  assert.equal((await ann.call('PUT', `/api/messages/${nudge}`, { text: 'x' })).status, 400);
  await db.query(`update messages set created_at = now() - interval '61 minutes' where id = $1`, [sent.id]);
  assert.equal((await ann.call('PUT', `/api/messages/${sent.id}`, { text: 'late' })).data.code, 'too-late');
});

test('messages can be deleted for yourself, or taken back from everyone', async () => {
  const { ann, bob } = await pals();
  const { data: sent } = await send(ann, bob.id, 'my secret');
  await bob.call('PUT', `/api/messages/${sent.id}/reaction`, { emoji: '😮' });
  await bob.call('PUT', `/api/messages/${sent.id}/star`, { starred: true });
  const { data: theirs } = await send(bob, ann.id, 'what?');

  const annLive = await live(ann);
  assert.equal((await ann.call('DELETE', `/api/messages/${theirs.id}`)).status, 204);
  await annLive.next('hidden', (event) => event.messageId === theirs.id);
  const mine = (await live(ann)).snapshot.chats[0];
  assert.ok(!mine.messages.some((m: { id: string }) => m.id === theirs.id));
  assert.equal(mine.hasOlder, false);
  assert.deepEqual((await ann.call('GET', `/api/chats/${bob.id}/search?q=what`)).data, []);
  assert.equal((await bob.call('GET', `/api/chats/${ann.id}/search?q=what`)).data.length, 1);

  assert.equal((await ann.call('DELETE', `/api/messages/${theirs.id}?everyone=true`)).data.code, 'not-yours');
  assert.equal((await ann.call('DELETE', `/api/messages/${sent.id}?everyone=true`)).status, 204);
  const left = (await live(bob)).snapshot;
  const message = left.chats[0].messages.find((m: { id: string }) => m.id === sent.id);
  assert.deepEqual([message.kind, message.text, message.reactions], ['deleted', '', {}]);
  assert.deepEqual(left.starred, []);
  assert.equal((await bob.call('PUT', `/api/messages/${sent.id}/reaction`, { emoji: '😮' })).status, 404);
  assert.equal((await db.query('select 1 from messages where text = $1', ['my secret'])).rowCount, 0);

  const { data: old } = await send(ann, bob.id, 'old');
  await db.query(`update messages set created_at = now() - interval '49 hours' where id = $1`, [old.id]);
  assert.equal((await ann.call('DELETE', `/api/messages/${old.id}?everyone=true`)).data.code, 'too-late');
  const eve = await join_('Eve');
  assert.equal((await eve.call('DELETE', `/api/messages/${old.id}`)).status, 404);
});

test('stars are private, and words are found in every chat', async () => {
  const { ann, bob } = await pals();
  const cat = await join_('Cat');
  const { data: one } = await send(bob, ann.id, 'The train leaves at 7');
  const { data: two } = await send(cat, ann.id, 'Which TRAIN?');
  for (const { id } of [one, two]) assert.equal((await ann.call('PUT', `/api/messages/${id}/star`, { starred: true })).status, 204);
  assert.equal((await cat.call('PUT', `/api/messages/${one.id}/star`, { starred: true })).status, 404);
  const { data } = await ann.call('GET', '/api/stars');
  assert.deepEqual(data.messages.map((m: { contact: string; id: string }) => [m.contact, m.id]), [[cat.id, two.id], [bob.id, one.id]]);
  assert.equal((await ann.call('GET', `/api/stars?before=${two.seq}`)).data.messages.length, 1);
  assert.deepEqual((await live(ann)).snapshot.starred.sort(), [one.id, two.id].sort());
  assert.deepEqual((await live(bob)).snapshot.starred, []);
  await ann.call('PUT', `/api/messages/${one.id}/star`, { starred: false });
  assert.equal((await ann.call('GET', '/api/stars')).data.messages.length, 1);
  assert.deepEqual((await ann.call('GET', '/api/search?q=train')).data.map((m: { contact: string }) => m.contact), [cat.id, bob.id]);
  assert.deepEqual((await cat.call('GET', '/api/search?q=train')).data.map((m: { contact: string }) => m.contact), [ann.id]);
});

test('chats can be pinned, archived and marked as unread, on your side only', async () => {
  const { ann, bob } = await pals();
  const annLive = await live(ann);
  const set = (settings: object) => ann.call('PUT', `/api/chats/${bob.id}/settings`, settings);
  const now = async (who = ann) => {
    const { pinned, archived, flagged } = (await live(who)).snapshot.chats[0];
    return [!!pinned, archived, flagged];
  };
  await set({ pinned: true, flagged: true });
  await annLive.next('settings', (event) => event.pinned && event.flagged);
  assert.deepEqual(await now(), [true, false, true]);
  assert.deepEqual(await now(bob), [false, false, false]);
  await set({ archived: true });
  assert.deepEqual(await now(), [false, true, true]);
  await set({ pinned: true });
  assert.deepEqual(await now(), [true, false, true]);
  await seen(ann, bob.id, Number.MAX_SAFE_INTEGER, true);
  assert.deepEqual(await now(), [true, false, false]);
});

test('voice messages and forwarded files', async () => {
  const { ann, bob } = await pals();
  const cat = await join_('Cat');
  const { data: hi } = await send(bob, cat.id, 'hi');
  assert.ok(hi.id);
  const id = randomUUID();
  const bytes = Buffer.from('1a45dfa3000102030405', 'hex');
  const about = { id, kind: 'voice', name: 'Voice message', type: 'audio/webm', size: bytes.length, seconds: 3 };
  assert.equal((await ann.call('POST', '/api/files', { ...about, type: 'text/html' })).status, 400);
  assert.equal((await ann.call('POST', '/api/files', { ...about, seconds: undefined })).status, 400);
  assert.equal((await ann.call('POST', '/api/files', about)).status, 200);
  const upload = await fetch(`${base}/api/files/${id}?at=0`, { method: 'PUT', headers: { origin: base, cookie: ann.cookie, 'content-type': 'application/octet-stream' }, body: bytes });
  assert.equal(upload.status, 200);
  const open = (who: Browser) => fetch(`${base}/api/files/${id}`, { headers: { cookie: who.cookie } });
  assert.equal((await ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, kind: 'voice', text: 'not a wave', fileId: id })).status, 400);
  // Only someone who was sent a file can send it on.
  assert.equal((await bob.call('POST', '/api/messages', { id: randomUUID(), to: cat.id, kind: 'voice', text: '', fileId: id })).status, 400);
  const { data: sent } = await ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, kind: 'voice', text: '0f3a', fileId: id });
  assert.equal(sent.file.seconds, 3);
  assert.equal((await open(bob)).headers.get('content-type'), 'audio/webm');
  assert.equal((await open(cat)).status, 404);
  const { data: passed } = await bob.call('POST', '/api/messages', { id: randomUUID(), to: cat.id, kind: 'voice', text: '0f3a', fileId: id, forwarded: true });
  assert.equal(passed.forwarded, true);
  assert.equal((await open(cat)).status, 200);
  // Taking the first one back leaves the forwarded copy.
  await ann.call('DELETE', `/api/messages/${sent.id}?everyone=true`);
  await db.query(`update files set created_at = now() - interval '2 days' where id = $1`, [id]);
  await removeUnsent(db, config.filesDir);
  assert.equal((await open(cat)).status, 200);
  await bob.call('DELETE', `/api/messages/${passed.id}?everyone=true`);
  await removeUnsent(db, config.filesDir);
  assert.equal((await open(ann)).status, 404);
  assert.ok(!(await readdir(config.filesDir)).includes(id));
});

test('groups: made, talked in, read by everyone, and closed to outsiders', async () => {
  const { ann, bob } = await pals();
  const cat = await join_('Cat');
  const eve = await join_('Eve');
  await send(ann, cat.id, 'hi cat');
  const id = `g-${randomUUID()}`;
  const lives = { ann: await live(ann), bob: await live(bob), cat: await live(cat), eve: await live(eve) };
  // Strangers are left out.
  assert.equal((await ann.call('POST', '/api/groups', { id: `g-${randomUUID()}`, name: 'Spam', members: [eve.id] })).status, 400);
  assert.equal((await ann.call('POST', '/api/groups', { id, name: ' Goa trip ', members: [bob.id, cat.id, eve.id] })).status, 204);
  const made = await lives.bob.next('group');
  assert.equal(made.group.name, 'Goa trip');
  assert.deepEqual(made.group.members.map((m: { id: string; admin: boolean }) => [m.id, m.admin]).sort(), [[ann.id, true], [bob.id, false], [cat.id, false]].sort());
  assert.ok(made.people.some((person: { id: string }) => person.id === cat.id));
  assert.equal(JSON.parse((await lives.cat.next('message', (event) => event.chat === id)).message.text).did, 'create');

  const { data: hello } = await send(ann, id, 'Hello all');
  for (const who of [lives.bob, lives.cat]) await who.next('message', (event) => event.chat === id && event.message.id === hello.id);
  await seen(bob, id, hello.seq, true);
  await seen(cat, id, hello.seq, false);
  await lives.ann.next('seen', (event) => event.chat === id && event.by === bob.id && event.read === hello.seq);
  const chat = (await live(ann)).snapshot.chats.find((c: { contact: string }) => c.contact === id);
  const reads = Object.fromEntries(chat.group.members.map((m: { id: string; read: number; delivered: number }) => [m.id, [m.delivered, m.read]]));
  assert.deepEqual([reads[bob.id], reads[cat.id]], [[hello.seq, hello.seq], [hello.seq, 0]]);

  await cat.call('PUT', `/api/messages/${hello.id}/reaction`, { emoji: '👍' });
  await lives.bob.next('reaction', (event) => event.chat === id && event.by === cat.id);
  lives.cat.socket.send(JSON.stringify({ type: 'typing', to: id, typing: true }));
  await lives.bob.next('typing', (event) => event.chat === id && event.from === cat.id);
  assert.equal((await cat.call('PUT', `/api/chats/${id}/theme`, { theme: 'ocean' })).status, 204);
  assert.equal((await cat.call('PUT', `/api/chats/${id}/settings`, { blocked: true })).status, 400);
  assert.equal((await cat.call('PUT', `/api/chats/${id}/settings`, { muted: true })).status, 204);

  // Someone outside sees nothing and can do nothing.
  assert.equal((await send(eve, id, 'let me in')).status, 404);
  assert.deepEqual((await eve.call('GET', `/api/chats/${id}/messages?before=${Number.MAX_SAFE_INTEGER}`)).data.messages, []);
  assert.deepEqual((await eve.call('GET', `/api/chats/${id}/search?q=Hello`)).data, []);
  assert.deepEqual((await eve.call('GET', `/api/chats/${id}/shared?kind=media`)).data.messages, []);
  assert.equal((await eve.call('GET', `/api/chats/${id}/shared/counts`)).data.media, 0);
  assert.equal((await eve.call('PUT', `/api/chats/${id}/theme`, { theme: 'sky' })).status, 404);
  assert.equal((await eve.call('PUT', `/api/messages/${hello.id}/reaction`, { emoji: '👍' })).status, 404);
  assert.equal((await eve.call('PATCH', `/api/groups/${id}`, { name: 'Mine' })).status, 403);
  assert.equal((await eve.call('DELETE', `/api/groups/${id}/members/${bob.id}`)).status, 403);
  assert.ok(!lives.eve.events.some((event) => event.type !== 'snapshot'));
  // Being in a group together doesn't show people each other's posts or when they were here.
  await bob.call('POST', '/api/posts', { id: randomUUID(), text: 'only for friends' });
  assert.ok(!(await cat.call('GET', '/api/timeline')).data.posts.length);
  await db.query('update users set last_seen = now() where id = $1', [bob.id]);
  assert.equal((await live(cat)).snapshot.contacts.find((c: { id: string }) => c.id === bob.id).lastSeen, null);
});

test('groups: admins look after members, name and picture, and there is always one', async () => {
  const { ann, bob } = await pals();
  const cat = await join_('Cat');
  await send(ann, cat.id, 'hi cat');
  const id = `g-${randomUUID()}`;
  await ann.call('POST', '/api/groups', { id, name: 'Two', members: [bob.id] });
  const { data: early } = await send(ann, id, 'before Cat');
  assert.equal((await bob.call('POST', `/api/groups/${id}/members`, { members: [ann.id] })).status, 403);
  assert.equal((await ann.call('POST', `/api/groups/${id}/members`, { members: [cat.id] })).status, 204);
  assert.equal((await ann.call('POST', `/api/groups/${id}/members`, { members: [cat.id] })).status, 400);
  // New members don't see what was said before.
  const catChat = (await live(cat)).snapshot.chats.find((c: { contact: string }) => c.contact === id);
  assert.deepEqual(catChat.messages.map((m: { kind: string }) => m.kind), ['system']);
  assert.deepEqual((await cat.call('GET', `/api/chats/${id}/messages?before=${catChat.messages[0].seq}`)).data.messages, []);
  assert.equal((await cat.call('PUT', `/api/messages/${early.id}/star`, { starred: true })).status, 404);

  assert.equal((await bob.call('PATCH', `/api/groups/${id}`, { name: 'Bob’s' })).status, 403);
  const bobLive = await live(bob);
  const jpeg = Buffer.from('ffd8ff00', 'hex').toString('base64');
  assert.equal((await ann.call('PATCH', `/api/groups/${id}`, { name: 'Three', photo: jpeg })).status, 204);
  const { group } = await bobLive.next('group');
  assert.equal(group.name, 'Three');
  assert.equal((await fetch(base + group.photoURL, { headers: { cookie: bob.cookie } })).headers.get('content-type'), 'image/jpeg');

  // An admin can take back anyone's message. Others can't.
  const { data: rude } = await send(bob, id, 'rude');
  assert.equal((await cat.call('DELETE', `/api/messages/${rude.id}?everyone=true`)).status, 403);
  assert.equal((await ann.call('DELETE', `/api/messages/${rude.id}?everyone=true`)).status, 204);

  assert.equal((await ann.call('PUT', `/api/groups/${id}/admins/${ann.id}`, { admin: false })).status, 400);
  assert.equal((await ann.call('DELETE', `/api/groups/${id}/members/${cat.id}`)).status, 204);
  assert.equal((await send(cat, id, 'still here?')).status, 404);
  assert.ok(!(await live(cat)).snapshot.chats.some((c: { contact: string }) => c.contact === id));
  // The last admin leaves, so the one who has been there longest takes over.
  assert.equal((await ann.call('DELETE', `/api/groups/${id}/members/${ann.id}`)).status, 204);
  const { group: rest } = await bobLive.next('group', (event) => event.group.members.length === 1);
  assert.deepEqual(rest.members.map((m: { id: string; admin: boolean }) => [m.id, m.admin]), [[bob.id, true]]);
  assert.equal((await bob.call('DELETE', `/api/groups/${id}/members/${bob.id}`)).status, 204);
});

test('last seen and read ticks can be hidden, and an about line shown', async () => {
  const { ann, bob } = await pals();
  const annLive = await live(ann);
  await db.query('update users set last_seen = now() where id = $1', [bob.id]);
  const { data: me } = await bob.call('PATCH', '/api/me', { hideSeen: true, hideRead: true, about: ' Busy ' });
  assert.deepEqual([me.hideSeen, me.hideRead, me.about], [true, true, 'Busy']);
  const { contact } = await annLive.next('contact', (event) => event.contact.about === 'Busy');
  assert.equal(contact.lastSeen, null);
  const { data: sent } = await send(ann, bob.id, 'did you see this?');
  await seen(bob, ann.id, sent.seq, true);
  const event = await annLive.next('seen', (e) => e.by === bob.id && e.delivered === sent.seq);
  assert.ok(event.read < sent.seq);
  assert.equal((await live(bob)).snapshot.chats[0].myRead, sent.seq);
  assert.ok((await live(ann)).snapshot.chats[0].read < sent.seq);
});

test('notifications go to signed-in devices that asked, except for muted chats', async () => {
  const { ann, bob } = await pals();
  assert.ok((await bob.call('GET', '/api/push')).data.key.length > 80);
  const keys = { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) };
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com:8443/x']) {
    assert.equal((await bob.call('PUT', '/api/push', { endpoint, ...keys })).status, 400, endpoint);
  }
  const endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`;
  assert.equal((await bob.call('PUT', '/api/push', { endpoint, ...keys })).status, 204);
  const got = () => pushes.filter((push) => push.to.startsWith(endpoint));
  const until = async (count: number) => {
    for (let i = 0; i < 100 && got().length < count; i++) await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(got().length, count);
  };
  await send(ann, bob.id, 'wake up');
  await until(1);
  assert.deepEqual([got()[0].chat, got()[0].title, got()[0].body], [ann.id, 'Ann', 'wake up']);
  await bob.call('PUT', `/api/chats/${ann.id}/settings`, { muted: true });
  await send(ann, bob.id, 'psst');
  await bob.call('PUT', `/api/chats/${ann.id}/settings`, { muted: false });
  await send(ann, bob.id, 'again');
  await until(2);
  assert.equal(got()[1].body, 'again');
  await bob.call('PUT', '/api/push', { endpoint: `${endpoint}gone`, ...keys });
  await send(ann, bob.id, 'both');
  await until(4);
  await send(ann, bob.id, 'only one is left');
  await until(5);
  await bob.call('POST', '/api/auth/signout');
  await send(ann, bob.id, 'nobody home');
  await new Promise((resolve) => setTimeout(resolve, 100));
  await until(5);
});

test('changing the password signs out other devices, and a deleted account leaves only its messages', async () => {
  const { ann, bob } = await pals();
  const phone = new Browser();
  assert.equal((await phone.call('POST', '/api/auth/signin', { email: bob.email, password: 'correct horse' })).status, 200);
  const phoneLive = await live(phone);
  assert.equal((await bob.call('PUT', '/api/me/password', { current: 'wrong', password: 'battery staple' })).status, 403);
  assert.equal((await bob.call('PUT', '/api/me/password', { current: 'correct horse', password: 'battery staple' })).status, 200);
  assert.equal(await phoneLive.closed(), 4401);
  assert.equal((await phone.call('GET', '/api/me')).status, 401);
  assert.equal((await bob.call('GET', '/api/me')).status, 200);

  const id = `g-${randomUUID()}`;
  await bob.call('POST', '/api/groups', { id, name: 'Ours', members: [ann.id] });
  await bob.call('POST', '/api/posts', { id: randomUUID(), text: 'my post' });
  const annLive = await live(ann);
  assert.equal((await bob.call('POST', '/api/me/delete', { password: 'correct horse' })).status, 403);
  assert.equal((await bob.call('POST', '/api/me/delete', { password: 'battery staple' })).status, 204);
  const { contact } = await annLive.next('contact', (event) => event.contact.id === bob.id);
  assert.deepEqual([contact.displayName, contact.username, contact.photoURL], ['Deleted account', '', '']);
  await annLive.next('group', (event) => event.chat === id && event.group.members.length === 1 && event.group.members[0].admin);
  assert.equal((await bob.call('GET', '/api/me')).status, 401);
  assert.equal((await phone.call('POST', '/api/auth/signin', { email: bob.email, password: 'battery staple' })).status, 401);
  assert.equal((await ann.call('GET', `/api/people?q=${bob.username}`)).status, 404);
  assert.equal((await send(ann, bob.id, 'hello?')).status, 404);
  assert.equal((await ann.call('GET', '/api/timeline')).data.posts.length, 0);
  const chat = (await live(ann)).snapshot.chats.find((c: { contact: string }) => c.contact === bob.id);
  assert.deepEqual(chat.messages.map((m: { text: string }) => m.text), ['hi', 'hello']);
  // The address can be used again.
  assert.equal((await phone.call('POST', '/api/auth/signup', { name: 'Bob', username: bob.username, email: bob.email, password: 'correct horse' })).status, 200);
});

const APP = 'https://localhost';
/** The phone app: keeps a token and a media key, and never has cookies. */
class Phone {
  token = '';
  mediaKey = '';
  id = '';
  browser = new Browser();
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const answer = await this.browser.call(method, path, body, { origin: APP, ...(this.token && { authorization: `Bearer ${this.token}` }), ...headers });
    const session = answer.headers.get('hike-session');
    if (session) [this.token, this.mediaKey] = session.split(' ');
    return answer;
  }
}
async function phoneOf(person: { email: string }) {
  const phone = new Phone();
  const { status, data } = await phone.call('POST', '/api/auth/signin', { email: person.email, password: 'correct horse' });
  assert.equal(status, 200);
  phone.id = data.id;
  return phone;
}

test('phone app: signs in with a token, and cookies never count', async () => {
  const { ann, bob } = await pals();
  const phone = await phoneOf(ann);
  assert.ok(phone.token && phone.mediaKey && phone.token !== phone.mediaKey);
  assert.equal(phone.browser.cookies.size, 0);
  const me = await phone.call('GET', '/api/me');
  assert.equal(me.data.id, ann.id);
  assert.equal(me.headers.get('access-control-allow-origin'), APP);
  assert.equal(phone.browser.cookies.size, 0);
  assert.equal((await phone.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, text: 'from my phone' })).status, 200);

  // A page that only claims to be the app can't borrow a browser's cookie.
  assert.equal((await ann.call('GET', '/api/me', undefined, { origin: APP })).status, 401);
  assert.equal((await ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, text: 'x' }, { origin: APP })).status, 401);
  const asked = await phone.call('OPTIONS', '/api/messages');
  assert.deepEqual([asked.status, asked.headers.get('access-control-allow-credentials')], [204, null]);
  const elsewhere = await phone.call('OPTIONS', '/api/messages', undefined, { origin: 'https://evil.example' });
  assert.equal(elsewhere.headers.get('access-control-allow-origin'), null);

  await phone.call('POST', '/api/auth/signout');
  assert.equal((await phone.call('GET', '/api/me')).status, 401);
  assert.equal((await ann.call('GET', '/api/me')).status, 200);
});

test('phone app: the live connection takes a token', async () => {
  const { ann, bob } = await pals();
  const phone = await phoneOf(ann);
  const address = `${base.replace('http', 'ws')}/api/live`;
  const socket = new WebSocket(address, ['hike', phone.token], { headers: { origin: APP } });
  const texts: string[] = [];
  socket.on('message', (data) => texts.push(String(data)));
  const has = async (words: string) => {
    for (let i = 0; i < 200 && !texts.some((text) => text.includes(words)); i++) await new Promise((resolve) => setTimeout(resolve, 10));
    assert.ok(texts.some((text) => text.includes(words)), words);
  };
  await has('"snapshot"');
  assert.equal(socket.protocol, 'hike');
  await send(bob, ann.id, 'hello phone');
  await has('hello phone');
  const closed = new Promise<number>((done) => socket.on('close', done));
  await phone.call('POST', '/api/auth/signout');
  assert.equal(await closed, 4401);
  const refused = new WebSocket(address, ['hike', phone.token], { headers: { origin: APP } });
  await new Promise<void>((done) => refused.on('error', () => done()));
});

test('phone app: a media key opens pictures and nothing else', async () => {
  const { ann, bob } = await pals();
  const phone = await phoneOf(ann);
  const jpeg = Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(20)]).toString('base64');
  await bob.call('PUT', '/api/me/photo', { data: jpeg });
  const { photoURL } = (await bob.call('GET', '/api/me')).data;
  const open = (path: string, key: string) => fetch(`${base}${path}?key=${key}`).then((response) => response.status);
  assert.equal(await open(photoURL, phone.mediaKey), 200);
  assert.equal(await open(photoURL, 'wrong'), 401);
  assert.equal(await open(photoURL, phone.token), 401);
  assert.equal(await open('/api/me', phone.mediaKey), 401);
  assert.equal((await phone.call('GET', '/api/me', undefined, { authorization: `Bearer ${phone.mediaKey}` })).status, 401);
  await phone.call('POST', '/api/auth/signout');
  assert.equal(await open(photoURL, phone.mediaKey), 401);
});

test('phone app: Google sign-in comes back with a code that only the right phone can use once', async () => {
  Object.assign(googleClaims, { sub: 'phone1', email: 'paula@example.com', email_verified: true, name: 'Paula', picture: '' });
  const secret = 'a-long-secret';
  const window = new Browser();
  const start = await window.call('GET', `/api/auth/google?app=${createHash('sha256').update(secret).digest('hex')}`);
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
  const callback = () => window.call('GET', `/api/auth/google/callback?code=c&state=${state}`);
  const back = new URL((await callback()).headers.get('location')!);
  assert.equal(back.protocol, 'com.hatrigt.hike:');
  assert.ok(![...window.cookies.keys()].some((name) => name.includes('session')));
  const code = back.searchParams.get('code');
  const thief = new Phone();
  assert.equal((await thief.call('POST', '/api/auth/app', { code, secret: 'guess' })).status, 400);
  const phone = new Phone();
  assert.equal((await phone.call('POST', '/api/auth/app', { code, secret })).status, 400);

  const again = await window.call('GET', `/api/auth/google?app=${createHash('sha256').update(secret).digest('hex')}`);
  const nextState = new URL(again.headers.get('location')!).searchParams.get('state')!;
  const next = new URL((await window.call('GET', `/api/auth/google/callback?code=c&state=${nextState}`)).headers.get('location')!);
  const entered = await phone.call('POST', '/api/auth/app', { code: next.searchParams.get('code'), secret });
  assert.deepEqual([entered.status, entered.data.email], [200, 'paula@example.com']);
  assert.equal((await phone.call('GET', '/api/me')).status, 200);
  assert.equal((await phone.call('POST', '/api/auth/app', { code: next.searchParams.get('code'), secret })).status, 400);
});

test('phone app: notifications go to phones that asked, until they sign out', async () => {
  const { ann, bob } = await pals();
  const phone = await phoneOf(bob);
  assert.equal((await phone.call('GET', '/api/push')).data.phones, true);
  const token = `phone:${randomUUID()}`;
  assert.equal((await phone.call('PUT', '/api/push/phone', { token: 'no spaces allowed in here' })).status, 400);
  assert.equal((await phone.call('PUT', '/api/push/phone', { token, sound: '../bell' })).status, 400);
  assert.equal((await phone.call('PUT', '/api/push/phone', { token })).status, 204);
  assert.equal((await phone.call('PUT', '/api/push/phone', { token: `${token}gone` })).status, 204);
  const got = () => phoneNotes.filter((note) => note.token.startsWith(token));
  const until = async (count: number) => {
    for (let i = 0; i < 100 && got().length < count; i++) await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(got().length, count);
  };
  await send(ann, bob.id, 'ring ring');
  await until(2);
  assert.deepEqual([got()[0].chat, got()[0].title, got()[0].body], [ann.id, 'Ann', 'ring ring']);
  assert.equal(got()[0].sound, null);
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal((await phone.call('PUT', '/api/push/phone', { token, sound: 'bell' })).status, 204);
  await send(ann, bob.id, 'one phone left');
  await until(3);
  assert.equal(got()[2].sound, 'bell');
  await phone.call('POST', '/api/auth/signout');
  await send(ann, bob.id, 'nobody home');
  await new Promise((resolve) => setTimeout(resolve, 100));
  await until(3);
});

test('phone notifications are signed for Google, and phones without the app are reported', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const seenRequests: { url: string; auth: string; body: string }[] = [];
  const google = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    seenRequests.push({ url: request.url!, auth: request.headers.authorization ?? '', body });
    if (request.url === '/token') return response.end(JSON.stringify({ access_token: 'access', expires_in: 3600 }));
    response.statusCode = body.includes('old-phone') ? 404 : 200;
    response.end('{}');
  });
  await new Promise<void>((resolve) => google.listen(0, '127.0.0.1', resolve));
  try {
    const address = `http://127.0.0.1:${(google.address() as AddressInfo).port}`;
    const account = { project_id: 'p1', client_email: 'a@b.c', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };
    const sendNote = createFcm(account, 60, `${address}/token`, address);
    const note = { chat: 'c1', title: 'Ann', body: 'hi', sound: null };
    assert.equal(await sendNote('new-phone', { ...note, sound: 'bell' }), true);
    assert.equal(await sendNote('old-phone', note), false);
    assert.deepEqual(seenRequests.map(({ url }) => url), ['/token', '/v1/projects/p1/messages:send', '/v1/projects/p1/messages:send']);
    const [head, claims, signature] = new URLSearchParams(seenRequests[0].body).get('assertion')!.split('.');
    assert.ok(createVerify('RSA-SHA256').update(`${head}.${claims}`).verify(publicKey, signature, 'base64url'));
    assert.equal(seenRequests[1].auth, 'Bearer access');
    const { message } = JSON.parse(seenRequests[1].body);
    assert.deepEqual([message.token, message.notification, message.data, message.android.notification.tag], ['new-phone', { title: 'Ann', body: 'hi' }, { chat: 'c1' }, 'c1']);
    assert.deepEqual(seenRequests.slice(1).map(({ body }) => JSON.parse(body).message.android.notification.channel_id), ['messages-bell', 'messages']);
  } finally {
    google.close();
  }
});

type Live = Awaited<ReturnType<typeof live>>;
const say = (connection: Live, event: object) => connection.socket.send(JSON.stringify(event));
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** The line a finished call leaves in the chat. */
const callLine = async (connection: Live) => JSON.parse((await connection.next('message', (e) => e.message.kind === 'system' && e.message.text.includes('"call"'))).message.text);

test('calls: ring every device, answer on one, talk and hang up', async () => {
  const { ann, bob } = await pals();
  const eve = await join_('Eve');
  const bobToo = new Browser();
  await bobToo.call('POST', '/api/auth/signin', { email: bob.email, password: 'correct horse' });
  const endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`;
  await bob.call('PUT', '/api/push', { endpoint, p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) });
  const [annLive, bobLive, bobTooLive, eveLive] = [await live(ann), await live(bob), await live(bobToo), await live(eve)];
  assert.deepEqual(bobLive.snapshot.calls, []);

  const id = randomUUID();
  say(annLive, { type: 'call-start', id, to: bob.id, video: false });
  const joined = await annLive.next('call-joined');
  assert.deepEqual([joined.id, joined.people], [id, []]);
  assert.match(joined.ice[0].urls[0], /^stun:/);
  for (const device of [bobLive, bobTooLive]) {
    const { call } = await device.next('call');
    assert.deepEqual([call.id, call.chat, call.video, call.from, call.people, call.ringing], [id, ann.id, false, ann.id, [ann.id], [bob.id]]);
  }
  assert.equal((await annLive.next('call')).call.chat, bob.id);
  for (let i = 0; i < 100 && !pushes.some((push) => push.to === endpoint); i++) await pause(10);
  assert.deepEqual(pushes.filter((push) => push.to === endpoint).map(({ body, ring }) => [body, ring]), [['Incoming voice call', true]]);
  // Someone who opens Hike while it rings sees the call.
  const late = await live(bobToo);
  assert.equal(late.snapshot.calls[0].id, id);
  late.socket.close();

  // Nobody else can get in, or say anything to the people in it.
  say(eveLive, { type: 'call-join', id });
  assert.equal((await eveLive.next('call-over')).reason, 'unavailable');
  say(eveLive, { type: 'call-signal', id, to: ann.id, data: { offer: 'evil' } });
  say(bobLive, { type: 'call-signal', id, to: ann.id, data: { offer: 'too early' } });

  say(bobLive, { type: 'call-join', id });
  assert.deepEqual((await bobLive.next('call-joined')).people, [ann.id]);
  assert.deepEqual((await annLive.next('call', (e) => e.call.people.length === 2)).call.ringing, []);
  say(bobTooLive, { type: 'call-join', id });
  assert.equal((await bobTooLive.next('call-over')).reason, 'elsewhere');
  say(bobTooLive, { type: 'call-signal', id, to: ann.id, data: { offer: 'other device' } });
  say(bobLive, { type: 'call-signal', id, to: ann.id, data: { offer: 'v=0' } });
  assert.deepEqual((await annLive.next('call-signal')).data, { offer: 'v=0' }, 'only what the device in the call says is passed on');
  say(annLive, { type: 'call-signal', id, to: bob.id, data: { answer: 'v=0' } });
  assert.equal((await bobLive.next('call-signal')).from, ann.id);
  assert.equal(bobTooLive.events.some((event) => event.type === 'call-signal'), false);

  // A third person finds them busy, and it shows as missed.
  const { ann: cat } = await pals('Cat', 'Dan');
  await send(cat, bob.id, 'hi');
  await send(bob, cat.id, 'hi');
  const catLive = await live(cat);
  const other = randomUUID();
  say(catLive, { type: 'call-start', id: other, to: bob.id, video: true });
  assert.deepEqual([(await catLive.next('call-over')).reason, await callLine(catLive)], ['busy', { did: 'call', video: true, seconds: 0, who: [cat.id] }]);

  // Long enough to see that an answered call isn't cut off when the ringing would have stopped.
  await pause(1300);
  assert.equal(annLive.events.some((event) => event.type === 'call-over' && event.id === id), false);
  say(annLive, { type: 'call-leave', id });
  for (const device of [annLive, bobLive, bobTooLive]) assert.equal((await device.next('call-over', (e) => e.id === id && e.reason === 'ended')).id, id);
  const line = await callLine(annLive);
  assert.deepEqual([line.video, line.who, line.seconds >= 1 && line.seconds < 5], [false, [ann.id, bob.id], true]);
  assert.deepEqual((await live(bob)).snapshot.calls, []);
});

test('calls: unanswered, declined, and only between people who chat', async () => {
  const { ann, bob } = await pals();
  const eve = await join_('Eve');
  const phone = await phoneOf(bob);
  const token = `phone:${randomUUID()}`;
  await phone.call('PUT', '/api/push/phone', { token });
  const [annLive, bobLive, eveLive] = [await live(ann), await live(bob), await live(eve)];

  for (const bad of [{ to: eve.id }, { to: ann.id }, { to: `g-${randomUUID()}` }, { to: bob.id, id: 'x' }, { to: bob.id, video: 'yes' }]) {
    say(eveLive, { type: 'call-start', id: randomUUID(), video: false, ...bad });
  }
  say(eveLive, { type: 'call-start', id: randomUUID(), to: ann.id, video: false });
  assert.equal((await eveLive.next('call-over')).reason, 'unavailable', 'strangers can’t ring');
  assert.equal(annLive.events.some((event) => event.type === 'call'), false);

  const first = randomUUID();
  say(annLive, { type: 'call-start', id: first, to: bob.id, video: true });
  await bobLive.next('call');
  assert.equal((await annLive.next('call-over', (e) => e.id === first)).reason, 'missed');
  assert.deepEqual(await callLine(bobLive), { did: 'call', video: true, seconds: 0, who: [ann.id] });
  const notes = phoneNotes.filter((note) => note.token === token);
  assert.deepEqual(notes.map(({ body, ring, chat }) => [body, ring, chat]), [['Incoming video call', true, ann.id], ['Missed video call', false, ann.id]]);

  const second = randomUUID();
  say(annLive, { type: 'call-start', id: second, to: bob.id, video: false });
  await bobLive.next('call', (e) => e.call.id === second);
  say(bobLive, { type: 'call-leave', id: second });
  assert.equal((await annLive.next('call-over', (e) => e.id === second)).reason, 'declined');

  // Hanging up before anyone answers stops the ringing.
  const third = randomUUID();
  say(annLive, { type: 'call-start', id: third, to: bob.id, video: false });
  await bobLive.next('call', (e) => e.call.id === third);
  say(annLive, { type: 'call-leave', id: third });
  assert.equal((await bobLive.next('call-over', (e) => e.id === third)).id, third);

  // Both ringing each other at once end up in one call.
  const [mine, theirs] = [randomUUID(), randomUUID()];
  say(annLive, { type: 'call-start', id: mine, to: bob.id, video: false });
  await bobLive.next('call', (e) => e.call.id === mine);
  say(bobLive, { type: 'call-start', id: theirs, to: ann.id, video: false });
  const redirect = await bobLive.next('call-over', (e) => e.id === theirs);
  assert.deepEqual([redirect.reason, redirect.join], ['ongoing', mine]);
  say(bobLive, { type: 'call-join', id: mine });
  await bobLive.next('call-joined', (e) => e.id === mine);

  // A dropped connection can come back to its call.
  annLive.socket.close();
  const back = await live(ann);
  assert.deepEqual(back.snapshot.calls[0].people, [ann.id, bob.id]);
  say(back, { type: 'call-join', id: mine });
  const again = await back.next('call-joined');
  assert.deepEqual([again.again, again.people], [true, [bob.id]]);
  // So can a phone that changed networks, whose old connection still looks alive from here.
  const moved = await live(ann);
  say(moved, { type: 'call-join', id: mine });
  assert.equal((await moved.next('call-joined')).again, true);
  assert.equal((await back.next('call-over', (e) => e.id === mine)).reason, 'elsewhere');
  say(back, { type: 'call-signal', id: mine, to: bob.id, data: { offer: 'old connection' } });
  say(moved, { type: 'call-signal', id: mine, to: bob.id, data: { offer: 'v=1' } });
  assert.deepEqual((await bobLive.next('call-signal', (e) => e.id === mine)).data, { offer: 'v=1' });
  say(moved, { type: 'call-leave', id: mine });
  await bobLive.next('call-over', (e) => e.id === mine);

  await bob.call('PUT', `/api/chats/${ann.id}/settings`, { blocked: true });
  const blocked = randomUUID();
  say(back, { type: 'call-start', id: blocked, to: bob.id, video: false });
  assert.equal((await back.next('call-over', (e) => e.id === blocked)).reason, 'unavailable');
});

test('calls: a group rings everyone, and goes on while two are in it', async () => {
  const { ann, bob } = await pals();
  const cat = await join_('Cat');
  const eve = await join_('Eve');
  await send(ann, cat.id, 'hi');
  await send(cat, ann.id, 'hi');
  const group = `g-${randomUUID()}`;
  await ann.call('POST', '/api/groups', { id: group, name: 'Goa', members: [bob.id, cat.id] });
  const [annLive, bobLive, catLive, eveLive] = [await live(ann), await live(bob), await live(cat), await live(eve)];

  const id = randomUUID();
  say(eveLive, { type: 'call-start', id: randomUUID(), to: group, video: true });
  assert.equal((await eveLive.next('call-over')).reason, 'unavailable');
  say(annLive, { type: 'call-start', id, to: group, video: true });
  const { call } = await catLive.next('call');
  assert.deepEqual([call.chat, call.ringing.sort()], [group, [bob.id, cat.id].sort()]);
  say(catLive, { type: 'call-leave', id });
  assert.deepEqual((await annLive.next('call', (e) => e.call.ringing.length === 1)).call.ringing, [bob.id]);
  say(bobLive, { type: 'call-join', id });
  assert.deepEqual((await bobLive.next('call-joined')).people, [ann.id]);
  // Whoever said no can still come in later.
  say(catLive, { type: 'call-join', id });
  assert.deepEqual((await catLive.next('call-joined')).people, [ann.id, bob.id]);
  say(eveLive, { type: 'call-join', id });
  assert.equal((await eveLive.next('call-over', (e) => e.id === id)).reason, 'unavailable');
  say(catLive, { type: 'call-signal', id, to: bob.id, data: { offer: 'v=0' } });
  assert.equal((await bobLive.next('call-signal')).from, cat.id);

  say(annLive, { type: 'call-leave', id });
  assert.deepEqual((await bobLive.next('call', (e) => e.call.people.length === 2 && !e.call.people.includes(ann.id))).call.people, [bob.id, cat.id]);
  assert.equal(bobLive.events.some((event) => event.type === 'call-over'), false);
  say(bobLive, { type: 'call-leave', id });
  await catLive.next('call-over');
  const line = await callLine(catLive);
  assert.deepEqual([line.video, line.who.sort(), line.seconds > 0], [true, [ann.id, bob.id, cat.id].sort(), true]);
});

test('calls: more people are rung into a call that is going on', async () => {
  const { ann, bob } = await pals();
  const cat = await join_('Cat');
  const dan = await join_('Dan');
  const eve = await join_('Eve');
  for (const friend of [cat, dan]) {
    await send(ann, friend.id, 'hi');
    await send(friend, ann.id, 'hi');
  }
  const [annLive, bobLive, catLive, danLive, eveLive] = [await live(ann), await live(bob), await live(cat), await live(dan), await live(eve)];

  const id = randomUUID();
  say(annLive, { type: 'call-start', id, to: bob.id, video: true });
  await bobLive.next('call');
  // Nobody from outside the call can bring people in.
  say(catLive, { type: 'call-add', id, people: [dan.id] });
  say(bobLive, { type: 'call-join', id });
  await bobLive.next('call-joined');

  // Ann chats with Cat and Dan, not with Eve. Bob knows none of them.
  say(annLive, { type: 'call-add', id, people: [cat.id, dan.id, eve.id, bob.id, ann.id] });
  const rung = (await catLive.next('call')).call;
  assert.deepEqual([rung.chat, rung.ringing.sort(), rung.people.sort()], [ann.id, [cat.id, dan.id].sort(), [ann.id, bob.id].sort()]);
  assert.equal((await catLive.next('contact', (e) => e.contact.id === bob.id)).contact.lastSeen, null, 'a stranger in the call gets a name and a face');
  assert.equal((await bobLive.next('contact', (e) => e.contact.id === cat.id)).contact.displayName, 'Cat');
  assert.equal((await bobLive.next('call', (e) => e.call.ringing.length === 2)).call.chat, ann.id, 'for the first two it stays their own call');
  assert.equal(eveLive.events.some((event) => event.type === 'call'), false);

  say(danLive, { type: 'call-leave', id });
  assert.deepEqual((await annLive.next('call', (e) => e.call.ringing.length === 1 && e.call.people.length === 2)).call.ringing, [cat.id]);
  say(catLive, { type: 'call-join', id });
  assert.deepEqual((await catLive.next('call-joined')).people.sort(), [ann.id, bob.id].sort());
  say(catLive, { type: 'call-signal', id, to: bob.id, data: { offer: 'v=0' } });
  assert.equal((await bobLive.next('call-signal')).from, cat.id);
  // A connection that comes back in the middle still knows who the strangers are.
  const back = (await (await live(bob)).next('snapshot')).contacts.find((contact: { id: string }) => contact.id === cat.id);
  assert.deepEqual([back?.displayName, back?.lastSeen], ['Cat', null]);

  // The one it began with can go. The others talk on.
  say(bobLive, { type: 'call-leave', id });
  assert.deepEqual((await catLive.next('call', (e) => e.call.people.length === 2 && !e.call.people.includes(bob.id))).call.people.sort(), [ann.id, cat.id].sort());
  assert.equal(catLive.events.some((event) => event.type === 'call-over'), false);
  // Someone who said no can be rung again.
  say(annLive, { type: 'call-add', id, people: [dan.id] });
  assert.deepEqual((await danLive.next('call', (e) => e.call.ringing.includes(dan.id) && e.call.people.length === 2)).call.chat, ann.id);
  say(annLive, { type: 'call-leave', id });
  await catLive.next('call-over');
  const line = await callLine(catLive);
  assert.deepEqual([line.video, line.who.sort(), line.seconds > 0], [true, [ann.id, bob.id, cat.id].sort(), true]);
  assert.equal((await callLine(danLive)).seconds, 0);
});
