import { createSign } from 'node:crypto';

/** From the service account file that Firebase makes. */
export interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

export interface PhoneNote {
  chat: string;
  title: string;
  body: string;
  /** The sound picked on that phone. Apps from before there was a choice don't have one. */
  sound: string | null;
  /** A call that is ringing now. It rings longer and louder, and isn't worth delivering late. */
  ring?: boolean;
}
/** Answers false when the phone no longer has the app. */
export type SendToPhone = (token: string, note: PhoneNote) => Promise<boolean>;

/** Seconds. A phone that comes back later than this hears about a missed call instead. */
const RING_FOR = 40;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

/** Android only lets Google's own service wake an app that is closed. */
export function createFcm(account: ServiceAccount, keepFor: number, tokenUrl = TOKEN_URL, sendUrl = 'https://fcm.googleapis.com'): SendToPhone {
  let access: { token: string; until: number } | null = null;

  async function getAccess() {
    if (access && access.until > Date.now()) return access.token;
    const now = Math.floor(Date.now() / 1000);
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const claims = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: TOKEN_URL,
      iat: now,
      exp: now + 3600,
    })}`;
    const assertion = `${claims}.${createSign('RSA-SHA256').update(claims).sign(account.private_key, 'base64url')}`;
    const response = await fetch(tokenUrl, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Google refused the service account with status ${response.status}`);
    const answer = (await response.json()) as { access_token: string; expires_in: number };
    access = { token: answer.access_token, until: Date.now() + (answer.expires_in - 60) * 1000 };
    return access.token;
  }

  return async (token, { chat, title, body, sound, ring }) => {
    const response = await fetch(`${sendUrl}/v1/projects/${account.project_id}/messages:send`, {
      method: 'POST',
      headers: { authorization: `Bearer ${await getAccess()}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        message: {
          token,
          notification: { title, body },
          data: { chat },
          // On Android the sound belongs to the channel, which the app makes under the same name.
          // One notification for each chat. A newer message takes its place.
          android: { priority: 'HIGH', ttl: `${ring ? RING_FOR : keepFor}s`, notification: { channel_id: ring ? 'calls' : sound ? `messages-${sound}` : 'messages', tag: chat } },
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return true;
    if (response.status === 404) return false;
    throw new Error(`status ${response.status}`);
  };
}
