import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { api } from '../services/api';
import { createStore } from '../services/store';

/** The chat of a tapped notification, until it has been opened. */
export const tapped = createStore<{ chat: string | null }>({ chat: null });

const CHANNEL = 'messages';
/** Android puts notifications with the same number in each other's place. */
const numberOf = (chat: string) => [...chat].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7) & 0x7fffffff;

const plain = (state: string): NotificationPermission => (state === 'granted' ? 'granted' : state === 'denied' ? 'denied' : 'default');
export const askedBefore = async () => plain((await LocalNotifications.checkPermissions()).display);
export const askNow = async () => plain((await LocalNotifications.requestPermissions()).display);

/** Shown at once. An "exact" one would first send people to the settings, to allow alarms. */
export const showNote = (chat: string, title: string, body: string) =>
  LocalNotifications.schedule({ notifications: [{ id: numberOf(chat), title, body, channelId: CHANNEL, extra: { chat }, isExactNotification: false }] });

/** Everything has been seen once the app is open. */
export async function clearNotes() {
  await LocalNotifications.removeAllDeliveredNotifications();
}

/** Without its settings file from Firebase, asking Android for a push address would crash the app. */
const canPush = PHONE_PUSH && Capacitor.getPlatform() === 'android';

/** Answers whether messages now reach this phone while the app is closed. */
export async function startPush() {
  if (!canPush || !(await api<{ phones: boolean }>('GET', '/push')).phones) return false;
  const token = await new Promise<string>((done, failed) => {
    PushNotifications.addListener('registration', ({ value }) => done(value));
    PushNotifications.addListener('registrationError', ({ error }) => failed(new Error(error)));
    PushNotifications.register().catch(failed);
  });
  await api('PUT', '/push/phone', { token });
  return true;
}

export async function listenForNotes() {
  LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => tapped.set({ chat: notification.extra?.chat ?? null }));
  if (canPush) PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => tapped.set({ chat: notification.data?.chat ?? null }));
  if (Capacitor.getPlatform() === 'android') await LocalNotifications.createChannel({ id: CHANNEL, name: 'Messages', importance: 4, visibility: 0, vibration: true });
}
