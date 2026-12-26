import { useCallback, useLayoutEffect, useState } from 'react';
import { movePage } from '../motion';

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
    movePage('spread', () => setDark(!dark));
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
