import type { ThemeName } from './themes';
import { motionOk } from './utils';

/*
 * What makes a chat's scene answer back: a tap lifts a few of its pieces from your finger, a message you send lets
 * some drift across, and one that arrives sprinkles a few near the top. Everything here only moves and fades, so
 * the graphics card does the work.
 */

type Float = 'fall' | 'rise' | 'pop';
type Moment = 'gust' | 'fountain';

interface Life {
  bits: string[];
  float: Float;
  moment: Moment;
}

const dot = (fill: string, r = 6) => `<circle r="${r}" fill="${fill}"/>`;
const glow = (fill: string) => `<circle r="9" fill="${fill}" opacity=".3"/><circle r="4" fill="${fill}"/>`;
const star = (fill: string) => `<path d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" fill="${fill}"/>`;
const heart = (fill: string) => `<path d="M0 7C-10 0-8-8-3-8 0-8 0-5 0-5S0-8 3-8C8-8 10 0 0 7Z" fill="${fill}"/>`;
const leaf = (fill: string) => `<path d="M-7 6C-8-3-1-8 7-7 8 1 3 8-7 6Z" fill="${fill}"/>`;
const petal = (fill: string) => `<path d="M0-8C6-4 6 4 0 8-6 4-6-4 0-8Z" fill="${fill}"/>`;
const drop = (fill: string) => `<path d="M0-9C5-2 6 1 6 3a6 6 0 0 1-12 0c0-2 1-5 6-12Z" fill="${fill}"/>`;
const bubble = (stroke: string) => `<circle r="7.500" fill="none" stroke="${stroke}" stroke-width="1.600"/><path d="M-4-3q1-2 3-2" fill="none" stroke="${stroke}" stroke-width="1.600" stroke-linecap="round"/>`;
const square = (fill: string) => `<rect x="-5" y="-5" width="10" height="10" fill="${fill}"/>`;
const puff = (fill: string) => `<path d="M-9 4a4 4 0 0 1 1-7.500A6 6 0 0 1 3-5a4.500 4.500 0 0 1 5 3.500A3 3 0 0 1 8 4Z" fill="${fill}"/>`;
const kite = (fill: string) =>
  `<path d="M0-10 8-1 0 10-8-1Z" fill="${fill}"/><path d="M0-10v20M-8-1H8" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/><path d="M0 10q-4 4 0 8t0 8" fill="none" stroke="${fill}" stroke-width="1.200" stroke-linecap="round"/>`;

const GULL = '<path d="M-9 2q4-7 9 0 5-7 9 0" fill="none" stroke="var(--a4)" stroke-width="1.800" stroke-linecap="round"/>';

/* Each scene only ever throws its own pieces, in its own colours. */
const LIVES: Record<ThemeName, Life> = {
  sky: { bits: [puff('var(--a1)'), dot('var(--a1)', 4)], float: 'rise', moment: 'gust' },
  love: { bits: [heart('var(--a3)'), heart('var(--a2)')], float: 'rise', moment: 'fountain' },
  sunset: { bits: [GULL, dot('var(--a1)', 4)], float: 'rise', moment: 'gust' },
  midnight: { bits: [star('#fff'), star('#fdf3c8')], float: 'pop', moment: 'fountain' },
  monsoon: { bits: [drop('var(--a4)')], float: 'fall', moment: 'gust' },
  festive: { bits: [glow('#ffd166'), glow('#ff8fb1'), glow('#8be0fa'), glow('#aef5bd')], float: 'rise', moment: 'fountain' },
  ocean: { bits: [bubble('var(--a4)')], float: 'rise', moment: 'fountain' },
  arcade: { bits: [square('var(--a3)'), square('var(--a2)')], float: 'pop', moment: 'fountain' },
  forest: { bits: [glow('var(--a4)')], float: 'rise', moment: 'fountain' },
  snow: { bits: [dot('var(--a4)'), dot('var(--a4)', 4)], float: 'fall', moment: 'gust' },
  mint: { bits: [leaf('var(--a2)'), leaf('var(--a3)')], float: 'fall', moment: 'gust' },
  grape: { bits: [bubble('var(--a4)'), dot('var(--a4)', 4)], float: 'rise', moment: 'fountain' },
  chai: { bits: [puff('var(--a1)'), dot('var(--a2)', 4)], float: 'rise', moment: 'fountain' },
  kites: { bits: [kite('#ff9aa2'), kite('#ffcf86'), kite('#86d6c6'), kite('#c3a6f2')], float: 'rise', moment: 'fountain' },
  campfire: { bits: [glow('#ffb347'), glow('#ff8a3d')], float: 'rise', moment: 'fountain' },
  holi: { bits: [dot('var(--a1)'), dot('var(--a2)'), dot('var(--a3)'), dot('var(--a4)')], float: 'rise', moment: 'fountain' },
  train: { bits: [puff('var(--a4)')], float: 'rise', moment: 'gust' },
  space: { bits: [star('#fff'), star('#7fe3ff')], float: 'pop', moment: 'fountain' },
  desert: { bits: [dot('var(--a3)', 3), dot('var(--a2)', 4)], float: 'fall', moment: 'gust' },
  blossom: { bits: [petal('var(--a3)'), petal('var(--a2)')], float: 'fall', moment: 'gust' },
  aurora: { bits: [star('#fff'), glow('#7df0c0')], float: 'pop', moment: 'fountain' },
};

const any = (from: number, to: number) => from + Math.random() * (to - from);
const at = (x: number, y: number, scale = 1, turn = 0, flip = false) => `translate3d(${x}px, ${y}px, 0) rotate(${turn}deg) scale(${flip ? -scale : scale}, ${scale})`;

/** One loose piece of a scene, with its middle at the top left corner of the scene. */
function piece(root: HTMLElement, markup: string, size: number) {
  const box = document.createElement('span');
  box.className = 'scene-bit';
  // Written by us above, never by a person.
  box.innerHTML = `<svg viewBox="-10 -10 20 20" width="${size}" height="${size}">${markup.replace(/(\d)\.(\d)00/g, '$1.$2')}</svg>`;
  box.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
  root.append(box);
  return box;
}

const gone = (box: HTMLElement, animation: Animation) => animation.finished.then(() => box.remove(), () => box.remove());

/** Throws pieces out from a spot. */
function scatter(root: HTMLElement, life: Life, x: number, y: number, count = 7, reach = 56, float: Float = life.float) {
  for (let i = 0; i < count; i++) {
    const box = piece(root, life.bits[i % life.bits.length], any(11, 20));
    const angle = (i / count) * Math.PI * 2 + any(-0.4, 0.4);
    const far = reach * any(0.5, 1.1);
    const dx = Math.cos(angle) * far;
    const dy = Math.sin(angle) * far;
    const turn = any(-160, 160);
    const end = float === 'fall' ? at(x + dx * 1.2, y + dy + any(120, 200), 0.8, turn) : float === 'rise' ? at(x + dx * 1.3 + any(-20, 20), y + dy - any(130, 220), 0.9, turn / 3) : at(x + dx * 1.35, y + dy * 1.35, 0, turn);
    gone(
      box,
      box.animate(
        [
          { transform: at(x, y, 0.2), opacity: 1, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)' },
          { transform: at(x + dx, y + dy, 1, turn / 2), opacity: 1, offset: 0.3, easing: float === 'fall' ? 'cubic-bezier(0.5, 0, 0.9, 0.6)' : 'ease-out' },
          { transform: end, opacity: 0 },
        ],
        { duration: float === 'pop' ? any(900, 1200) : any(1900, 2600), delay: any(0, 90), fill: 'both' }
      )
    );
  }
}

/** A soft ring where the finger landed. */
function ring(root: HTMLElement, x: number, y: number, size = 90) {
  const box = document.createElement('span');
  box.className = 'scene-ring';
  box.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px`;
  root.append(box);
  gone(box, box.animate([{ transform: at(x, y, 0.15), opacity: 0.45 }, { transform: at(x, y, 1), opacity: 0 }], { duration: 800, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'both' }));
}

/** The scene's pieces float up from the send button. */
function fountain(root: HTMLElement, life: Life, w: number, h: number) {
  for (let i = 0; i < 12; i++) {
    const box = piece(root, life.bits[i % life.bits.length], any(12, 24));
    const x = w - 48;
    const y = h - 80;
    const across = -any(0.05, 0.85) * w;
    const high = -any(0.3, 0.8) * h;
    gone(
      box,
      box.animate(
        [
          { transform: at(x, y, 0.2), opacity: 1, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' },
          { transform: at(x + across * 0.7, y + high * 0.8, 1, any(-40, 40)), opacity: 1, offset: 0.55, easing: 'ease-in-out' },
          { transform: at(x + across, y + high, 0.7, any(-80, 80)), opacity: 0 },
        ],
        { duration: any(2400, 3400), delay: i * 70, fill: 'both' }
      )
    );
  }
}

function gust(root: HTMLElement, life: Life, w: number, h: number) {
  for (let i = 0; i < 12; i++) {
    const box = piece(root, life.bits[i % life.bits.length], any(12, 24));
    const y = any(0.12, 0.85) * h;
    const dip = any(-70, 90);
    const turn = any(180, 540);
    gone(
      box,
      box.animate(
        [
          { transform: at(w + 30, y, 0.8), opacity: 0 },
          { transform: at(w * 0.7, y + dip * 0.3, 1, turn * 0.3), opacity: 1, offset: 0.2 },
          { transform: at(w * 0.35, y + dip, 1, turn * 0.7), opacity: 1, offset: 0.65 },
          { transform: at(-40, y + dip * 0.6, 0.8, turn), opacity: 0 },
        ],
        { duration: any(2600, 3600), delay: i * 90, easing: 'cubic-bezier(0.35, 0.1, 0.5, 1)', fill: 'both' }
      )
    );
  }
}

/** Not more than a few things at once: a chat that is busy shouldn't slow the phone down. */
let busy = 0;
const calm = () => motionOk() && document.visibilityState === 'visible';
function during(time: number, work: () => void) {
  if (busy > 2 || !calm()) return;
  busy++;
  setTimeout(() => busy--, time);
  work();
}

export function touchScene(root: HTMLElement, theme: ThemeName, x: number, y: number) {
  const life = LIVES[theme];
  if (!life) return;
  during(500, () => {
    ring(root, x, y);
    scatter(root, life, x, y);
  });
}

/** A message went out, or came in. */
export function stirScene(root: HTMLElement, theme: ThemeName, mine: boolean) {
  const life = LIVES[theme];
  if (!life) return;
  const { width: w, height: h } = root.getBoundingClientRect();
  if (!mine) return during(900, () => scatter(root, life, w * any(0.15, 0.4), h * any(0.12, 0.3), 7, 60));
  during(2200, () => {
    if (life.moment === 'gust') gust(root, life, w, h);
    else fountain(root, life, w, h);
  });
}

/**
 * Lets the drawing lean with the phone, or with the mouse: near things move more than far ones.
 * Gives back what stops it.
 */
export function leanScene(root: HTMLElement, within: HTMLElement) {
  if (!motionOk()) return () => undefined;
  let frame = 0;
  let level: { x: number; y: number } | null = null;
  const lean = (x: number, y: number) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      root.style.setProperty('--lean-x', x.toFixed(3));
      root.style.setProperty('--lean-y', y.toFixed(3));
    });
  };
  const moved = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const box = within.getBoundingClientRect();
    lean(((e.clientX - box.left) / box.width - 0.5) * 2, ((e.clientY - box.top) / box.height - 0.5) * 2);
  };
  const tilted = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return;
    // However the phone is held when the chat opens counts as level, and that follows slowly.
    level ??= { x: e.gamma, y: e.beta };
    level.x += (e.gamma - level.x) * 0.02;
    level.y += (e.beta - level.y) * 0.02;
    const clamp = (value: number) => Math.max(-1, Math.min(1, value / 18));
    lean(clamp(e.gamma - level.x), clamp(e.beta - level.y));
  };
  within.addEventListener('pointermove', moved, { passive: true });
  window.addEventListener('deviceorientation', tilted, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    within.removeEventListener('pointermove', moved);
    window.removeEventListener('deviceorientation', tilted);
  };
}
