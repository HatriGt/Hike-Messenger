import React, { forwardRef, useRef } from 'react';

interface DockProps {
  tabs: readonly { id: string; label: string; Icon: React.FC<{ active: boolean }> }[];
  index: number;
  /** Which tabs have something new. */
  marked: boolean[];
  onOpen: (index: number) => void;
  /** A finger slides along the bar. Tells how many tabs it has moved. */
  onDrag: (tabs: number) => void;
  onDrop: () => void;
}

/** The floating bar with the main tabs. Tap one, or slide the mark along. */
const Dock = forwardRef<HTMLElement, DockProps>(({ tabs, index, marked, onOpen, onDrag, onDrop }, ref) => {
  const finger = useRef<{ x: number; sliding: boolean } | null>(null);
  const end = () => {
    if (finger.current?.sliding) onDrop();
    finger.current = null;
  };
  return (
    <nav ref={ref} aria-label="Main" className="dock">
      <div
        className="dock-bar"
        onPointerDown={(e) => (finger.current = { x: e.clientX, sliding: false })}
        onPointerMove={(e) => {
          const now = finger.current;
          if (!now) return;
          const moved = e.clientX - now.x;
          if (!now.sliding) {
            if (Math.abs(moved) < 8) return;
            now.sliding = true;
            // From here on this isn't a tap on a tab any more.
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          onDrag((moved / e.currentTarget.clientWidth) * tabs.length);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={end}
      >
        <span aria-hidden className="dock-glow" />
        <div className="dock-cells">
          {tabs.map(({ id, label, Icon }, i) => (
            <button key={id} type="button" onClick={() => onOpen(i)} aria-current={i === index ? 'page' : undefined} aria-label={marked[i] ? `${label}, new` : label} className="dock-tab relative">
              <Icon active={false} />
              {label}
              {marked[i] && <span className="pop-in absolute right-3 top-2.5 h-2 w-2 rounded-full bg-[#ff3b5c]" />}
            </button>
          ))}
        </div>
        <div aria-hidden className="dock-lit dock-cells">
          {tabs.map(({ id, label, Icon }, i) => (
            <span key={id} data-open={i === index || undefined} className="dock-tab">
              <Icon active />
              {label}
            </span>
          ))}
        </div>
      </div>
    </nav>
  );
});

export default Dock;
