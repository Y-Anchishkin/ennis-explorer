import type { Locator } from '@playwright/test';

/**
 * Measures the real tap area of an element: how far from its centre a tap still hits it.
 * This counts invisible tap areas (padding, ::before) too, not only what you see.
 * It uses document.elementFromPoint(), which is how the browser decides what a tap hits.
 */
export async function tapArea(target: Locator): Promise<{ width: number; height: number }> {
  return target.evaluate((el) => {
    // Scroll only when needed: scrolling inside the Leaflet map would move the map itself.
    let r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight - 90 || r.left < 0 || r.right > innerWidth) {
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      r = el.getBoundingClientRect();
    }
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const hits = (x: number, y: number) => {
      const e = document.elementFromPoint(x, y);
      return !!e && (e === el || el.contains(e));
    };
    const reach = (dx: number, dy: number) => {
      let n = 0;
      while (n < 40 && hits(cx + dx * (n + 1), cy + dy * (n + 1))) n++;
      return n;
    };
    if (!hits(cx, cy)) return { width: 0, height: 0 }; // something covers the centre
    return {
      width: reach(-1, 0) + reach(1, 0) + 1,
      height: reach(0, -1) + reach(0, 1) + 1,
    };
  });
}
