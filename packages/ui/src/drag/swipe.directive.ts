import { Directive, ElementRef, inject, input, output } from '@angular/core';

import { keepTouch, scrollsInside } from './keep-touch.js';
import { isRtl } from '../overlay/direction.js';

/** Shortest drag that counts as a swipe, in pixels. */
const SWIPE_DISTANCE = 40;

/** Content that keeps its own sideways gestures. */
const OWN_GESTURES =
  'input, textarea, select, [contenteditable="true"], [role="slider"], [role="separator"]';

/**
 * Reports sideways swipes. The page still scrolls up and down over the element,
 * which needs `touch-action: pan-y`.
 */
@Directive({
  selector: '[nSwipe]',
  standalone: true,
  host: {
    '(pointerdown)': 'onPointerDown($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'start = null',
    '(touchmove)': 'onTouchMove($event)',
  },
})
export class Swipe {
  /** Whether swipes are reported. */
  readonly enabled = input(true, { alias: 'nSwipe' });
  /**
   * Emits `1` for a swipe to the next item, or `-1` for the previous one. From
   * left to right, the next item comes with a swipe to the left.
   */
  readonly swiped = output<1 | -1>();

  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected start: { x: number; y: number } | null = null;

  protected onPointerDown(event: PointerEvent): void {
    const target = event.target as Element;
    this.start =
      this.enabled() &&
      event.isPrimary &&
      event.button === 0 &&
      !target.closest(OWN_GESTURES) &&
      !scrollsInside(target, this.host)
        ? { x: event.clientX, y: event.clientY }
        : null;
  }

  protected onTouchMove(event: TouchEvent): void {
    if (!this.start) return;
    const { clientX, clientY } = event.touches[0];
    const dx = Math.abs(clientX - this.start.x);
    if (dx > Math.abs(clientY - this.start.y)) keepTouch(event);
  }

  protected onPointerUp(event: PointerEvent): void {
    const start = this.start;
    this.start = null;
    if (!start) return;

    const dx = event.clientX - start.x;
    const selectsText =
      event.pointerType === 'mouse' &&
      this.host.ownerDocument.getSelection()?.isCollapsed === false;
    if (
      Math.abs(dx) <= SWIPE_DISTANCE ||
      Math.abs(dx) <= Math.abs(event.clientY - start.y) ||
      selectsText
    ) {
      return;
    }
    this.skipClick();
    this.swiped.emit(dx < 0 !== isRtl(this.host) ? 1 : -1);
  }

  /** A mouse that swipes over a link or a button does not press it. */
  private skipClick(): void {
    const skip = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    this.host.addEventListener('click', skip, { capture: true, once: true });
    setTimeout(() =>
      this.host.removeEventListener('click', skip, { capture: true }),
    );
  }
}
