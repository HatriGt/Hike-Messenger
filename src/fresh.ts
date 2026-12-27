/** The page's own script. Its name changes with every release. */
const scriptIn = (html: string) => /\/assets\/index-[\w-]+\.js/.exec(html)?.[0];

/** Someone is in the middle of something that a new page would lose. */
const isBusy = () =>
  !!document.querySelector('dialog[open]') || [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')].some((field) => field.value);

/**
 * A phone can keep the app open for days. Coming back to it loads the newest release, unless there
 * is something half done. Then it waits for the next time.
 */
export function keepFresh() {
  const mine = scriptIn(document.documentElement.innerHTML);
  let left = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') {
      left = Date.now();
      return;
    }
    // Picking a photo or answering a message elsewhere takes a moment. That is no time to reload.
    if (!mine || Date.now() - left < 60_000) return;
    try {
      const newest = scriptIn(await (await fetch('/', { cache: 'no-store' })).text());
      if (newest && newest !== mine && !isBusy()) window.location.reload();
    } catch {
      // Offline. There is always a next time.
    }
  });
}
