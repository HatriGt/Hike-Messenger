import { useEffect } from 'react';
import { isApp } from '../phone/is';

/** While this screen is blue or black at the top, the phone shows its clock and battery in white. */
export function useDarkTop(on = true) {
  useEffect(() => {
    if (!isApp || !on) return;
    let undo: (() => void) | null = null;
    let over = false;
    import('../phone/start').then(({ addDarkTop }) => {
      if (!over) undo = addDarkTop();
    });
    return () => {
      over = true;
      undo?.();
    };
  }, [on]);
}
