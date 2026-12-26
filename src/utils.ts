import { stickerIn } from './stickers';
import type { Contact, Message } from './types';

export const NUDGE = ':nudge:';

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\u200d|\ufe0f|\s)+$/u;

/** \p{Emoji} also matches plain digits, so "123" must not count as emoji. */
export const isOnlyEmojis = (text: string) =>
  text.trim().length > 0 && text.length <= 24 && EMOJI_ONLY.test(text);

export const previewText = (message: Message, myUid: string) => {
  const mine = message.uid === myUid;
  if (message.text === NUDGE) return mine ? 'You sent a nudge' : 'Nudged you';
  const sticker = stickerIn(message.text);
  return sticker ? `${sticker.label} (sticker)` : message.text;
};

/** What chat search looks through. Nudges have no words to find. */
export const searchableText = (text: string) =>
  text === NUDGE ? '' : (stickerIn(text)?.label ?? text).toLowerCase();

export const motionOk = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

export const formatTime = (date: Date) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const daysAgo = (date: Date, now: Date) =>
  Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);

const formatDate = (date: Date, now: Date) =>
  date.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });

export const isSameDay = (a: Date, b: Date) => startOfDay(a) === startOfDay(b);

export const formatDay = (date: Date, now = new Date()) => {
  const days = daysAgo(date, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return formatDate(date, now);
};

/** Short, for lists: Now, 5 min, 2 hr, Wed, 12 Jan. */
export const formatListTime = (date: Date, now = new Date()) => {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Now';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} hr`;
  if (daysAgo(date, now) < 7) return date.toLocaleDateString([], { weekday: 'short' });
  return formatDate(date, now);
};

/** Heartbeats are sent every minute, so allow a little over two. */
export const isActive = (contact: Contact, now: Date) =>
  !!contact.lastSeen && now.getTime() - contact.lastSeen.getTime() < 150_000;

export const formatPresence = (contact: Contact, now: Date) => {
  if (isActive(contact, now)) return 'Active now';
  if (!contact.lastSeen) return '';
  const minutes = Math.floor((now.getTime() - contact.lastSeen.getTime()) / 60_000);
  if (minutes < 60) return `Last seen ${minutes} min ago`;
  if (daysAgo(contact.lastSeen, now) <= 0) return `Last seen at ${formatTime(contact.lastSeen)}`;
  return `Last seen ${formatDay(contact.lastSeen, now).replace('Yesterday', 'yesterday')}`;
};

export const roomIdFor = (a: string, b: string) => [a, b].sort().join('_');
