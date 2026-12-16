import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  PLATFORM_ID,
} from '@angular/core';
import { FocusTrapFactory, type FocusTrap } from '@angular/cdk/a11y';

@Directive({
  selector: '[nFocusTrap]',
  standalone: true,
})
export class NFocusTrapDirective implements OnDestroy {
  readonly enabled = input(true, { alias: 'nFocusTrap', transform: booleanAttribute });
  readonly autoFocus = input(true, { alias: 'nFocusTrapAutoFocus', transform: booleanAttribute });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focusTrapFactory = inject(FocusTrapFactory);
  private readonly platformId = inject(PLATFORM_ID);
  private trap: FocusTrap | undefined;

  constructor() {
    effect(() => {
      const active = this.enabled();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      if (active) {
        if (!this.trap) {
          this.trap = this.focusTrapFactory.create(this.el.nativeElement);
        }
        this.trap.enabled = true;
        if (this.autoFocus()) {
          this.trap.focusInitialElementWhenReady();
        }
      } else if (this.trap) {
        this.trap.enabled = false;
      }
    });
  }

  ngOnDestroy(): void {
    this.trap?.destroy();
    this.trap = undefined;
  }
}

export { NFocusTrapDirective as NFocusTrap };
