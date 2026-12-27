import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { finishGoogle } from '../services/account';
import { clearNotes, listenForNotes } from './notes';

/** The colour behind the pages: see BackdropPlugin.java. */
const Backdrop = registerPlugin<{ set(options: { color: string }): Promise<void> }>('Backdrop');
const isAndroid = Capacitor.getPlatform() === 'android';
/** Older Android web views can't draw behind the clock, and show a plain strip in the app's colour there. */
const oldView = isAndroid && Number(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0) < 140;

/** Screens that are blue or black at the top, whatever the theme. */
let darkTops = 0;
function paintBars() {
  const dark = document.documentElement.classList.contains('dark');
  const style = (on: boolean) => (on ? SystemBarsStyle.Dark : SystemBarsStyle.Light);
  SystemBars.setStyle({ bar: SystemBarType.StatusBar, style: style(dark || (darkTops > 0 && !oldView)) }).catch(() => undefined);
  SystemBars.setStyle({ bar: SystemBarType.NavigationBar, style: style(dark) }).catch(() => undefined);
  if (isAndroid) Backdrop.set({ color: dark ? '#171b22' : '#ffffff' }).catch(() => undefined);
}
export function addDarkTop() {
  darkTops++;
  paintBars();
  return () => {
    darkTops--;
    paintBars();
  };
}

/** Google's window comes back with an address like com.hatrigt.hike://signed-in?code=… */
function openAddress(address: string) {
  if (!address.startsWith('com.hatrigt.hike://signed-in')) return;
  Browser.close().catch(() => undefined);
  finishGoogle(new URLSearchParams(address.split('?')[1]).get('code'));
}

export function startPhone() {
  document.documentElement.classList.add('in-app');
  paintBars();
  new MutationObserver(paintBars).observe(document.documentElement, { attributeFilter: ['class'] });

  // Every open layer has an entry in the history, see useBack. Below the last one, the app goes to the background
  // like other messengers do, so it is there at once the next time.
  App.addListener('backButton', () => {
    if (window.history.state?.layer) window.history.back();
    else App.minimizeApp();
  });
  App.addListener('appUrlOpen', ({ url }) => openAddress(url));
  App.addListener('appStateChange', ({ isActive }) => isActive && clearNotes().catch(() => undefined));
  listenForNotes().catch((error) => console.warn('No notifications:', error));
}

export const hideSplash = () => SplashScreen.hide({ fadeOutDuration: 180 });
