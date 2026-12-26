import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** The native dialog traps focus and closes on Escape for us. */
const Dialog: React.FC<DialogProps> = ({ title, onClose, children }) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="icon-button -mr-2" aria-label="Close">
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
};

export default Dialog;
