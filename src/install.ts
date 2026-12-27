import { isApp } from './phone/is';
import { createStore } from './services/store';

interface InstallEvent extends Event {
  prompt: () => Promise<unknown>;
}

/** Set while the browser is willing to put Hike among the device's apps. */
export const install = createStore<{ offer: InstallEvent | null }>({ offer: null });

export function listenForInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    install.set({ offer: e as InstallEvent });
  });
  window.addEventListener('appinstalled', () => install.set({ offer: null }));
}

export async function installApp() {
  const { offer } = install.get();
  // Each offer only works once.
  install.set({ offer: null });
  await offer?.prompt();
}

/** iPhones and iPads only allow notifications from the home screen, and don't offer to put Hike there themselves. */
export const needsHomeScreen = () =>
  !isApp && /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && !(navigator as Navigator & { standalone?: boolean }).standalone;
