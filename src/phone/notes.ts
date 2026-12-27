import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { api } from '../services/api';
import { TONES, tone, type Tone } from '../services/sounds';
import { createStore } from '../services/store';

/** The chat of a tapped notification, until it has been opened. */
export const tapped = createStore<{ chat: string | null }>({ chat: null });

/**
 * On Android the sound belongs to the kind of notification, and can't be changed later. So each sound has its own kind.
 * The server builds the same names.
 */
const channelOf = (name: Tone) => `messages-${name}`;
/** Android puts notifications with the same number in each other's place. */
const numberOf = (chat: string) => [...chat].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7) & 0x7fffffff;

const plain = (state: string): NotificationPermission => (state === 'granted' ? 'granted' : state === 'denied' ? 'denied' : 'default');
export const askedBefore = async () => plain((await LocalNotifications.checkPermissions()).display);
export const askNow = async () => plain((await LocalNotifications.requestPermissions()).display);

/** Shown at once. An "exact" one would first send people to the settings, to allow alarms. */
export const showNote = (chat: string, title: string, body: string) =>
  LocalNotifications.schedule({ notifications: [{ id: numberOf(chat), title, body, channelId: channelOf(tone.get().name), extra: { chat }, isExactNotification: false }] });

/** Everything has been seen once the app is open. */
export async function clearNotes() {
  await LocalNotifications.removeAllDeliveredNotifications();
}

const android = Capacitor.getPlatform() === 'android';
const makeChannel = async (name: Tone) => {
  if (android) await LocalNotifications.createChannel({ id: channelOf(name), name: `Messages (${TONES[name]})`, importance: 4, visibility: 0, vibration: true, sound: `${name}.mp3` });
};

let phoneToken = '';
/** Makes messages ring with the chosen sound, also while Hike is closed. */
async function setRing() {
  const { name } = tone.get();
  await makeChannel(name);
  if (phoneToken) await api('PUT', '/push/phone', { token: phoneToken, sound: name });
  if (!android) return;
  // The others go only now. Until the server knows, it rings with the one before. Android's settings then list just this one.
  const { channels } = await LocalNotifications.listChannels();
  for (const { id } of channels) if (/^messages(-|$)/.test(id) && id !== channelOf(name)) await LocalNotifications.deleteChannel({ id });
}

/** One change after the other, so the last one stays. */
let changing: Promise<unknown> = Promise.resolve();
const changeRing = () => (changing = changing.catch(() => undefined).then(setRing));
let waiting = 0;
function followTone() {
  // People tap through all of them to listen.
  clearTimeout(waiting);
  waiting = window.setTimeout(() => changeRing().catch((error) => console.warn('The sound for a closed Hike stays the same for now:', error)), 400);
}

/** Without its settings file from Firebase, asking Android for a push address would crash the app. */
const canPush = PHONE_PUSH && android;

/** Answers whether messages now reach this phone while the app is closed. */
export async function startPush() {
  if (!canPush || !(await api<{ phones: boolean }>('GET', '/push')).phones) return false;
  phoneToken = await new Promise<string>((done, failed) => {
    PushNotifications.addListener('registration', ({ value }) => done(value));
    PushNotifications.addListener('registrationError', ({ error }) => failed(new Error(error)));
    PushNotifications.register().catch(failed);
  });
  await changeRing();
  return true;
}

export async function listenForNotes() {
  LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => tapped.set({ chat: notification.extra?.chat ?? null }));
  if (canPush) PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => tapped.set({ chat: notification.data?.chat ?? null }));
  tone.subscribe(followTone);
  await makeChannel(tone.get().name);
  // The server rings here for a call. It has its own, longer sound, which people can change in Android's settings.
  if (android) await LocalNotifications.createChannel({ id: 'calls', name: 'Calls', importance: 5, visibility: 1, vibration: true, sound: 'ring.mp3' });
}
