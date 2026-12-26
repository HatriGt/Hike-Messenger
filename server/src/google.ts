import { createHash } from 'node:crypto';

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string;
}

export interface GoogleLogin {
  startUrl(state: string, verifier: string): string;
  /** Returns null unless Google confirms the email address. */
  finish(code: string, verifier: string): Promise<GoogleProfile | null>;
}

export function createGoogle(
  client: { id: string; secret: string },
  redirectUri: string,
  tokenUrl = 'https://oauth2.googleapis.com/token'
): GoogleLogin {
  return {
    startUrl: (state, verifier) =>
      `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
        client_id: client.id,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        prompt: 'select_account',
        state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      })}`,

    async finish(code, verifier) {
      const response = await fetch(tokenUrl, {
        method: 'POST',
        body: new URLSearchParams({
          client_id: client.id,
          client_secret: client.secret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code,
          code_verifier: verifier,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`Google sign-in failed with status ${response.status}`);
      const { id_token } = (await response.json()) as { id_token: string };
      // The token comes straight from Google over TLS, so its signature needs no separate check.
      const claims = JSON.parse(Buffer.from(id_token.split('.')[1], 'base64url').toString());
      if (claims.aud !== client.id || claims.exp * 1000 < Date.now()) throw new Error('Google sent a bad token');
      if (!claims.email || claims.email_verified !== true) return null;
      return {
        sub: claims.sub,
        email: String(claims.email).toLowerCase(),
        name: claims.name ?? '',
        picture: claims.picture ?? '',
      };
    },
  };
}
