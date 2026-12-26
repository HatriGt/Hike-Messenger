import { useEffect, useState } from 'react';
import { connect, live, onIncoming } from '../services/live';
import type { Message } from '../types';

/** Connects this account and calls `handleIncoming` for each new message to it. */
export function useLive(uid: string, handleIncoming: (message: Message) => void) {
  useEffect(() => onIncoming(handleIncoming), [handleIncoming]);
  useEffect(() => connect(uid), [uid]);
  return live.use((state) => state);
}

/** False once the connection has been gone for a few seconds. Short gaps don't matter. */
export function useOnline() {
  const connected = live.use((state) => state.connected);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (connected) {
      setOnline(true);
      return;
    }
    const timer = setTimeout(() => setOnline(false), navigator.onLine ? 4000 : 0);
    return () => clearTimeout(timer);
  }, [connected]);
  return online;
}

/** True for a few seconds after each typing signal, even if the "stopped" signal is lost. */
export function useIsTyping(at: number | undefined) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const left = (at ?? 0) + 6000 - Date.now();
    setActive(left > 0);
    if (left <= 0) return;
    const timer = setTimeout(() => setActive(false), left);
    return () => clearTimeout(timer);
  }, [at]);
  return active;
}
