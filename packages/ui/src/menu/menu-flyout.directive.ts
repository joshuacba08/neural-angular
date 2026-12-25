import {
  afterNextRender,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';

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
    const overflowX = left + panel.offsetWidth - (clientWidth - EDGE);
    const overflowY = top + panel.offsetHeight - (clientHeight - EDGE);

    if (overflowX > 0) {
      const gap = panel.offsetLeft - entry.offsetWidth;
      if (
        this.side() === 'beside' &&
        origin.left - gap - panel.offsetWidth >= EDGE
      ) {
        panel.style.left = 'auto';
        panel.style.right = `calc(100% + ${gap}px)`;
      } else {
        panel.style.marginLeft = `${-Math.min(overflowX, Math.max(0, left - EDGE))}px`;
      }
    }
    if (this.side() === 'beside' && overflowY > 0) {
      panel.style.marginTop = `${-Math.min(overflowY, Math.max(0, top - EDGE))}px`;
    }
  }
}
