/**
 * Keeps the app exactly as tall as the part of the screen that can be seen. Android shrinks the page for its
 * keyboard, but iPhones slide the keyboard over it, which would hide the message box.
 */
export function followViewport() {
  const view = window.visualViewport;
  if (!view) return;
  const root = document.documentElement.style;
  const update = () => {
    // Zoomed in with two fingers: leave the page alone.
    if (view.scale > 1.01) return;
    const hidden = Math.max(0, Math.round(window.innerHeight - view.height));
    root.setProperty('--keyboard', `${hidden}px`);
    root.setProperty('--app-top', `${hidden ? Math.round(view.offsetTop) : 0}px`);
  };
  view.addEventListener('resize', update);
  view.addEventListener('scroll', update);
  update();
}
