import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { useBack } from '../hooks/useBack';
import { useDarkTop } from '../hooks/useDarkTop';
import { GLIDE, LEAVE, origin } from '../motion';
import { motionOk } from '../utils';

interface FullScreenProps extends React.HTMLAttributes<HTMLDialogElement> {
  label: string;
  /** Fills larger screens too. */
  wide?: boolean;
  /** Called once it is out of sight. */
  onClose: () => void;
}
export interface Screen {
  close: () => void;
}

/** Fills a phone's screen. Larger screens show it at the size of a phone. It opens out of whatever was tapped, and goes back there. */
const FullScreen = forwardRef<Screen, FullScreenProps>(({ label, wide, onClose, children, ...rest }, screen) => {
  const ref = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const from = useRef('');

  const close = useCallback(() => {
    const dialog = ref.current;
    if (leaving.current) return;
    leaving.current = true;
    if (!dialog || !motionOk()) return onClose();
    const timing = { duration: 260, easing: LEAVE, fill: 'forwards' } as const;
    dialog.animate([{ opacity: 0 }], { ...timing, pseudoElement: '::backdrop' });
    dialog
      .animate([{ clipPath: `circle(100% at ${from.current})`, opacity: 1 }, { opacity: 1, offset: 0.7 }, { clipPath: `circle(0px at ${from.current})`, opacity: 0 }], timing)
      .finished.then(onClose, onClose);
  }, [onClose]);
  useImperativeHandle(screen, () => ({ close }), [close]);
  useBack(true, close);
  useDarkTop();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Opening moves the focus, so this has to be found first.
    const { x, y } = origin();
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-first]')?.focus();
    const { left, top, width, height } = dialog.getBoundingClientRect();
    const at = { x: Math.min(Math.max(x - left, 0), width), y: Math.min(Math.max(y - top, 0), height) };
    from.current = `${at.x}px ${at.y}px`;
    const far = Math.hypot(Math.max(at.x, width - at.x), Math.max(at.y, height - at.y));
    if (motionOk()) {
      dialog.animate([{ clipPath: `circle(28px at ${from.current})` }, { clipPath: `circle(${far}px at ${from.current})` }], { duration: 460, easing: GLIDE });
    }
    return () => dialog.close();
  }, []);

  return (
    <dialog
      {...rest}
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className={`dialog dialog-full mb-auto mt-0 h-[calc(100dvh-var(--keyboard,0px))] max-h-none w-screen max-w-none overflow-hidden rounded-none bg-black p-0 text-white backdrop:bg-black/80 ${wide ? '' : 'sm:mt-auto sm:h-[min(48rem,92dvh)] sm:w-[27rem] sm:rounded-3xl'}`}
    >
      {children}
    </dialog>
  );
});

export default FullScreen;
