import {
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  Renderer2,
} from '@angular/core';

import type { NBadgeVariant } from './badge.types.js';

/** Adds a notification badge to the corner of the element. */
@Directive({
  selector: '[nBadge]',
  standalone: true,
  host: { class: 'n-badge-host' },
})
export class NBadgeDirective implements OnDestroy {
  private readonly el = inject(ElementRef);
  private readonly renderer = inject(Renderer2);

  /**
   * Badge text. `true` shows a dot; `0`, `false`, empty and nullish values hide
   * the badge.
   */
  readonly badgeValue = input<string | number | boolean | null | undefined>(undefined, { alias: 'nBadge' });
  /** Color of the badge. */
  readonly badgeVariant = input<NBadgeVariant>('danger', { alias: 'nBadgeVariant' });

  /** Largest number to show: with `99`, higher ones read "99+". */
  readonly max = input(0, { alias: 'nBadgeMax', transform: numberAttribute });
  /**
   * Text that screen readers say for the badge, such as "3 unread messages".
   * A dot says nothing without it.
   */
  readonly label = input('', { alias: 'nBadgeLabel' });

  private badgeElement: HTMLElement | null = null;

  constructor() {
    effect(() => {
      this.updateBadge(this.badgeValue(), this.badgeVariant());
      this.updateLabel(this.badgeValue(), this.label());
    });
  }

  ngOnDestroy(): void {
    this.removeBadge();
  }

  private updateBadge(value: string | number | boolean | null | undefined, variant: NBadgeVariant): void {
    if (value === null || value === undefined || value === false || value === 0 || value === '0' || value === '') {
      this.removeBadge();
      return;
    }

    if (!this.badgeElement) {
      const host = this.el.nativeElement as HTMLElement;
      // The server already drew the badge, and hydration keeps its HTML.
      const drawn = Array.from(host.children).find((child) =>
        child.classList.contains('n-badge-notification'),
      );
      if (drawn) {
        this.badgeElement = drawn as HTMLElement;
      } else {
        this.badgeElement = this.renderer.createElement('span');
        this.renderer.appendChild(host, this.badgeElement);
      }
    }

    this.renderer.setAttribute(this.badgeElement, 'class', 'n-badge-notification');

    if (value === true) {
      this.renderer.addClass(this.badgeElement, 'n-badge-notification--dot');
      this.badgeElement!.textContent = '';
    } else {
      this.renderer.removeClass(this.badgeElement, 'n-badge-notification--dot');
      const max = this.max();
      this.badgeElement!.textContent =
        max > 0 && Number(value) > max ? `${max}+` : String(value);
    }

    this.renderer.addClass(this.badgeElement, `n-badge-notification--${variant}`);
  }

  private updateLabel(
    value: string | number | boolean | null | undefined,
    label: string,
  ): void {
    const badge = this.badgeElement;
    if (!badge) {
      return;
    }
    const attributes = {
      role: label ? 'img' : null,
      'aria-label': label || null,
      'aria-hidden': !label && value === true ? 'true' : null,
    };
    for (const [name, text] of Object.entries(attributes)) {
      if (text === null) {
        this.renderer.removeAttribute(badge, name);
      } else {
        this.renderer.setAttribute(badge, name, text);
      }
    }
  }

  private removeBadge(): void {
    if (this.badgeElement) {
      this.renderer.removeChild(this.el.nativeElement, this.badgeElement);
      this.badgeElement = null;
    }
  }
}
