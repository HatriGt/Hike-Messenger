import React, { useCallback, useEffect, useRef } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { GLIDE, LEAVE } from '../motion';
import { motionOk } from '../utils';

interface DialogProps {
  title: string;
  onClose: () => void;
  /** Shows a way back to the step before. */
  onBack?: () => void;
  children: React.ReactNode;
}

const isSheet = () => matchMedia('(max-width: 639px)').matches;

/** A sheet from the bottom on phones, which can be pulled down. The native dialog traps focus and closes on Escape for us. */
const Dialog: React.FC<DialogProps> = ({ title, onClose, onBack, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const drag = useRef<{ y: number; by: number; at: number; speed: number } | null>(null);

  const close = useCallback(() => {
    const dialog = ref.current;
    if (leaving.current) return;
    leaving.current = true;
    if (!dialog || !motionOk()) return onClose();
    const pulled = drag.current?.by ?? 0;
    const timing = { duration: isSheet() ? 220 : 150, easing: pulled ? 'ease-out' : LEAVE, fill: 'forwards' } as const;
    dialog.animate([{ opacity: 0 }], { ...timing, pseudoElement: '::backdrop' });
    dialog
      .animate(isSheet() ? [{ transform: `translateY(${pulled}px)` }, { transform: 'translateY(100%)' }] : [{ opacity: 0, transform: 'scale(0.97)' }], timing)
      .finished.then(onClose, onClose);
  }, [onClose]);
  useBack(true, close);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const pull = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (!isSheet() || leaving.current || (e.target as HTMLElement).closest('button')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { y: e.clientY, by: 0, at: e.timeStamp, speed: 0 };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const now = drag.current;
      if (!now || !ref.current || leaving.current) return;
      const by = Math.max(0, e.clientY - now.y);
      now.speed = (by - now.by) / Math.max(1, e.timeStamp - now.at);
      now.by = by;
      now.at = e.timeStamp;
      ref.current.style.transform = `translateY(${by}px)`;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const dialog = ref.current;
      const now = drag.current;
      if (!dialog || !now || leaving.current) return;
      const flicked = now.speed > 0.5 && e.timeStamp - now.at < 80;
      if (flicked || now.by > dialog.offsetHeight * 0.35) return close();
      settle();
    },
    onPointerCancel: () => settle(),
  };
  const settle = () => {
    const dialog = ref.current;
    if (!dialog || !drag.current || leaving.current) return;
    dialog.style.transform = '';
    if (drag.current.by && motionOk()) dialog.animate([{ transform: `translateY(${drag.current.by}px)` }, { transform: 'none' }], { duration: 320, easing: GLIDE });
    drag.current = null;
  };

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="dialog"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onMouseDown={(e) => e.target === ref.current && close()}
    >
      <div {...pull} className="-mx-5 -mt-7 mb-4 flex touch-none select-none items-center justify-between px-5 pt-7 sm:m-0 sm:mb-4 sm:touch-auto sm:p-0">
        {onBack && (
          <button type="button" onClick={onBack} className="icon-button -ml-2.5 mr-1" aria-label="Back">
            <ArrowLeft size={22} />
          </button>
        )}
        <h2 className="flex-1 text-xl font-semibold">{title}</h2>
        <button type="button" onClick={close} className="icon-button -mr-2" aria-label="Close">
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
};

export default Dialog;
