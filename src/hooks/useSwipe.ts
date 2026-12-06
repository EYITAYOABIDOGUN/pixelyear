import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface SwipeOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  enabled?: boolean;
  threshold?: number;
}

/**
 * Horizontal swipe for month/year paging. Vertical scrolling wins whenever the
 * gesture is more vertical than horizontal, so the grid never traps the page.
 */
export function useSwipe({ onSwipeLeft, onSwipeRight, enabled = true, threshold = 56 }: SwipeOptions) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (!enabled) return;
    start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function onPointerUp(event: ReactPointerEvent<HTMLElement>) {
    const origin = start.current;
    start.current = null;
    if (!enabled || !origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) onSwipeLeft?.();
    else onSwipeRight?.();
  }

  return {
    onPointerDown,
    onPointerUp,
    onPointerCancel: () => {
      start.current = null;
    },
  };
}
