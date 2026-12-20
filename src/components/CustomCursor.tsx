import { useEffect, useRef } from 'react';

/**
 * Adds a smooth metallic-gold ambient aura and subtle trailing ring that
 * complements the crisp native CSS metallic gold arrow cursor set.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;
    let visible = false;
    let hovering = false;
    let pressed = false;
    let rafId = 0;

    const interactiveSelector =
      'a, button:not(:disabled), select, [role="button"], label, input[type="date"], input[type="radio"], input[type="checkbox"], input[type="range"]';

    const updateVisibility = () => {
      const opacity = visible ? '1' : '0';
      if (ringRef.current) ringRef.current.style.opacity = opacity;
      if (auraRef.current) auraRef.current.style.opacity = opacity;
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = targetX;
        ringY = targetY;
        updateVisibility();
      }
      const el = document.elementFromPoint(e.clientX, e.clientY);
      hovering = Boolean(el?.closest(interactiveSelector));
    };

    const onPointerDown = () => {
      pressed = true;
    };

    const onPointerUp = () => {
      pressed = false;
    };

    const onPointerLeave = () => {
      visible = false;
      updateVisibility();
    };

    const animate = () => {
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;

      if (ringRef.current) {
        const ringScale = pressed ? 0.8 : hovering ? 1.4 : 1;
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
        ringRef.current.style.borderColor = hovering
          ? 'rgba(251, 224, 98, 0.82)'
          : 'rgba(212, 175, 55, 0.42)';
        ringRef.current.style.backgroundColor = hovering
          ? 'rgba(251, 212, 66, 0.09)'
          : 'transparent';
      }

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 hidden md:block">
      {/* Subtle golden atmospheric cursor glow halo */}
      <div
        ref={auraRef}
        className="fixed left-0 top-0 h-[340px] w-[340px] rounded-full opacity-0 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(circle, rgba(250, 204, 21, 0.11) 0%, rgba(212, 175, 55, 0.045) 38%, rgba(0, 0, 0, 0) 70%)',
        }}
      />
      {/* Trailing golden shimmer ring */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-8 w-8 rounded-full border border-[#d4af37]/42 opacity-0 transition-[border-color,background-color,opacity] duration-200"
      />
    </div>
  );
}
