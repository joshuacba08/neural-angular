import {
  afterNextRender,
  afterRenderEffect,
  ElementRef,
  inject,
  Injector,
  type Signal,
} from '@angular/core';

/**
 * Moves the focus to the title when `step` changes, so that people with a
 * keyboard or a screen reader notice it. The title needs `tabindex="-1"`.
 */
export function injectStepFocus(step: Signal<unknown>) {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  let first = true;

  afterRenderEffect(() => {
    step();
    if (!first) host.querySelector('h1')?.focus();
    first = false;
  });

  return {
    /** Goes to the first field with an error, once the error is on the page. */
    firstError() {
      afterNextRender(
        () =>
          host.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        { injector },
      );
    },
  };
}
