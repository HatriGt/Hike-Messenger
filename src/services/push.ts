import { isApp } from '../phone/is';
import { api } from './api';
import { createStore } from './store';

/** Whether messages reach this device while Hike is closed. */
export const push = createStore<{ on: boolean; permission: NotificationPermission | 'none' }>({
  on: false,
  permission: !isApp && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window ? Notification.permission : 'none',
});

const encode = (key: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(key ?? new ArrayBuffer(0)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const decode = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function subscribe(worker: ServiceWorkerRegistration, key: string) {
  const options = { userVisibleOnly: true, applicationServerKey: decode(key) };
  const old = await worker.pushManager.getSubscription();
  if (old && encode(old.options.applicationServerKey) === key.replace(/=/g, '')) return old;
  await old?.unsubscribe();
  return worker.pushManager.subscribe(options);
}

let wanted = false;
/** The apps ask the phone, not the browser. */
const notes = () => import('../phone/notes');
if (isApp) notes().then(async ({ askedBefore }) => push.set({ permission: await askedBefore() })).then(() => syncPush(wanted)).catch(() => undefined);

/** Signs this device up for messages, or stops them. Without permission nothing happens. */
export async function syncPush(want: boolean) {
  wanted = want;
  if (push.get().permission !== 'granted') return;
  if (isApp) {
    try {
      if (want) push.set({ on: await (await notes()).startPush() });
      else if (push.get().on) {
        await api('DELETE', '/push');
        push.set({ on: false });
      }
    } catch (error) {
      console.warn('No messages while Hike is closed:', error);
    }
    return;
  }
  try {
    // There is no worker while developing.
    const worker = await navigator.serviceWorker.getRegistration();
    if (!worker) return;
    if (!want) {
      await api('DELETE', '/push');
      await (await worker.pushManager.getSubscription())?.unsubscribe();
      return push.set({ on: false });
    }
    const { key } = await api<{ key: string }>('GET', '/push');
    const subscription = await subscribe(await navigator.serviceWorker.ready, key);
    // Switched off again in the meantime.
    if (!wanted) return;
    await api('PUT', '/push', { endpoint: subscription.endpoint, p256dh: encode(subscription.getKey('p256dh')), auth: encode(subscription.getKey('auth')) });
    push.set({ on: true });
  } catch (error) {
    console.warn('No messages while Hike is closed:', error);
  }
}

/** Has to be called from a tap. */
export async function askForPush() {
  const permission = isApp ? await (await notes()).askNow() : await Notification.requestPermission();
  push.set({ permission });
  await syncPush(true);
  return permission === 'granted';
}
