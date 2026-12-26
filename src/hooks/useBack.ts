import { useEffect, useRef } from 'react';

/**
 * Makes the phone's back button or back swipe close the top layer (an open chat, a dialog, a panel) instead of
 * leaving the site. Each open layer has one entry in the browser's history.
 */
interface Layer {
  close: () => void;
}
const layers: Layer[] = [];
/** True between asking the browser to go back and it having done so. */
let moving = false;
let planned = false;

const depth = () => Number(window.history.state?.layer ?? 0);

function goBack(steps: number) {
  moving = true;
  window.history.go(-steps);
}

/** Gives the history as many entries as there are open layers. */
function sync() {
  planned = false;
  if (moving) return;
  const extra = depth() - layers.length;
  if (extra > 0) goBack(extra);
  else for (let i = depth() + 1; i <= layers.length; i++) window.history.pushState({ layer: i }, '');
}

/** Waits a moment, so that one layer replacing another doesn't touch the history at all. */
function planSync() {
  if (planned) return;
  planned = true;
  setTimeout(sync);
}

window.addEventListener('popstate', () => {
  if (moving) moving = false;
  else while (layers.length > depth()) layers.pop()?.close();
  planSync();
});
// A reload keeps the old entries, but nothing is open any more.
planSync();

export function useBack(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const layer = { close: () => close.current() };
    layers.push(layer);
    planSync();
    return () => {
      const at = layers.indexOf(layer);
      if (at >= 0) layers.splice(at, 1);
      planSync();
    };
  }, [open]);
}
