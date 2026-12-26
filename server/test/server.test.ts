import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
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
  postgres = await startPostgres(join(folder, 'db'), 5435);
  db = connect(postgres.url);
  await migrate(db);
  await migrate(db); // Running it again must be harmless.
  await new Promise<void>((resolve) => fakeGoogle.listen(0, '127.0.0.1', resolve));
  config = { ...readConfig({ DATABASE_URL: postgres.url }), firebaseHash: FIREBASE, trustProxy: 1 };
  app = await buildApp(db, config, {
    mail: async (to, _subject, text) => mails.push({ to, text }),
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
  const { status, data } = await browser.call('POST', '/api/auth/signup', { name, email, password: 'correct horse' });
  assert.equal(status, 200);
  browser.id = data.id;
  return Object.assign(browser, { email });
}

/** Opens a live connection and collects everything it receives. */
async function live(browser: Browser, query = '') {
  const socket = new WebSocket(`${base.replace('http', 'ws')}/api/live${query}`, {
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

test('sign up, sign in and sign out', async () => {
  const ann = await join_('Ann');
  assert.equal((await ann.call('GET', '/api/me')).data.displayName, 'Ann');

  const other = new Browser();
  const details = { name: 'X', email: ann.email.toUpperCase(), password: 'something else' };
  assert.equal((await other.call('POST', '/api/auth/signup', details)).data.code, 'email-taken');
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
  const good = { name: 'A', email: 'a@example.com', password: '12345678' };
  for (const change of [{ name: '  ' }, { name: 'a'.repeat(51) }, { email: 'nope' }, { password: '1234567' }, { name: null }]) {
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
    ['GET', '/api/messages?before=99'],
    ['POST', '/api/messages', { id: randomUUID(), to: 'x', text: 'x' }],
    ['POST', '/api/messages/mark', { ids: [], read: true }],
    ['PUT', '/api/messages/x/reaction', { emoji: 'x' }],
    ['PUT', '/api/chats/x/theme', { theme: 'mint' }],
    ['GET', '/api/people?q=ann'],
    ['GET', '/api/timeline'],
    ['GET', '/api/activity'],
    ['GET', '/api/posts/x/photo'],
    ['GET', '/api/posts/x/comments'],
    ['POST', '/api/posts', { id: randomUUID(), text: 'x' }],
    ['POST', '/api/posts/x/comments', { id: randomUUID(), text: 'x' }],
    ['PUT', '/api/posts/x/like', { liked: true }],
    ['DELETE', '/api/posts/x'],
    ['DELETE', '/api/comments/x'],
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
  assert.deepEqual([got.message.id, got.message.from, got.message.to, got.message.read], [id, ann.id, bob.id, false]);
  await annLive.next('message');

  // The sender and strangers can't fake ticks.
  for (const person of [ann, eve]) await person.call('POST', '/api/messages/mark', { ids: [id], read: true });
  assert.equal((await db.query('select read from messages where id = $1', [id])).rows[0].read, false);
  await bob.call('POST', '/api/messages/mark', { ids: [id], read: false });
  await annLive.next('marked', (event) => !event.read && event.ids[0] === id);
  await bob.call('POST', '/api/messages/mark', { ids: [id], read: true });
  await annLive.next('marked', (event) => event.read && event.ids[0] === id);

  assert.equal((await eve.call('PUT', `/api/messages/${id}/reaction`, { emoji: '😈' })).status, 404);
  await bob.call('PUT', `/api/messages/${id}/reaction`, { emoji: '👍' });
  await bob.call('PUT', `/api/messages/${id}/reaction`, { emoji: '❤️' });
  await annLive.next('reaction', (event) => event.emoji === '❤️' && event.userId === bob.id);

  bobLive.socket.send(JSON.stringify({ type: 'typing', to: ann.id, typing: true }));
  assert.equal((await annLive.next('typing')).from, bob.id);
  await ann.call('PUT', `/api/chats/${bob.id}/theme`, { theme: 'mint' });
  await bobLive.next('theme', (event) => event.theme === 'mint');
  assert.equal((await ann.call('PUT', `/api/chats/${bob.id}/theme`, { theme: 'x' })).status, 400);
  assert.equal((await ann.call('PUT', `/api/chats/${ann.id}/theme`, { theme: 'mint' })).status, 404);

  const again = await live(ann);
  const saved = again.snapshot.messages[0];
  assert.deepEqual([saved.read, saved.delivered, saved.reactions], [true, true, { [bob.id]: '❤️' }]);
  assert.equal(again.snapshot.themes[0].theme, 'mint');
  await bob.call('PUT', `/api/messages/${id}/reaction`, { emoji: null });
  await again.next('reaction', (event) => event.emoji === null);

  assert.deepEqual((await live(eve)).snapshot.messages, []);
  assert.deepEqual((await eve.call('GET', '/api/messages?before=999999')).data.messages, []);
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
  // Sender and time always come from the server.
  const forged = await ann.call('POST', '/api/messages', { id: randomUUID(), to: bob.id, text: 'x', from: bob.id, at: 0 });
  assert.equal(forged.data.from, ann.id);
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
    const received = [...snapshot.messages, ...events.filter((e) => e.type === 'message').map((e) => e.message)];
    assert.deepEqual([...new Set(received.map((message) => message.text))], texts);
  }
});

test('older messages load page by page, in order', async () => {
  const [ann, bob] = [await join_('Ann'), await join_('Bob')];
  await db.query(
    `insert into messages (id, sender_id, recipient_id, text)
     select 'bulk-' || $1 || n, case n % 2 when 0 then $1 else $2 end, case n % 2 when 0 then $2 else $1 end, n::text as body
     from generate_series(1, 1200) n order by n`,
    [ann.id, bob.id]
  );
  const { snapshot } = await live(ann);
  assert.equal(snapshot.messages.length, 500);
  assert.equal(snapshot.hasOlder, true);
  const all = [...snapshot.messages];
  for (let more = true; more; ) {
    const { data } = await ann.call('GET', `/api/messages?before=${all[0].seq}`);
    all.unshift(...data.messages);
    more = data.hasOlder;
  }
  assert.deepEqual(all.map((message) => Number(message.text)), Array.from({ length: 1200 }, (_, i) => i + 1));
  assert.equal((await live(ann, '?limit=1000')).snapshot.messages.length, 1000);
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

test('people are found by exact username, phone or email, and strangers stay hidden', async () => {
  const [ann, bob, eve] = [await join_('Ann'), await join_('Bob'), await join_('Eve')];
  const [annLive, bobLive] = [await live(ann), await live(bob)];
  assert.deepEqual(annLive.snapshot.contacts.map((c: { id: string }) => c.id), [ann.id], 'strangers are not listed');

  const mine = (await bob.call('GET', '/api/me')).data;
  assert.match(mine.username, /^(hiker|bob)\d*$/);
  const digits = String(Math.floor(Math.random() * 1e8)).padStart(8, '0');
  const saved = await bob.call('PATCH', '/api/me', { username: `@Bob_${digits}`, phone: `98${digits.slice(0, 3)} ${digits.slice(3)}` });
  assert.deepEqual([saved.data.username, saved.data.phone, saved.data.displayName], [`bob_${digits}`, `+9198${digits}`, 'Bob']);

  const find = (q: string) => ann.call('GET', `/api/people?q=${encodeURIComponent(q)}`);
  for (const q of [`bob_${digits}`, `@BOB_${digits} `, `98${digits}`, `+91 98${digits}`, `098${digits}`, ` ${bob.email.toUpperCase()}`]) {
    const { status, data } = await find(q);
    assert.equal(status, 200, q);
    assert.deepEqual(Object.keys(data).sort(), ['displayName', 'id', 'lastSeen', 'photoURL', 'username']);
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
  const seen = JSON.stringify([bobLive.events, (await live(bob)).snapshot]);
  assert.ok(!seen.includes(ann.email) && !seen.includes(bob.email), 'emails stay private');
  assert.ok(!seen.includes(eve.id));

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
  const seen = await timeline(bob);
  assert.deepEqual(seen.posts.map((p: { id: string; text: string }) => [p.id, p.text]), [[post, 'Goa! #fun']]);
  assert.deepEqual(seen.stories.map((p: { id: string; photo: boolean }) => [p.id, p.photo]), [[story, true]]);
  assert.deepEqual(Object.keys(seen.posts[0].author).sort(), ['displayName', 'id', 'photoURL']);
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
  ] as const) assert.equal((await eve.call(method, path, body)).status, 404, `${method} ${path}`);
  assert.ok(!eveLive.events.some((event) => event.type === 'timeline'));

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

  await db.query(`update posts set created_at = now() - interval '25 hours'`);
  const later = await timeline(bob);
  assert.deepEqual([later.posts.length, later.stories.length], [1, 0]);
  assert.equal((await bob.call('GET', `/api/posts/${story}/photo`)).status, 404);
  assert.equal((await bob.call('DELETE', `/api/posts/${post}`)).status, 404);
  assert.equal((await ann.call('DELETE', `/api/posts/${post}`)).status, 204);

  for (const bad of [{}, { text: ' ' }, { text: 'x', story: true }, { photo: 'aGVsbG8gd29ybGQ=' }, { photo: 'eA==' }, { text: 'x'.repeat(1001) }]) {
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
  assert.deepEqual([gina.email, gina.displayName], ['gina@example.com', 'Gina']);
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
      message('orphan', 2, { recipientUid: 'gone' }),
      message('empty', 3, { text: '' }),
    ],
    rooms: [
      { id: 'fb1_fb2', participants: ['fb1', 'fb2'], theme: 'grape', typing: {}, reactions: { 'firebase-message-early': { fb2: '👍', stranger: '👎' } } },
    ],
  };
  const first = await importFirebase(db, data);
  assert.deepEqual([first.users, first.messages, first.reactions, first.skipped.length], [2, 2, 1, 3]);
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
  assert.deepEqual(snapshot.messages.map((m: { text: string }) => m.text), ['early', 'later']);
  assert.deepEqual(snapshot.messages.map((m: { at: string }) => m.at), [at(1).toISOString(), at(5).toISOString()]);
  assert.deepEqual(snapshot.messages.map((m: { delivered: boolean }) => m.delivered), [true, true]);
  assert.equal(snapshot.themes[0].theme, 'grape');
  assert.equal(snapshot.contacts.find((c: { id: string }) => c.id === 'fb2').displayName, 'Two from profile');
});
