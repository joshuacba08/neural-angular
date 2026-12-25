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

/** Keeps keyboard focus inside the element. */
@Directive({
  selector: '[nFocusTrap]',
  standalone: true,
})
export class NFocusTrapDirective implements OnDestroy {
  /** Activates or releases Tab/Shift+Tab focus containment. */
  readonly enabled = input(true, { alias: 'nFocusTrap', transform: booleanAttribute });
  /** Automatically focuses the first focusable descendant when activated. */
  readonly autoFocus = input(true, { alias: 'nFocusTrapAutoFocus', transform: booleanAttribute });

  /** Returns the focus to where it was when the trap is released. */
  readonly restore = input(true, {
    alias: 'nFocusTrapRestore',
    transform: booleanAttribute,
  });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focusTrapFactory = inject(FocusTrapFactory);
  private readonly platformId = inject(PLATFORM_ID);
  private trap: FocusTrap | undefined;
  private previous: HTMLElement | null = null;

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
        const host = this.el.nativeElement;
        const focused = host.ownerDocument.activeElement as HTMLElement | null;
        this.previous = host.contains(focused) ? null : focused;
        if (this.autoFocus()) {
          this.trap.focusInitialElementWhenReady();
        }
      } else if (this.trap) {
        this.trap.enabled = false;
        this.returnFocus();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.trap?.enabled) {
      this.returnFocus();
    }
    this.trap?.destroy();
    this.trap = undefined;
  }

  /** Leaves the focus alone when the user already moved it somewhere else. */
  private returnFocus(): void {
    const host = this.el.nativeElement;
    const { activeElement, body } = host.ownerDocument;
    if (
      this.restore() &&
      (host.contains(activeElement) || !activeElement || activeElement === body)
    ) {
      this.previous?.focus({ preventScroll: true });
    }
    this.previous = null;
  }
}
