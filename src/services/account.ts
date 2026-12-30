import { isApp, SERVER } from '../phone/is';
import { loadKeys, setKeys } from '../phone/keys';
import { forgetAll, readUser, saveUser } from '../phone/saved';
import type { Contact } from '../types';
import { api, ApiError, isOffline } from './api';
import { clearDrafts } from './drafts';
import { createStore } from './store';
import { read, write } from '../storage';

/** The signed-in person. Only they see their own email and phone number. */
export type User = Omit<Contact, 'lastSeen'> & {
  email: string;
  phone: string;
  /** The username was made up for them, so they should be asked for one. */
  pickUsername: boolean;
  hideSeen: boolean;
  hideRead: boolean;
  /** False for someone who only signs in with Google. */
  hasPassword: boolean;
  /** When they made their account. Older saved copies don't have it. */
  joined?: string;
};

export const session = createStore<{ user: User | null; loading: boolean; unreachable: boolean; googleFailed: boolean }>({
  user: null,
  loading: true,
  unreachable: false,
  googleFailed: false,
});

const enter = (user: User) => {
  session.set({ user, loading: false, unreachable: false, googleFailed: false });
  if (isApp) saveUser(user).catch((error) => console.warn('Not saved on this phone:', error));
};
/** Drops what this device remembers about the person. */
const leave = () => {
  clearDrafts();
  session.set({ user: null, loading: false, unreachable: false });
  if (isApp) {
    setKeys('');
    forgetAll().catch((error) => console.warn('Something was left on this phone:', error));
  }
};

/** Asks the server who is signed in. Keeps the current answer if it can't be reached. */
export async function checkSession() {
  if (isApp && session.get().loading && !session.get().unreachable) {
    if (!(await loadKeys())) return session.set({ loading: false });
    // Straight to the chats. Whether the sign-in still counts is found out meanwhile.
    const user = await readUser().catch(() => null);
    if (user) session.set({ user, loading: false });
  }
  try {
    enter(await api<User>('GET', '/me'));
  } catch (error) {
    if (!isOffline(error)) leave();
    else if (session.get().loading) {
      session.set({ unreachable: true });
      setTimeout(checkSession, 3000);
    }
  }
}

export const signUp = async (details: { name: string; username: string; email: string; password: string }) =>
  enter(await api<User>('POST', '/auth/signup', details));

export const signIn = async (email: string, password: string) =>
  enter(await api<User>('POST', '/auth/signin', { email, password }));

export async function signOut() {
  await api('POST', '/auth/signout');
  leave();
}

const GOOGLE_SECRET = 'hike-google-secret';

/** Google refuses to sign people in inside an app, so there it happens in a browser window that comes back with a code. */
export async function signInWithGoogle() {
  if (!isApp) return window.location.assign('/api/auth/google');
  session.set({ googleFailed: false });
  const secret = crypto.randomUUID() + crypto.randomUUID();
  // Android may close the app while the window is open.
  write(GOOGLE_SECRET, secret);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
  const { Browser } = await import('@capacitor/browser');
  await Browser.open({ url: `${SERVER}/api/auth/google?app=${[...hash].map((byte) => byte.toString(16).padStart(2, '0')).join('')}` });
}

export async function finishGoogle(code: string | null) {
  try {
    if (!code) throw new ApiError('google');
    enter(await api<User>('POST', '/auth/app', { code, secret: read(GOOGLE_SECRET) ?? '' }));
  } catch {
    session.set({ googleFailed: true });
  }
  write(GOOGLE_SECRET, '');
}

export const sendResetLink = (email: string) => api('POST', '/auth/forgot', { email });

export const choosePassword = async (token: string, password: string) =>
  enter(await api<User>('POST', '/auth/reset', { token, password }));

export const changePassword = async (current: string, password: string) => enter(await api<User>('PUT', '/me/password', { current, password }));

export async function deleteAccount(password: string) {
  await api('POST', '/me/delete', { password });
  leave();
}

export async function saveProfile(changes: { name?: string; username?: string; phone?: string; about?: string; hideSeen?: boolean; hideRead?: boolean }) {
  const user = await api<User>('PATCH', '/me', changes);
  enter(user);
  return user;
}

/** Takes a JPEG as base64. */
export const setPicture = async (data: string) => enter(await api<User>('PUT', '/me/photo', { data }, 60_000));
export const removePicture = async () => enter(await api<User>('DELETE', '/me/photo'));

/** Whether nobody has this username yet. Fails with `bad-username` if it can't be one. */
export const isUsernameFree = async (username: string) =>
  (await api<{ free: boolean }>('GET', `/usernames/${encodeURIComponent(username)}`)).free;

/** Finds one person by their exact username, mobile number or email. */
export const findPerson = async (query: string): Promise<Contact> => ({
  ...(await api<Contact>('GET', `/people?q=${encodeURIComponent(query)}`)),
  lastSeen: null,
});

/** Sign-in extras that only work once the server has been set up for them. */
export const getSignInOptions = () => api<{ google: boolean; reset: boolean }>('GET', '/options');

const MESSAGES: Record<string, string> = {
  'wrong-password': 'That email and password don’t match. Check them and try again.',
  'email-taken': 'That email already has an account. Sign in instead.',
  invalid: 'Check your details and try again.',
  'too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  offline: 'Can’t reach Hike. Check your connection and try again.',
  'reset-expired': 'That link has expired or was already used. Ask for a new one.',
  'bad-username': 'Usernames need 3 to 20 letters, numbers, dots or underscores, and start with a letter.',
  'username-taken': 'Someone already uses that username. Try another.',
  'bad-phone': 'That doesn’t look like a mobile number. Include the country code, like +91 98765 43210.',
  'phone-taken': 'Another account already uses that number.',
  google: 'Google sign-in didn’t work. Try again, or use your email.',
};

export const authErrorMessage = (error: unknown) =>
  (error instanceof ApiError && MESSAGES[error.code]) || 'Something went wrong. Please try again.';
