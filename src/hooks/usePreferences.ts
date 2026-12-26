import { useCallback, useLayoutEffect, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { motionOk } from '../utils';

export const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked. The setting then lasts until reload.
  }
};

export const startsDark = () => {
  const saved = read('hike-dark');
  return saved ? saved === '1' : matchMedia('(prefers-color-scheme: dark)').matches;
};

export function useDarkMode() {
  const [dark, setDark] = useState(startsDark);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  const toggle = useCallback(() => {
    write('hike-dark', dark ? '0' : '1');
    const flip = () => flushSync(() => setDark(!dark));
    // Fades the whole page at once, where the browser supports it.
    const page = document as Document & { startViewTransition?: (change: () => void) => unknown };
    if (page.startViewTransition && motionOk()) page.startViewTransition(flip);
    else flip();
  }, [dark]);
  return [dark, toggle] as const;
}

export function useMuted() {
  const [muted, setMuted] = useState(() => read('hike-muted') === '1');
  const toggle = useCallback(() => {
    write('hike-muted', muted ? '0' : '1');
    setMuted(!muted);
    if (muted && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined);
    }
  }, [muted]);
  return [muted, toggle] as const;
}

/** Ticks so that relative times and presence stay fresh. */
export function useNow(interval = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}
