import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  untracked,
} from '@angular/core';
import { addDays, startOfWeek } from '@neuralangular/angular-scheduler/core';

import {
  type NSchedulerCell,
  NSchedulerStore,
} from '../store/scheduler.store.js';
import { directionOf } from '../utils/direction.js';
import { NSchedulerEditing } from './editing.directive.js';

/** Moves the focus and selects cells, with the keyboard, the mouse and touch. */
@Directive({
  selector: '[nsGrid]',
  hostDirectives: [NSchedulerEditing],
  host: {
    role: 'grid',
    // Firefox adds a tab stop to what scrolls. The cells already have one.
    tabindex: '-1',
    '[attr.data-selecting]': "dragging() ? '' : null",
    '[attr.aria-label]': 'store.title()',
    '[attr.aria-multiselectable]':
      "store.selectionMode() === 'range' || store.selectionMode() === 'multiple' ? true : null",
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocus($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(click)': 'onClick($event)',
    '(contextmenu)': 'onContextMenu($event)',
    '(scroll)': 'store.hideHover()',
  },
})
export class NSchedulerGrid {
  protected readonly store = inject(NSchedulerStore);
  private readonly grid: HTMLElement = inject(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  protected readonly dragging = signal(false);
  private drag: AbortController | null = null;
  /** The pointer already selected, so the click that follows does nothing. */
  private handled = false;

  constructor() {
    let seen = untracked(this.store.focusRequest);
    effect(() => {
      const request = this.store.focusRequest();
      if (request === seen) return;
      seen = request;
      afterNextRender(
        {
          read: () =>
            this.grid
              .querySelector<HTMLElement>('[data-ns-cell][tabindex="0"]')
              ?.focus(),
        },
        { injector: this.injector },
      );
    });
    inject(DestroyRef).onDestroy(() => this.drag?.abort());
  }

  protected onKeydown(event: KeyboardEvent): void {
    // The event that moves already used the key.
    if (event.defaultPrevented) return;
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === 'a' &&
      this.store.selectsEvents()
    ) {
      event.preventDefault();
      this.store.selectAllEvents();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    if (!readCell(target)) {
      // From an event, Escape goes back to the cell of its day.
      if (event.key === 'Escape' && target.closest('.ns-event, .ns-more')) {
        event.preventDefault();
        this.store.focusCell(this.store.cursor());
      }
      return;
    }

    // The focus moves after the next render, and another key can come before.
    const cell = this.store.cursor();
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.store.commit(cell, event.target as HTMLElement);
      return;
    }
    if (event.key === 'Escape') {
      const cleared = [
        this.store.clearSelection(),
        this.store.clearSelectedEvents(),
      ];
      if (cleared.includes(true)) event.preventDefault();
      return;
    }
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      this.store.shiftFocus(event.key === 'PageDown' ? 1 : -1);
      return;
    }

    const extend = event.shiftKey && this.store.selectionMode() === 'range';
    const next = this.target(event.key, cell, extend);
    if (!next) return;
    event.preventDefault();
    if (extend) {
      // Whole days and hours do not go in the same selection.
      if ((next.minutes === null) !== (cell.minutes === null)) return;
      this.store.extendTo(next);
    } else {
      this.store.cancelDraft();
    }
    this.store.focusCell(next);
  }

  private target(
    key: string,
    cell: NSchedulerCell,
    extend: boolean,
  ): NSchedulerCell | null {
    const { date, minutes, resource } = cell;
    const layout = this.store.layout();
    const forward =
      directionOf(this.grid) === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    switch (key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const step = key === forward ? 1 : -1;
        if (layout === 'timeline') return this.store.neighborSlot(cell, step);
        // A selection stays in its resource.
        return extend
          ? { ...cell, date: this.store.neighborDay(date, step) }
          : this.store.neighborCell(cell, step);
      }
      case 'ArrowUp':
      case 'ArrowDown': {
        const step = key === 'ArrowDown' ? 1 : -1;
        if (layout === 'timeline') {
          const row = this.store.neighborResource(resource, step, {
            assignable: false,
          });
          return row && !extend ? { ...cell, resource: row.id } : null;
        }
        if (layout === 'weeks' || layout === 'months') {
          return { ...cell, date: addDays(date, 7 * step) };
        }
        const slots = this.store.slots();
        const index = (minutes === null ? -1 : slots.indexOf(minutes)) + step;
        if (index < -1 || index >= slots.length) return null;
        return { ...cell, minutes: slots[index] ?? null };
      }
      case 'Home':
      case 'End': {
        const week = startOfWeek(date, this.store.firstDayOfWeek());
        const days = this.store
          .range()
          .days.filter(
            (day) =>
              (layout !== 'weeks' && layout !== 'months') ||
              (day >= week && day < addDays(week, 7)),
          );
        const end = key === 'Home' ? 0 : -1;
        return {
          ...cell,
          date: days.at(end)!,
          minutes:
            layout === 'timeline' && minutes !== null
              ? this.store.slots().at(end)!
              : minutes,
        };
      }
      default:
        return null;
    }
  }

  /** Keeps the place of the keyboard after the focus goes in by other means. */
  protected onFocus(event: FocusEvent): void {
    const cell = readCell(event.target as HTMLElement);
    if (cell) this.moveCursor(cell);
  }

  protected onPointerDown(event: PointerEvent): void {
    this.handled = false;
    // Touch scrolls the calendar. A tap selects, in the click.
    if (event.button !== 0 || event.pointerType === 'touch') return;
    const first = cellUnder(event.target);
    if (!first || this.store.selectionMode() === 'none') return;

    if (event.shiftKey && this.store.selectionMode() === 'range') {
      this.store.extendTo(first);
    } else {
      this.store.draftTo(first, { restart: true });
    }
    const origin = cellElement(event.target)!;
    this.dragging.set(true);
    this.drag?.abort();
    const drag = (this.drag = new AbortController());
    const options = { signal: drag.signal };
    const finish = () => {
      drag.abort();
      this.dragging.set(false);
    };
    this.document.addEventListener(
      'pointermove',
      (move) => {
        const cell = cellUnder(move.target);
        if (cell && this.grid.contains(move.target as Node)) {
          this.store.draftTo(cell, { restart: false });
        }
      },
      options,
    );
    this.document.addEventListener(
      'pointerup',
      () => {
        finish();
        this.handled = true;
        this.store.commit(first, origin);
      },
      options,
    );
    this.document.addEventListener(
      'pointercancel',
      () => {
        finish();
        this.store.cancelDraft();
      },
      options,
    );
  }

  protected onClick(event: MouseEvent): void {
    const handled = this.handled;
    this.handled = false;
    const cell = cellUnder(event.target);
    if (!cell) return;
    this.moveCursor(cell);
    if (!handled) this.store.commit(cell, cellElement(event.target)!);
  }

  protected onContextMenu(event: MouseEvent): void {
    if (event.defaultPrevented) return;
    const cell = cellUnder(event.target);
    if (!cell) return;
    const element = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-ns-cell]',
    )!;
    const byPointer =
      event.button === 2 || (event as PointerEvent).pointerType === 'touch';
    const opened = this.store.openRangeMenu(cell, {
      origin: element,
      at: byPointer ? { x: event.clientX, y: event.clientY } : null,
    });
    if (!opened) return;
    event.preventDefault();
    this.moveCursor(cell);
  }

  private moveCursor(cell: NSchedulerCell): void {
    if (!this.store.isCursor(cell)) this.store.cursor.set(cell);
  }
}

/** Reads the cell of an element, if it is one. */
function readCell(element: HTMLElement): NSchedulerCell | null {
  const date = element.dataset['nsCell'];
  if (!date) return null;
  const minutes = element.dataset['nsMinutes'];
  return {
    date,
    minutes: minutes === undefined ? null : Number(minutes),
    resource: element.dataset['nsResource'] ?? null,
  };
}

/** Finds the cell around a point, unless the point is on an event. */
function cellUnder(target: EventTarget | null): NSchedulerCell | null {
  const element = target as HTMLElement | null;
  if (!element?.closest || element.closest('button')) return null;
  const cell = cellElement(target);
  return cell && readCell(cell);
}

function cellElement(target: EventTarget | null): HTMLElement | null {
  return (target as HTMLElement).closest<HTMLElement>('[data-ns-cell]');
}
