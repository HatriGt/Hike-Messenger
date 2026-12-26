import { createCipheriv, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

/** From Firebase console > Authentication > Users > Password hash parameters. */
export interface FirebaseHashParams {
  signerKey: string;
  saltSeparator: string;
  rounds: number;
  memCost: number;
}

const derive = (password: string, salt: Buffer, length: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, length, options, (error, key) => (error ? reject(error) : resolve(key)))
  );

const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password.normalize('NFKC'), salt, 32, COST);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

/** Firebase encrypts its signer key with the scrypt result and stores that as the hash. */
export async function firebaseHash(password: string, salt: string, params: FirebaseHashParams) {
  const key = await derive(
    password,
    Buffer.concat([Buffer.from(salt, 'base64'), Buffer.from(params.saltSeparator, 'base64')]),
    64,
    { N: 2 ** params.memCost, r: params.rounds, p: 1, maxmem: 256 * 1024 * 1024 }
  );
  const cipher = createCipheriv('aes-256-ctr', key.subarray(0, 32), Buffer.alloc(16));
  return Buffer.concat([cipher.update(Buffer.from(params.signerKey, 'base64')), cipher.final()]);
}

export const importedHash = (salt: string, hash: string) => `firebase$${salt}$${hash}`;

const decoy = hashPassword(randomBytes(16).toString('hex'));

/** Takes the same time when there is no account, so timing doesn't reveal who has one. */
export async function checkPassword(
  password: string,
  stored: string | null | undefined,
  firebase: FirebaseHashParams | null
): Promise<{ ok: boolean; outdated: boolean }> {
  const [kind, salt, hash] = (stored ?? (await decoy)).split('$');
  if (kind === 'firebase') {
    if (!firebase) throw new Error('Imported password found, but FIREBASE_SIGNER_KEY is not set');
    // Firebase exports use the URL-safe alphabet. Node's base64 decoder accepts both.
    const ok = same(await firebaseHash(password, salt, firebase), Buffer.from(hash, 'base64'));
    return { ok, outdated: ok };
  }
  const key = await derive(password.normalize('NFKC'), Buffer.from(salt, 'base64'), 32, COST);
  return { ok: same(key, Buffer.from(hash, 'base64')) && !!stored, outdated: false };
}
