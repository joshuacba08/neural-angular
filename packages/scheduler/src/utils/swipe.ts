import type { DestroyRef } from '@angular/core';

import { directionOf } from './direction.js';

/** How far a finger goes to change the days, in pixels. */
const DISTANCE = 60;
/** A slower movement is to read or to scroll, in milliseconds. */
const TIME = 600;

/**
 * Tells when a finger goes to the next (1) or the previous (-1) days. What
 * scrolls to the sides, such as a wide week, keeps its scroll.
 */
export function listenToSwipes(
  host: HTMLElement,
  destroyRef: DestroyRef,
  swiped: (direction: 1 | -1) => void,
): void {
  let start: { x: number; y: number; time: number } | null = null;
  const stop = new AbortController();
  const options = { passive: true, signal: stop.signal };
  host.addEventListener(
    'touchstart',
    ({ touches, target, timeStamp: time }) => {
      const element = target as HTMLElement;
      const touch = touches[0];
      start =
        touch &&
        touches.length === 1 &&
        element.closest('.ns-view') &&
        !scrollsToSides(element, host)
          ? { x: touch.clientX, y: touch.clientY, time }
          : null;
    },
    options,
  );
  host.addEventListener(
    'touchend',
    ({ changedTouches, timeStamp }) => {
      const touch = changedTouches[0];
      if (!start || !touch) return;
      const x = touch.clientX - start.x;
      const y = touch.clientY - start.y;
      const quick = timeStamp - start.time < TIME;
      start = null;
      if (!quick || Math.abs(x) < DISTANCE || Math.abs(x) < 2 * Math.abs(y)) {
        return;
      }
      swiped(x < 0 === (directionOf(host) === 'ltr') ? 1 : -1);
    },
    options,
  );
  host.addEventListener('touchcancel', () => (start = null), options);
  destroyRef.onDestroy(() => stop.abort());
}

function scrollsToSides(element: HTMLElement, host: HTMLElement): boolean {
  let current: HTMLElement | null = element;
  while (current && current !== host) {
    if (
      current.scrollWidth > current.clientWidth + 1 &&
      /auto|scroll/.test(getComputedStyle(current).overflowX)
    ) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}
