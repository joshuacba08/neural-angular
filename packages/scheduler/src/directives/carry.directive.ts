import {
  afterNextRender,
  Directive,
  ElementRef,
  inject,
  input,
  NgZone,
} from '@angular/core';

import {
  type NSchedulerCell,
  NSchedulerStore,
} from '../store/scheduler.store.js';
import { letterOf } from '../utils/text.js';

/** Moves the events of a list to the grid, which is under the list. */
@Directive({
  selector: '[nsCarry]',
  host: {
    '(pointerdown)': 'onPointerDown($event)',
    '(keydown)': 'onKeydown($event)',
    '(contextmenu)': 'onContextMenu($event)',
  },
})
export class NSchedulerCarry {
  private readonly store = inject(NSchedulerStore);
  private readonly list: HTMLElement = inject(ElementRef).nativeElement;

  /** The day of the list, or `null` if its events stay there. */
  readonly cell = input.required<NSchedulerCell | null>({ alias: 'nsCarry' });

  constructor() {
    const zone = inject(NgZone);
    afterNextRender(() =>
      zone.runOutsideAngular(() => {
        // The browser scrolls unless this listener is there before the touch.
        this.list.addEventListener(
          'touchmove',
          (event) => {
            if (this.store.edit() && event.cancelable) event.preventDefault();
          },
          { passive: false },
        );
      }),
    );
  }

  protected onPointerDown(event: PointerEvent): void {
    const cell = this.cell();
    const id = this.idOf(event);
    if (cell && id && event.button === 0) {
      this.store.mover?.carry(event, id, cell);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const cell = this.cell();
    const id = this.idOf(event);
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!cell || !id || event.defaultPrevented || letterOf(event) !== 'm') {
      return;
    }
    if (this.store.mover?.carryWithKeys(id, cell)) event.preventDefault();
  }

  /** A long press opens a menu in some phones. */
  protected onContextMenu(event: Event): void {
    if (this.store.edit()) event.preventDefault();
  }

  private idOf({ target }: Event): string | undefined {
    return (target as HTMLElement).closest<HTMLElement>(
      '.ns-event[data-editable]',
    )?.dataset['eventId'];
  }
}
