/** Loaded when needed, so the website doesn't carry it. A plugin can't be what a promise gives: it would be asked for `then`, and never answer. */
const safe = () => import('@aparajita/capacitor-secure-storage');
/** Kept in the phone's Keychain or Keystore. */
const NAME = 'session';

/** The token does everything this person can do. The media key only opens pictures, so it may be part of an address. */
export const keys = { token: '', media: '' };

let saving: Promise<unknown> = Promise.resolve();

export async function loadKeys() {
  try {
    const saved = await (await safe()).SecureStorage.get(NAME);
    if (typeof saved === 'string') [keys.token, keys.media] = saved.split(' ');
  } catch (error) {
    // The phone's safe can be emptied, for example by a restore. Signing in again fills it.
    console.warn('No saved sign-in:', error);
  }
  return !!keys.token;
}

export function setKeys(session: string) {
  [keys.token = '', keys.media = ''] = session.split(' ');
  // One after the other, so that signing out and in again can't end up the wrong way round.
  saving = saving
    .then(safe)
    .then(async ({ SecureStorage }) => { await (session ? SecureStorage.set(NAME, session) : SecureStorage.remove(NAME)); })
    .catch((error) => console.warn('The sign-in could not be saved:', error));
}
