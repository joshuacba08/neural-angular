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

@Directive({
  selector: '[nAutoFocus]',
  standalone: true,
})
export class NAutoFocusDirective {
  readonly enabled = input(true, { alias: 'nAutoFocus', transform: booleanAttribute });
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
        host.matches('input, textarea, select, button, [tabindex]')
          ? host
          : (host.querySelector<HTMLElement>(
              'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])',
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

export { NAutoFocusDirective as NAutoFocus };
