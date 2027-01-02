import { Directionality, type Direction } from '@angular/cdk/bidi';
import { ElementRef, inject, type Provider } from '@angular/core';

/** Returns the reading direction of an element, from the closest `dir`. */
export function directionOf(element: Element): Direction {
  const view = element.ownerDocument.defaultView;
  return view?.getComputedStyle?.(element).direction === 'rtl' ? 'rtl' : 'ltr';
}

/** Direction of the scheduler when it opens a panel, not when the app started. */
class HostDirectionality extends Directionality {
  private readonly host = inject<ElementRef<Element>>(ElementRef).nativeElement;

  override get value(): Direction {
    return directionOf(this.host);
  }
}

/** Makes the panels read like their scheduler. */
export function provideHostDirection(): Provider {
  return {
    provide: Directionality,
    useFactory: () => new HostDirectionality(),
  };
}
