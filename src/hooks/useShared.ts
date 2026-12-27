import { useCallback, useEffect, useRef, useState } from 'react';
import { listShared, type SharedKind } from '../services/shared';
import type { Message } from '../types';

/** What was shared in a chat, page by page. Starts again whenever something new is said. */
export function useShared(contactId: string, kind: SharedKind, newest: number) {
  const [state, setState] = useState<{ items: Message[] | null; hasOlder: boolean; failed: boolean }>({ items: null, hasOlder: false, failed: false });
  const { items } = state;
  /** Answers to older questions are ignored. */
  const asked = useRef(0);
  const busy = useRef(false);

  const load = useCallback(
    async (after: Message[]) => {
      const ask = ++asked.current;
      busy.current = true;
      setState((now) => ({ ...now, failed: false }));
      try {
        const page = await listShared(contactId, kind, after[after.length - 1]?.seq);
        if (ask === asked.current) setState({ items: [...after, ...page.messages], hasOlder: page.hasOlder, failed: false });
      } catch {
        if (ask === asked.current) setState((now) => ({ ...now, failed: true }));
      } finally {
        if (ask === asked.current) busy.current = false;
      }
    },
    [contactId, kind]
  );
  useEffect(() => {
    load([]);
    return () => {
      // The newest question is the one to give up on.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      asked.current++;
    };
  }, [load, newest]);

  const more = useCallback(() => {
    if (!busy.current) load(items ?? []);
  }, [items, load]);
  return { ...state, more };
}
