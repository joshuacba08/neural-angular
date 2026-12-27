import { Directionality, type Direction } from '@angular/cdk/bidi';
import { ElementRef, inject, type Provider } from '@angular/core';

/** Returns the reading direction of an element, from the closest `dir`. */
export function directionOf(element: Element | null | undefined): Direction {
  const view = element?.ownerDocument.defaultView;
  return element && view?.getComputedStyle?.(element).direction === 'rtl'
    ? 'rtl'
    : 'ltr';
}

/** Whether the content of an element reads from right to left. */
export function isRtl(element: Element | null | undefined): boolean {
  return directionOf(element) === 'rtl';
}

/**
 * Returns the key of an event as if the content read from left to right:
 * `ArrowRight` always goes forward and `ArrowLeft` always goes back.
 */
export function logicalKey(
  event: Pick<KeyboardEvent, 'key'>,
  element: Element | null | undefined,
): string {
  const { key } = event;
  if ((key !== 'ArrowLeft' && key !== 'ArrowRight') || !isRtl(element)) {
    return key;
  }
  return key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
}

/** A position in which `start` and `end` are already a side of the screen. */
export type PhysicalPosition<T extends string> =
  T extends `${infer Edge}${'start' | 'end'}`
    ? `${Edge}left` | `${Edge}right`
    : T;

/** Changes `start` and `end` for the side of the screen where the text starts or ends. */
export function physicalPosition<T extends string>(
  position: T,
  direction: Direction,
): PhysicalPosition<T> {
  return position.replace(/(start|end)$/, (side) =>
    (side === 'start') === (direction === 'ltr') ? 'left' : 'right',
  ) as PhysicalPosition<T>;
}

/** Direction of the component when it opens a panel, not when the app started. */
class HostDirectionality extends Directionality {
  private readonly host = inject<ElementRef<Element>>(ElementRef).nativeElement;

  override get value(): Direction {
    return directionOf(this.host);
  }
}

/** Makes the panels of `cdkConnectedOverlay` read like their component. */
export function provideHostDirection(): Provider {
  return {
    provide: Directionality,
    useFactory: () => new HostDirectionality(),
  };
}
