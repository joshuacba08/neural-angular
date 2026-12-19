/**
 * Tells the browser that a component handles the current touch. Call it on
 * `touchmove` while dragging. With only `touch-action: none` the browser takes a
 * quick drag for a scroll with momentum, and uses the next tap, anywhere on the
 * page, to stop it instead of as a click.
 */
export function keepTouch(event: TouchEvent): void {
  if (event.cancelable) event.preventDefault();
}

/** Whether a finger on `target` can scroll something between it and `root`. */
export function scrollsInside(target: Element | null, root: Element): boolean {
  const view = root.ownerDocument.defaultView;
  for (let el = target; view && el && el !== root; el = el.parentElement) {
    const { overflowX, overflowY } = view.getComputedStyle(el);
    if (
      (/auto|scroll/.test(overflowY) && el.scrollHeight > el.clientHeight) ||
      (/auto|scroll/.test(overflowX) && el.scrollWidth > el.clientWidth)
    ) {
      return true;
    }
  }
  return false;
}
