import React, { useEffect, useRef } from 'react';
import { useBack } from '../hooks/useBack';

interface FullScreenProps extends React.HTMLAttributes<HTMLDialogElement> {
  label: string;
  onClose: () => void;
}

/** Fills a phone's screen. Larger screens show it at the size of a phone. */
const FullScreen: React.FC<FullScreenProps> = ({ label, onClose, children, ...rest }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useBack(true, onClose);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>('[data-first]')?.focus();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      {...rest}
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="dialog dialog-full mb-auto mt-0 h-[calc(100dvh-var(--keyboard,0px))] max-h-none w-screen max-w-none overflow-hidden rounded-none bg-black p-0 text-white backdrop:bg-black/80 sm:mt-auto sm:h-[min(48rem,92dvh)] sm:w-[27rem] sm:rounded-3xl"
    >
      {children}
    </dialog>
  );
};

export default FullScreen;
