import { whatHappened } from './services/chat';
import { labelOf } from './stickers';
import type { Contact, Reply } from './types';
import { isApp } from './phone/is';


const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\u200d|\ufe0f|\s)+$/u;

/** \p{Emoji} also matches plain digits, so "123" must not count as emoji. */
export const isOnlyEmojis = (text: string) =>
  text.trim().length > 0 && text.length <= 24 && EMOJI_ONLY.test(text);

export const previewText = ({ kind, text, uid, file }: Omit<Reply, 'id'>, myUid: string) => {
  if (kind === 'nudge') return uid === myUid ? 'You sent a nudge' : 'Nudged you';
  if (kind === 'system') return whatHappened(text, uid);
  if (kind === 'deleted') return uid === myUid ? 'You deleted this message' : 'Message deleted';
  if (kind === 'voice') return 'Voice message';
  if (kind === 'gif') return 'GIF';
  if (kind === 'location') return 'Location';
  if (kind === 'photo' || kind === 'video') return text || (kind === 'photo' ? 'Photo' : 'Video');
  if (kind === 'file') return text || file?.name || 'File';
  return kind === 'sticker' ? `${labelOf(text)} (sticker)` : text;
};

export const LINK = /(https?:\/\/[^\s<>"]+[^\s<>".,!?;:)\]}'])/g;
export const linksIn = (text: string) => text.match(LINK) ?? [];

const COLORS = ['#0277bd', '#0b7a5c', '#c2410c', '#7c3aed', '#be185d', '#4d6675'];
/** Everyone without a picture keeps the same colour. */
export const colorFor = (name: string) => COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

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

/** For groups of older things: This month, November, December 2025. */
export const formatMonth = (date: Date, now = new Date()) => {
  const sameYear = date.getFullYear() === now.getFullYear();
  if (sameYear && date.getMonth() === now.getMonth()) return 'This month';
  return date.toLocaleDateString([], { month: 'long', ...(!sameYear && { year: 'numeric' }) });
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

/** The apps are always used with a finger, even on a phone that says it also has a mouse. */
export const isTouch = () => isApp || matchMedia('(pointer: coarse)').matches;
