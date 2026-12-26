/**
 * Copies accounts, messages, reactions and themes out of Firebase. It only reads from Firebase.
 *
 *   DATABASE_URL=postgres://... node scripts/import-firebase.ts <service-account.json>
 *
 * Get the key from Firebase console > Project settings > Service accounts. Delete it afterwards.
 */
import { createSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { connect, migrate } from '../src/db.ts';
import { importFirebase, type Doc, type FirebaseAccount } from '../src/firebase-import.ts';

const keyFile = process.argv[2];
if (!keyFile || !process.env.DATABASE_URL) {
  console.error('Usage: DATABASE_URL=postgres://... node scripts/import-firebase.ts <service-account.json>');
  process.exit(1);
}
const key = JSON.parse(await readFile(keyFile, 'utf8')) as {
  project_id: string;
  client_email: string;
  private_key: string;
};

async function getAccessToken() {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: key.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(claims)}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url');
  const response = await fetch(claims.aud, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!response.ok) throw new Error(`Google refused the key: ${await response.text()}`);
  return ((await response.json()) as { access_token: string }).access_token;
}

const accessToken = await getAccessToken();

async function get<T>(url: string, query: Record<string, string>) {
  const response = await fetch(`${url}?${new URLSearchParams(query)}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}: ${await response.text()}`);
  return (await response.json()) as T;
}

async function getAll<T>(url: string, field: string, query: Record<string, string>) {
  const items: T[] = [];
  let next = '';
  do {
    const page = await get<Record<string, unknown>>(url, next ? { ...query, ...{ pageToken: next, nextPageToken: next } } : query);
    items.push(...((page[field] as T[] | undefined) ?? []));
    next = (page.nextPageToken as string | undefined) ?? '';
  } while (next);
  return items;
}

/** Firestore wraps every value with its type, such as { "stringValue": "hi" }. */
type Wrapped = Record<string, unknown>;
function unwrap(value: Wrapped): unknown {
  const [[type, inner]] = Object.entries(value);
  if (type === 'timestampValue') return new Date(inner as string);
  if (type === 'integerValue') return Number(inner);
  if (type === 'nullValue') return null;
  if (type === 'mapValue') return unwrapFields((inner as { fields?: Record<string, Wrapped> }).fields);
  if (type === 'arrayValue') return ((inner as { values?: Wrapped[] }).values ?? []).map(unwrap);
  return inner;
}
const unwrapFields = (fields: Record<string, Wrapped> = {}) =>
  Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, unwrap(value)]));

const readCollection = async (name: string): Promise<Doc[]> =>
  (
    await getAll<{ name: string; fields?: Record<string, Wrapped> }>(
      `https://firestore.googleapis.com/v1/projects/${key.project_id}/databases/(default)/documents/${name}`,
      'documents',
      { pageSize: '300' }
    )
  ).map((doc) => ({ ...unwrapFields(doc.fields), id: doc.name.split('/').at(-1)! }));

const identity = 'https://identitytoolkit.googleapis.com';
const [accounts, users, messages, rooms, settings] = await Promise.all([
  getAll<FirebaseAccount>(`${identity}/v1/projects/${key.project_id}/accounts:batchGet`, 'users', { maxResults: '1000' }),
  readCollection('users'),
  readCollection('messages'),
  readCollection('chatRooms'),
  get<{ signIn?: { hashConfig?: Record<string, string | number> } }>(`${identity}/admin/v2/projects/${key.project_id}/config`, {}),
]);
const REDACTED = Buffer.from('REDACTED').toString('base64');
if (accounts.some((account) => account.passwordHash === REDACTED)) {
  throw new Error('This key may not read password hashes. Use the Firebase Admin SDK key from the console.');
}

const db = connect(process.env.DATABASE_URL);
await migrate(db);
const result = await importFirebase(db, { accounts, users, messages, rooms });
await db.end();

console.log(`Added ${result.users} accounts, ${result.messages} messages and ${result.reactions} reactions.`);
if (result.skipped.length) console.log(`Skipped ${result.skipped.length}:\n  ${result.skipped.join('\n  ')}`);
const hash = settings.signIn?.hashConfig;
if (hash) {
  console.log(`
So people can keep their passwords, give the server these settings. Keep the signer key secret.
FIREBASE_SIGNER_KEY=${hash.signerKey}
FIREBASE_SALT_SEPARATOR=${hash.saltSeparator}
FIREBASE_ROUNDS=${hash.rounds}
FIREBASE_MEM_COST=${hash.memoryCost}`);
}
