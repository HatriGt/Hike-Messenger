import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useDarkTop } from '../hooks/useDarkTop';
import { GLIDE } from '../motion';
import { motionOk } from '../utils';
import Download from './Download';

interface PhotoViewerProps {
  /** The small photo that was tapped. The big one grows out of it and goes back into it. */
  from: HTMLImageElement;
  /** The full photo, when the small one is only a preview. */
  src?: string;
  /** Lets the photo be saved under this name. */
  name?: string;
  alt: string;
  onClose: () => void;
}

const CLOSER = 2.5;
const FURTHEST = 5;

/** A photo on the whole screen. Flick it away to close, pinch or double-tap to look closer. */
const PhotoViewer: React.FC<PhotoViewerProps> = ({ from, src, name, alt, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const leaving = useRef(false);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  /** Where the photo is now, and how large. */
  const view = useRef({ x: 0, y: 0, scale: 1 });
  const speed = useRef(0);
  const tap = useRef({ at: 0, moved: 0 });
  const [shown, setShown] = useState(from.currentSrc || from.src);
  useEffect(() => {
    if (!src) return;
    const full = new Image();
    full.onload = () => setShown(src);
    full.src = src;
    return () => {
      full.onload = null;
    };
  }, [src]);
  const ratio = from.naturalWidth / from.naturalHeight || 1;

  /** The big photo, moved and cropped until it covers the small one exactly. Null when that has scrolled away. */
  const small = useCallback(() => {
    const photo = photoRef.current;
    const box = from.getBoundingClientRect();
    if (!photo || !box.width || box.bottom < 0 || box.top > innerHeight) return null;
    const { offsetWidth: width, offsetHeight: height } = photo;
    const scale = Math.max(box.width / width, box.height / height);
    const x = box.left + box.width / 2 - innerWidth / 2;
    const y = box.top + box.height / 2 - innerHeight / 2;
    const cropX = Math.max(0, (width - box.width / scale) / 2);
    const cropY = Math.max(0, (height - box.height / scale) / 2);
    return { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: `inset(${cropY}px ${cropX}px round ${16 / scale}px)` };
  }, [from]);

  const close = useCallback(() => {
    const photo = photoRef.current;
    if (leaving.current) return;
    leaving.current = true;
    const done = () => {
      from.style.visibility = '';
      onClose();
    };
    if (!photo || !motionOk()) return done();
    const { transform } = getComputedStyle(photo);
    const timing = { duration: 320, easing: GLIDE, fill: 'forwards' } as const;
    for (const part of [dimRef.current, closeRef.current]) part?.animate([{ opacity: 0 }], timing);
    const target = small() ?? { transform: `${transform === 'none' ? '' : transform} scale(0.9)`, opacity: 0 };
    photo.animate([{ transform, clipPath: 'inset(0px 0px round 0px)' }, target], timing).finished.then(done, done);
  }, [from, onClose, small]);
  useBack(true, close);
  useDarkTop();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const start = motionOk() && small();
    from.style.visibility = 'hidden';
    if (start) {
      photoRef.current?.animate([start, { transform: 'none', clipPath: 'inset(0px 0px round 0px)' }], { duration: 420, easing: GLIDE });
      dimRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    }
    return () => {
      from.style.visibility = '';
      dialog?.close();
    };
  }, [from, small]);

  const place = (smooth = false) => {
    const photo = photoRef.current;
    const dim = dimRef.current;
    if (!photo || !dim) return;
    const { x, y, scale } = view.current;
    const away = scale === 1 ? Math.min(1, Math.abs(y) / 420) : 0;
    photo.style.transition = dim.style.transition = smooth && motionOk() ? `transform 340ms ${GLIDE}, opacity 340ms` : 'none';
    photo.style.transform = `translate(${x}px, ${y}px) scale(${scale * (1 - away * 0.25)})`;
    dim.style.opacity = `${1 - away * 0.75}`;
  };
  /** Keeps a spot of the photo under the finger while it grows or shrinks. */
  const zoom = (next: number, px: number, py: number) => {
    const now = view.current;
    const scale = Math.min(FURTHEST, Math.max(0.6, next));
    const change = scale / now.scale;
    const cx = px - innerWidth / 2;
    const cy = py - innerHeight / 2;
    view.current = { scale, x: cx - (cx - now.x) * change, y: cy - (cy - now.y) * change };
  };
  /** Goes back inside the edges once let go. */
  const settle = () => {
    const now = view.current;
    const photo = photoRef.current;
    if (now.scale <= 1.02 || !photo) view.current = { x: 0, y: 0, scale: 1 };
    else {
      const spareX = Math.max(0, (photo.offsetWidth * now.scale - innerWidth) / 2);
      const spareY = Math.max(0, (photo.offsetHeight * now.scale - innerHeight) / 2);
      now.x = Math.min(spareX, Math.max(-spareX, now.x));
      now.y = Math.min(spareY, Math.max(-spareY, now.y));
    }
    place(true);
  };

  const moves = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (leaving.current || (e.target as HTMLElement).closest('button, a')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!fingers.current.size) tap.current.moved = 0;
      fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      speed.current = 0;
    },
    onPointerMove: (e: React.PointerEvent) => {
      const before = fingers.current.get(e.pointerId);
      if (!before || leaving.current) return;
      const dx = e.clientX - before.x;
      const dy = e.clientY - before.y;
      const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
      fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      tap.current.moved += Math.hypot(dx, dy);
      if (other) {
        const was = Math.hypot(before.x - other.x, before.y - other.y);
        const is = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (was) zoom((view.current.scale * is) / was, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
      }
      view.current.x += other ? dx / 2 : dx;
      view.current.y += other ? dy / 2 : dy;
      speed.current = speed.current * 0.5 + dy * 0.5;
      place();
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (!fingers.current.delete(e.pointerId) || fingers.current.size || leaving.current) return;
      const { y, scale } = view.current;
      if (tap.current.moved < 8) {
        const second = e.timeStamp - tap.current.at < 300;
        tap.current.at = second ? 0 : e.timeStamp;
        if (second && scale === 1) zoom(CLOSER, e.clientX, e.clientY);
        else if (second) view.current.scale = 1;
        else if (!photoRef.current?.contains(document.elementFromPoint(e.clientX, e.clientY))) return close();
        return settle();
      }
      if (scale === 1 && (Math.abs(y) > 110 || (Math.abs(speed.current) > 9 && Math.abs(y) > 24))) return close();
      settle();
    },
    onPointerCancel: (e: React.PointerEvent) => {
      fingers.current.delete(e.pointerId);
      if (!fingers.current.size) settle();
    },
  };

  return (
    <dialog
      ref={ref}
      aria-label={alt}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      {...moves}
      className="photo-viewer m-0 h-dvh max-h-none w-screen max-w-none touch-none select-none overflow-hidden bg-transparent p-0 text-white"
    >
      <div ref={dimRef} className="absolute inset-0 bg-black/95" />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <img
          ref={photoRef}
          src={shown}
          alt={alt}
          draggable={false}
          className="pointer-events-auto max-w-none"
          style={{ aspectRatio: ratio, width: `min(100vw, ${100 * ratio}dvh)` }}
        />
      </div>
      {src && name && (
        <Download src={src} name={name} aria-label="Save photo" title="Save photo" className="absolute right-16 top-[max(0.75rem,env(safe-area-inset-top))] flex h-11 w-11 items-center justify-center rounded-full bg-black/45 transition duration-200 active:scale-90">
          {(state) => state}
        </Download>
      )}
      <button ref={closeRef} type="button" onClick={close} aria-label="Close photo" className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex h-11 w-11 items-center justify-center rounded-full bg-black/45 transition duration-200 active:scale-90">
        <X size={22} />
      </button>
    </dialog>
  );
};

export default PhotoViewer;
