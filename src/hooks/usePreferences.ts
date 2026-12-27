import { useCallback, useLayoutEffect, useState } from 'react';
import { movePage } from '../motion';
import { read, write } from '../storage';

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
  }, [muted]);
  return [muted, toggle] as const;
}
