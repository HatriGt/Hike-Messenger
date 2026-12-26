import { useEffect, useMemo, useState } from 'react';
import table from '../assets/meaning.bin?url';
import type { Finder } from '../meaning';
import { stickersFor, type StickerId } from '../stickers';

let finder: Finder | null = null;
let loading: Promise<void> | null = null;

/** Gets the words and their meanings once, when the first chat opens. Tried again with the next chat if it fails. */
const load = () =>
  (loading ??= Promise.all([import('../meaning'), fetch(table).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))])
    .then(([{ readMeanings }, words]) => {
      finder = readMeanings(words);
    })
    .catch(() => {
      loading = null;
    }));

/** Long enough that stickers don't come and go with every letter. */
const PAUSE = 220;

/**
 * Stickers for what is being typed: the ones that say exactly that, and after a short pause also the ones
 * that mean the same or whose words were misspelled.
 */
export function useStickersFor(text: string): StickerId[] {
  const exact = useMemo(() => stickersFor(text), [text]);
  const [found, setFound] = useState<StickerId[]>([]);
  const [ready, setReady] = useState(!!finder);

  useEffect(() => {
    let here = true;
    void load().then(() => here && setReady(!!finder));
    return () => {
      here = false;
    };
  }, []);

  useEffect(() => {
    if (!text.trim()) return setFound([]);
    const timer = setTimeout(() => {
      const next = finder ? finder(text) : exact;
      setFound((now) => (now.join() === next.join() ? now : next));
    }, PAUSE);
    return () => clearTimeout(timer);
  }, [text, exact, ready]);

  if (!text.trim()) return exact;
  // What was found a moment ago stays until the pause, so the row doesn't blink.
  return found.length ? found : exact;
}
