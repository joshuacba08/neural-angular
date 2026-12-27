import {
  afterNextRender,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { isRtl } from '../overlay/direction.js';

/** Space to keep between a panel and the edge of the screen, in pixels. */
const EDGE = 8;

/**
 * Keeps the panel of a submenu on the screen. A panel beside its entry moves to
 * the other side when it does not fit. Otherwise the panel slides back in.
 */
@Directive({ selector: '[nMenuFlyout]', standalone: true })
export class MenuFlyout {
  /** Where the styles of the panel place it from its entry. */
  readonly side = input.required<'beside' | 'below'>({ alias: 'nMenuFlyout' });

  private readonly panel =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => this.place());
  }

  private place(): void {
    const { panel } = this;
    const entry = panel.offsetParent as HTMLElement | null;
    if (!entry) return;

    // Offsets ignore the scale of the opening animation, unlike the box.
    const origin = entry.getBoundingClientRect();
    const { clientWidth, clientHeight } = panel.ownerDocument.documentElement;
    const left = origin.left + panel.offsetLeft;
    const top = origin.top + panel.offsetTop;
    const rtl = isRtl(panel);
    const width = panel.offsetWidth;
    const freeLeft = left - EDGE;
    const freeRight = clientWidth - EDGE - (left + width);
    // Space at the side where the panel grows, and at the side where it starts.
    const [freeEnd, freeStart] = rtl
      ? [freeLeft, freeRight]
      : [freeRight, freeLeft];
    const overflowY = top + panel.offsetHeight - (clientHeight - EDGE);

    if (freeEnd < 0) {
      const gap = rtl
        ? -(panel.offsetLeft + width)
        : panel.offsetLeft - entry.offsetWidth;
      const otherSide = rtl
        ? clientWidth - EDGE - origin.right
        : origin.left - EDGE;
      if (this.side() === 'beside' && otherSide >= gap + width) {
        panel.style.insetInlineStart = 'auto';
        panel.style.insetInlineEnd = `calc(100% + ${gap}px)`;
      } else {
        panel.style.marginInlineStart = `${-Math.min(-freeEnd, Math.max(0, freeStart))}px`;
      }
    }
    if (this.side() === 'beside' && overflowY > 0) {
      panel.style.marginTop = `${-Math.min(overflowY, Math.max(0, top - EDGE))}px`;
    }
  }
}
