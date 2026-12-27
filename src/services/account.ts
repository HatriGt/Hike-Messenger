import type { Contact } from '../types';
import { api, ApiError, isOffline } from './api';
import { clearDrafts } from './drafts';
import { createStore } from './store';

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
};

export const session = createStore<{ user: User | null; loading: boolean; unreachable: boolean }>({
  user: null,
  loading: true,
  unreachable: false,
});

const enter = (user: User) => session.set({ user, loading: false, unreachable: false });
/** Drops what this device remembers about the person. */
const leave = () => {
  clearDrafts();
  session.set({ user: null, loading: false, unreachable: false });
};

/** Asks the server who is signed in. Keeps the current answer if it can't be reached. */
export async function checkSession() {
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

export const signInWithGoogle = () => window.location.assign('/api/auth/google');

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
