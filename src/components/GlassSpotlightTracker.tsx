import { useEffect } from 'react';

/**
 * Lightweight global pointer listener updating --spot-x / --spot-y on hovered
 * .mw-panel / .mw-glass cards so glass specular sheen follows the mouse smoothly.
 */
export function GlassSpotlightTracker() {
  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;

    let rafId = 0;
    let lastEvent: PointerEvent | null = null;

    const flush = () => {
      rafId = 0;
      const e = lastEvent;
      if (!e) return;
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const card = target?.closest('.mw-panel, .mw-glass') as HTMLElement | null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${Math.round(e.clientX - rect.left)}px`);
      card.style.setProperty('--spot-y', `${Math.round(e.clientY - rect.top)}px`);
    };

    const onMove = (e: PointerEvent) => {
      lastEvent = e;
      if (!rafId) {
        rafId = requestAnimationFrame(flush);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return null;
}
