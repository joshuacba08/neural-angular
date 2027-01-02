/** Moves the focus to the canvas that contains `element`. */
export function focusCanvas(element: Element): void {
  element.closest<HTMLElement>('.nf-flow')?.focus({ preventScroll: true });
}

/**
 * Gives the focus to the button of a click. Safari does not do it, and the next
 * key would go to the canvas.
 */
export function focusClicked(event: Event): void {
  const button = (event.target as Element).closest<HTMLElement>('button');
  if (button && button !== button.ownerDocument.activeElement) {
    button.focus({ preventScroll: true });
  }
}

/** Moves the focus through the controls of a toolbar with the arrow keys. */
export function moveToolbarFocus(event: KeyboardEvent): void {
  const target = event.target as HTMLElement;
  const isText = target.matches(
    'input:not([type="color"], [type="checkbox"], [type="button"]), textarea, select',
  );
  if (event.defaultPrevented || isText) {
    return;
  }
  const controls = [
    ...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])',
    ),
  ];
  const index = controls.indexOf(target);
  const next = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    Home: 0,
    End: controls.length - 1,
  }[event.key];
  if (index < 0 || next === undefined) {
    return;
  }
  event.preventDefault();
  controls[(next + controls.length) % controls.length].focus();
}
