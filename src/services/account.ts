import type { Contact } from '../types';
import { api, ApiError, isOffline } from './api';
import { createStore } from './store';

export type User = Omit<Contact, 'lastSeen'>;

export const session = createStore<{ user: User | null; loading: boolean; unreachable: boolean }>({
  user: null,
  loading: true,
  unreachable: false,
});

const enter = (user: User) => session.set({ user, loading: false, unreachable: false });
const leave = () => session.set({ user: null, loading: false, unreachable: false });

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

export const signUp = async (name: string, email: string, password: string) =>
  enter(await api<User>('POST', '/auth/signup', { name, email, password }));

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

export const rename = async (name: string) => enter(await api<User>('PATCH', '/me', { name }));

/** Sign-in extras that only work once the server has been set up for them. */
export const getSignInOptions = () => api<{ google: boolean; reset: boolean }>('GET', '/options');

const MESSAGES: Record<string, string> = {
  'wrong-password': 'That email and password don’t match. Check them and try again.',
  'email-taken': 'That email already has an account. Sign in instead.',
  invalid: 'Check your details and try again.',
  'too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  offline: 'Can’t reach Hike. Check your connection and try again.',
  'reset-expired': 'That link has expired or was already used. Ask for a new one.',
  google: 'Google sign-in didn’t work. Try again, or use your email.',
};

export const authErrorMessage = (error: unknown) =>
  (error instanceof ApiError && MESSAGES[error.code]) || 'Something went wrong. Please try again.';
