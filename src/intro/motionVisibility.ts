// Observe the painted surface, never the zero-sized SVG that only defines a filter.
export function observeMotionVisibility(surface: Element, change: (playing: boolean, reduced: boolean) => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  const sync = () => change(visible && !reduce.matches && !document.hidden && !document.querySelector('dialog[open]'), reduce.matches);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const dialogs = new MutationObserver(sync);
  dialogs.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
  intersection.observe(surface);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', sync);
  sync();
  return () => {
    intersection.disconnect();
    dialogs.disconnect();
    document.removeEventListener('visibilitychange', sync);
    reduce.removeEventListener('change', sync);
  };
}
