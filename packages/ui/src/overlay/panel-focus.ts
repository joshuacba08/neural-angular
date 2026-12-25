import { type ElementRef, effect, type Signal, untracked } from '@angular/core';
import type { CdkTrapFocus, FocusTrap } from '@angular/cdk/a11y';

/**
 * Moves the focus into a panel: to its first control, or to the panel itself
 * when it only has text, so that the keyboard does not stay on the page behind.
 */
export function focusPanel(
  trap: FocusTrap,
  getPanel: () => HTMLElement | null,
): void {
  void trap.focusInitialElementWhenReady().then((focused) => {
    const panel = focused ? null : getPanel();
    if (!panel?.closest('.n-overlay-leaving')) panel?.focus();
  });
}

/** Calls `focusPanel` each time a panel with `cdkTrapFocus` opens. */
export function focusPanelOnOpen(
  trap: Signal<CdkTrapFocus | undefined>,
  panel: Signal<ElementRef<HTMLElement> | undefined>,
  modal: () => boolean = () => true,
): void {
  effect(() => {
    const focusTrap = trap()?.focusTrap;
    const element = panel()?.nativeElement;
    if (focusTrap && element && untracked(modal)) {
      focusPanel(focusTrap, () => element);
    }
  });
}

/** Makes the focus start in the button inside `host`, such as an `n-button`. */
export function startFocusIn(
  host: Signal<ElementRef<HTMLElement> | undefined>,
): void {
  effect(() => {
    host()
      ?.nativeElement.querySelector('button')
      ?.setAttribute('cdkFocusInitial', '');
  });
}
