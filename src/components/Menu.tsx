import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LucideIcon } from 'lucide-react';
import { useBack } from '../hooks/useBack';

export interface MenuItem {
  label: string;
  Icon: LucideIcon;
  danger?: boolean;
  run: () => void;
}

interface MenuProps {
  /** What it belongs to, on the screen. */
  at: { left: number; right: number; top: number; bottom: number };
  side: 'left' | 'right';
  items: MenuItem[];
  label: string;
  /** Sits above what the menu belongs to. */
  header?: React.ReactNode;
  onClose: () => void;
}

const EDGE = 10;
const GAP = 8;

/** Things to do with whatever was held or clicked. Always fits on the screen, even if it has to cover some of it. */
const Menu: React.FC<MenuProps> = ({ at, side, items, label, header, onClose }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ list: number; header: number; up: boolean } | null>(null);
  useBack(true, onClose);
  /** The finger that opened the menu by resting must not press what appears under it when it lets go. */
  const armed = useRef(false);

  useLayoutEffect(() => {
    const tall = listRef.current?.offsetHeight ?? 0;
    const above = headerRef.current ? headerRef.current.offsetHeight + GAP : 0;
    const view = window.visualViewport;
    const top = (view?.offsetTop ?? 0) + EDGE;
    const bottom = (view?.offsetTop ?? 0) + (view?.height ?? innerHeight) - EDGE;
    const wanted = Math.min(at.bottom + GAP, bottom - tall);
    const headerAt = Math.max(top, Math.min(at.top, wanted) - above);
    setPlace({ header: headerAt, list: Math.max(headerAt + above, wanted), up: wanted < at.bottom });
  }, [at]);

  // The menu takes the keyboard, and gives it back.
  const placed = !!place;
  useEffect(() => {
    // Nothing that is still hidden can be focused.
    if (!placed) return;
    const before = document.activeElement as HTMLElement | null;
    listRef.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, [placed]);
  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        return onClose();
      }
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const buttons = [...(listRef.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])];
      const now = buttons.indexOf(document.activeElement as HTMLElement);
      buttons[(now < 0 && step < 0 ? buttons.length - 1 : now + step + buttons.length) % buttons.length]?.focus();
    },
    [onClose]
  );

  const across = side === 'right' ? { right: Math.max(EDGE, innerWidth - at.right) } : { left: Math.max(EDGE, at.left) };
  const hidden = place ? undefined : 'hidden';
  return createPortal(
    // Scrolling or tapping anywhere else puts it away.
    <div
      className="fixed inset-0 z-50"
      onKeyDown={handleKey}
      onPointerDownCapture={() => (armed.current = true)}
      onClickCapture={(e) => {
        // Clicks from the keyboard have no count.
        if (armed.current || !e.detail) return;
        e.preventDefault();
        e.stopPropagation();
      }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onWheel={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        // Android sends this for the very finger that opened the menu, a moment after it did.
        if (armed.current && e.target === e.currentTarget) onClose();
      }}
    >
      {header && (
        <div ref={headerRef} className="pop-in absolute origin-bottom rounded-full border border-line bg-surface p-1 shadow-lift" style={{ top: place?.header ?? 0, visibility: hidden, ...across }}>
          {header}
        </div>
      )}
      <div
        ref={listRef}
        role="menu"
        aria-label={label}
        tabIndex={-1}
        className={`menu-in no-scrollbar absolute max-h-[calc(100dvh-6.5rem)] w-56 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 text-ink shadow-lift outline-none ${side === 'right' ? 'origin-top-right' : 'origin-top-left'}`}
        style={{ top: place?.list ?? 0, visibility: hidden, ...across }}
      >
        {items.map(({ label: name, Icon, danger, run }) => (
          <button
            key={name}
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              run();
            }}
            className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[0.9375rem] font-medium transition-colors duration-150 hover:bg-soft active:bg-soft ${danger ? 'text-danger' : ''}`}
          >
            <Icon size={19} aria-hidden className={danger ? '' : 'text-muted'} />
            {name}
          </button>
        ))}
      </div>
    </div>,
    document.body
  );
};

export default Menu;
