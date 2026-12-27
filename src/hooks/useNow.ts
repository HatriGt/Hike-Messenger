import { createStore } from '../services/store';

const clock = createStore({ now: new Date() });
const tick = () => clock.set({ now: new Date() });
setInterval(tick, 30_000);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && tick());

/** Moves every half minute, so that relative times and presence stay fresh. */
export const useNow = () => clock.use((state) => state.now);
