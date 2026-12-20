/**
 * Lightweight GPU-accelerated pointer tracker for GetLayers-style spotlight cards.
 * Uses a single passive window pointermove listener + requestAnimationFrame so
 * moving across cards triggers zero React re-renders.
 */
export function installSpotlightTracker(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) {
    return () => {};
  }

  let rafId = 0;
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerActive = false;

  const MARGIN = 190;

  const updateSpotlights = () => {
    rafId = 0;
    const nodes = document.querySelectorAll<HTMLElement>('[data-spotlight], .studio-card');
    if (!nodes.length) return;

    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (!pointerActive) {
        el.style.setProperty('--spotlight-opacity', '0');
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const nearHorizontal =
        pointerX >= rect.left - MARGIN && pointerX <= rect.right + MARGIN;
      const nearVertical =
        pointerY >= rect.top - MARGIN && pointerY <= rect.bottom + MARGIN;

      if (nearHorizontal && nearVertical) {
        el.style.setProperty('--mouse-x', `${pointerX - rect.left}px`);
        el.style.setProperty('--mouse-y', `${pointerY - rect.top}px`);
        el.style.setProperty('--spotlight-opacity', '1');
      } else if (el.style.getPropertyValue('--spotlight-opacity') === '1') {
        el.style.setProperty('--spotlight-opacity', '0');
      }
    }
  };

  const schedule = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(updateSpotlights);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerActive = true;
    schedule();
  };

  const onPointerLeave = () => {
    pointerActive = false;
    schedule();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('blur', onPointerLeave, { passive: true });

  return () => {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('blur', onPointerLeave);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
  };
}
