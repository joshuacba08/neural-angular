import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
} from '@angular/core';

/** Focuses the element once it renders in the browser. */
@Directive({
  selector: '[nAutoFocus]',
  standalone: true,
})
export class NAutoFocusDirective {
  /** Enables or disables automatic focus on mount. */
  readonly enabled = input(true, { alias: 'nAutoFocus', transform: booleanAttribute });
  /** Also selects the text when the element is an input. */
  readonly selectOnFocus = input(false, { transform: booleanAttribute });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId) || !this.enabled()) {
        return;
      }

      const host = this.el.nativeElement;
      const focusable =
        host.matches('input, textarea, select, button, a[href], [contenteditable], [tabindex]')
          ? host
          : (host.querySelector<HTMLElement>(
              'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), a[href], [contenteditable], [tabindex]:not([tabindex="-1"])',
            ) ?? host);

      focusable.focus({ preventScroll: false });
      if (
        this.selectOnFocus() &&
        'select' in focusable &&
        typeof (focusable as HTMLInputElement).select === 'function'
      ) {
        (focusable as HTMLInputElement).select();
      }
    });
  }
}
