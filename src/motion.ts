import { flushSync } from 'react-dom';
import { motionOk } from './utils';

/** The app's two curves. The same ones are in index.css. */
export const GLIDE = 'cubic-bezier(0.16, 1, 0.3, 1)';
export const LEAVE = 'cubic-bezier(0.4, 0, 0.8, 0.4)';

/** How the page changes: a phone's screens push and pop, the profile only moves the picture, dark mode spreads out. */
/** Which page slides over the others: a chat, what there is to know about a person, or what was shared with them. */
export type PageName = 'chat' | 'contact' | 'shared';
type Move = 'push' | 'pop' | 'face' | 'spread';
interface PageTransition {
  ready: Promise<void>;
  finished: Promise<void>;
}
type Page = Document & { startViewTransition?: (change: () => void) => PageTransition };

let pressed = { x: 0, y: 0, at: -Infinity };
/** True while the phone itself is already animating its own back swipe. */
let phoneMoved = false;

window.addEventListener('pointerdown', (e) => (pressed = { x: e.clientX, y: e.clientY, at: performance.now() }), { capture: true, passive: true });
window.addEventListener(
  'popstate',
  (e) => {
    phoneMoved = !!(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition;
    setTimeout(() => (phoneMoved = false));
  },
  { capture: true }
);

export const onPhone = () => matchMedia('(max-width: 767px)').matches;

/** Where the last tap was, or the middle of the focused control when the keyboard was used. */
export function origin() {
  if (performance.now() - pressed.at < 1000) return { x: pressed.x, y: pressed.y };
  const focused = document.activeElement;
  if (!focused || focused === document.body) return { x: innerWidth / 2, y: innerHeight / 2 };
  const { left, top, width, height } = focused.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

const FACE = 'face';
/** Lets the picture in a chat's row travel to and from the top of the chat. Only if the row can be seen. */
function markFace(chatId: string) {
  const face = document.querySelector<HTMLElement>(`[data-row="${CSS.escape(chatId)}"] [data-face]`);
  const box = face?.getBoundingClientRect();
  if (!face || !box?.width || box.top < 0 || box.bottom > innerHeight) return;
  face.style.setProperty('view-transition-name', FACE);
  return () => face.style.removeProperty('view-transition-name');
}

let running: PageTransition | null = null;

/** Changes the page with a movement that the browser draws. Without support for that, it just changes. */
export function movePage(move: Move, change: () => void, chatId?: string, name: PageName = 'chat') {
  const page = document as Page;
  if (!page.startViewTransition || !motionOk() || phoneMoved || document.visibilityState !== 'visible') return change();
  const root = document.documentElement;
  const { x, y } = origin();
  root.style.setProperty('--press-x', `${x}px`);
  root.style.setProperty('--press-y', `${y}px`);
  root.dataset.move = move;
  root.dataset.page = name;
  // Going in, the row is on the old page. Coming back, it is on the new one.
  let unmark = move === 'push' && chatId ? markFace(chatId) : undefined;
  const transition = page.startViewTransition(() => {
    unmark?.();
    flushSync(change);
    unmark = move === 'pop' && chatId ? markFace(chatId) : undefined;
  });
  running = transition;
  // A quick second tap skips the first movement. That isn't an error.
  transition.ready.catch(() => undefined);
  transition.finished
    .catch(() => undefined)
    .then(() => {
      unmark?.();
      if (running === transition) delete root.dataset.move;
    });
}
