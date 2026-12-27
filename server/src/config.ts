import { fileURLToPath } from 'node:url';
import type { ServiceAccount } from './fcm.ts';
import type { FirebaseHashParams } from './passwords.ts';

export interface Config {
  databaseUrl: string;
  host: string;
  port: number;
  /** The address people open, e.g. https://hike.example.com. Empty means "any", for development. */
  publicUrl: string;
  /** Proxies in front of the server. Needed to see each visitor's real address. */
  trustProxy: number;
  /** Folder with the built web app, or empty when Vite serves it. */
  webRoot: string;
  /** Folder for the photos, videos and documents people send. */
  filesDir: string;
  smtpUrl: string;
  mailFrom: string;
  google: { id: string; secret: string } | null;
  firebaseHash: FirebaseHashParams | null;
  /** For GIF search. Empty hides it. */
  giphyKey: string;
  /** For notifications on Android phones while the app is closed. */
  fcm: ServiceAccount | null;
  /** Tells phones in a call their own address, so they can reach each other. */
  stun: string[];
  /** Passes a call on when two phones can't reach each other, as on most mobile networks. Calls only work on the same network without it. */
  turn: { urls: string[]; secret: string } | null;
}

const list = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean);

export function readConfig(env = process.env): Config {
  const config: Config = {
    databaseUrl: env.DATABASE_URL ?? '',
    host: env.HOST ?? '127.0.0.1',
    port: Number(env.PORT ?? 4180),
    publicUrl: (env.PUBLIC_URL ?? '').replace(/\/$/, ''),
    trustProxy: Number(env.TRUST_PROXY ?? 0),
    webRoot: env.WEB_ROOT ?? '',
    filesDir: env.FILES_DIR || fileURLToPath(new URL('../.data-files', import.meta.url)),
    smtpUrl: env.SMTP_URL ?? '',
    mailFrom: env.MAIL_FROM ?? '',
    google:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { id: env.GOOGLE_CLIENT_ID, secret: env.GOOGLE_CLIENT_SECRET }
        : null,
    firebaseHash: env.FIREBASE_SIGNER_KEY
      ? {
          signerKey: env.FIREBASE_SIGNER_KEY,
          saltSeparator: env.FIREBASE_SALT_SEPARATOR ?? '',
          rounds: Number(env.FIREBASE_ROUNDS ?? 8),
          memCost: Number(env.FIREBASE_MEM_COST ?? 14),
        }
      : null,
    giphyKey: env.GIPHY_KEY ?? '',
    fcm: env.FCM_SERVICE_ACCOUNT ? (JSON.parse(env.FCM_SERVICE_ACCOUNT) as ServiceAccount) : null,
    stun: list(env.STUN_URLS ?? 'stun:stun.l.google.com:19302'),
    turn: env.TURN_URLS && env.TURN_SECRET ? { urls: list(env.TURN_URLS), secret: env.TURN_SECRET } : null,
  };
  if (!config.databaseUrl) throw new Error('Set DATABASE_URL');
  if (env.NODE_ENV === 'production') {
    if (!config.publicUrl.startsWith('https://')) throw new Error('Set PUBLIC_URL to the https:// address');
  }
  if (config.smtpUrl && !config.mailFrom) throw new Error('Set MAIL_FROM when using SMTP_URL');
  return config;
}
