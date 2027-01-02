import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  NgZone,
  untracked,
} from '@angular/core';
import {
  daysBetween,
  moveEvent,
  type NSchedulerEdge,
  type NSchedulerEvent,
  type NSchedulerShift,
  resizeEvent,
  sameTime,
  toAllDayEvent,
  toTimedEvent,
} from '@neuralangular/angular-scheduler/core';

import {
  type NSchedulerCell,
  type NSchedulerMover,
  NSchedulerStore,
} from '../store/scheduler.store.js';
import { directionOf } from '../utils/direction.js';
import { letterOf } from '../utils/text.js';

/** How far the mouse goes before it moves an event, in pixels. */
const THRESHOLD = 4;
/** How much a finger can shake while it waits, in pixels. */
const TOUCH_SLOP = 10;
/** How long a finger waits on an event to move it, in milliseconds. */
const LONG_PRESS = 400;
/** Size of the border that scrolls the calendar, in pixels. */
const SCROLL_EDGE = 36;
/** How much it scrolls next to the border, in pixels for each millisecond. */
const SCROLL_SPEED = 0.72;
/** What an all-day event lasts when it goes to the hours, in minutes. */
const DEFAULT_DURATION = 60;

interface Gesture {
  event: NSchedulerEvent;
  edge: NSchedulerEdge | null;
  from: NSchedulerCell;
  x: number;
  y: number;
  active: boolean;
  touch: boolean;
  /** Whether it comes from the list of hidden events. */
  carried: boolean;
  end: AbortController;
}

/** What the keyboard did since the event was at `base`. */
interface Steps {
  base: NSchedulerEvent;
  resource: string | null;
  move: NSchedulerShift;
  start: NSchedulerShift;
  end: NSchedulerShift;
}

const NONE: NSchedulerShift = { days: 0, minutes: 0 };
const stepsFrom = (base: NSchedulerEvent, resource: string | null): Steps => ({
  base,
  resource,
  move: NONE,
  start: NONE,
  end: NONE,
});

/** Moves and resizes events, with the mouse, touch and the keyboard. */
@Directive({
  selector: '[nsEditing]',
  host: {
    '[attr.data-editing]': 'store.edit()?.reason',
    '(keydown)': 'onKeydown($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(contextmenu)': 'onContextMenu($event)',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class NSchedulerEditing {
  protected readonly store = inject(NSchedulerStore);
  private readonly grid: HTMLElement = inject(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly zone = inject(NgZone);
  private gesture: Gesture | null = null;
  private steps: Steps | null = null;
  private outside: AbortController | null = null;
  /** The event that has the focus. Its button changes when it goes to another day. */
  private focused: { id: string; element: HTMLElement } | null = null;

  constructor() {
    effect(() => {
      this.store.spans();
      if (this.store.edit() && untracked(() => this.store.checkEdit())) {
        untracked(() => this.endGesture());
        this.stopKeyboard();
      }
      this.store.range();
      afterNextRender(
        { read: () => this.keepFocus() },
        { injector: this.injector },
      );
    });
    afterNextRender(() =>
      this.zone.runOutsideAngular(() => {
        // The browser scrolls unless this listener is there before the touch.
        this.grid.addEventListener(
          'touchmove',
          (event) => {
            if (this.gesture?.active && event.cancelable)
              event.preventDefault();
          },
          { passive: false },
        );
      }),
    );
    const mover: NSchedulerMover = {
      carry: (pointer, id, from) => this.carry(pointer, id, from),
      carryWithKeys: (id, { resource }) => {
        const span = this.store.spanById(id);
        if (!span || !this.store.canEdit(span.event, 'move')) return false;
        this.startKeyboard(span.event, 'move', resource);
        return true;
      },
    };
    this.store.mover = mover;
    inject(DestroyRef).onDestroy(() => {
      // The grid of another view can be there already.
      if (this.store.mover === mover) this.store.mover = null;
      this.endGesture();
      this.stopKeyboard();
      this.store.cancelEdit();
    });
  }

  // ── Mouse and touch ──

  protected onPointerDown(event: PointerEvent): void {
    if (this.gesture) {
      // A second finger is to zoom or scroll.
      this.cancelGesture();
      return;
    }
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLElement>('.ns-event[data-editable]');
    const span = this.store.spanById(button?.dataset['eventId']);
    if (event.button !== 0 || !span) return;
    const edge =
      (target.closest<HTMLElement>('[data-ns-edge]')?.dataset[
        'nsEdge'
      ] as NSchedulerEdge) ?? null;
    const from = this.cellAt(event.clientX, event.clientY);
    if (!from || !this.store.canEdit(span.event, edge ? 'resize' : 'move')) {
      return;
    }

    this.startGesture(event, { event: span.event, edge, from, carried: false });
  }

  /** The mouse or a finger is on an event of the list of hidden events. */
  private carry(pointer: PointerEvent, id: string, from: NSchedulerCell): void {
    if (this.gesture) {
      this.cancelGesture();
      return;
    }
    const span = this.store.spanById(id);
    if (!span || !this.store.canEdit(span.event, 'move')) return;
    this.startGesture(pointer, {
      event: span.event,
      edge: null,
      from,
      carried: true,
    });
  }

  private startGesture(
    { pointerType, clientX: x, clientY: y }: PointerEvent,
    what: Pick<Gesture, 'event' | 'edge' | 'from' | 'carried'>,
  ): void {
    const touch = pointerType === 'touch';
    const end = new AbortController();
    const gesture: Gesture = { ...what, x, y, active: false, touch, end };
    this.gesture = gesture;
    const options = { signal: gesture.end.signal };
    this.zone.runOutsideAngular(() => {
      if (touch) {
        const timer = setTimeout(() => this.activate(gesture), LONG_PRESS);
        gesture.end.signal.addEventListener('abort', () => clearTimeout(timer));
      }
      this.document.addEventListener(
        'pointermove',
        (move) => this.onPointerMove(gesture, move),
        options,
      );
      this.document.addEventListener(
        'pointerup',
        () => this.finishGesture(gesture),
        options,
      );
      this.document.addEventListener(
        'pointercancel',
        () => this.cancelGesture(),
        options,
      );
      this.document.defaultView?.addEventListener(
        'blur',
        () => this.cancelGesture(),
        options,
      );
      this.document.addEventListener(
        'keydown',
        (key) => {
          if (key.key !== 'Escape' || !gesture.active) return;
          key.preventDefault();
          key.stopPropagation();
          this.cancelGesture();
        },
        { ...options, capture: true },
      );
    });
  }

  private onPointerMove(gesture: Gesture, move: PointerEvent): void {
    const { clientX: x, clientY: y } = move;
    if (!gesture.active) {
      const distance = Math.hypot(x - gesture.x, y - gesture.y);
      if (gesture.touch) {
        if (distance > TOUCH_SLOP) this.cancelGesture();
        return;
      }
      if (distance < THRESHOLD) return;
      this.activate(gesture);
    }
    gesture.x = x;
    gesture.y = y;
    this.follow(gesture);
  }

  private activate(gesture: Gesture): void {
    gesture.active = true;
    this.stopKeyboard();
    this.store.startEdit(gesture.event, gesture.edge ? 'resize' : 'move', {
      announce: false,
      resource: gesture.from.resource,
      keepPanel: gesture.carried,
    });
    let last = performance.now();
    const frame = (now: number) => {
      if (gesture.end.signal.aborted) return;
      // The same speed in every screen, without a jump after a pause.
      const step = Math.min(now - last, 100) * SCROLL_SPEED;
      last = now;
      if (this.scrollNearEdge(gesture, step)) this.follow(gesture);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /** Puts the event where the pointer is. */
  private follow(gesture: Gesture): void {
    const to = this.cellAt(gesture.x, gesture.y);
    const next = to && this.eventAt(gesture, to);
    if (next) {
      const { edge, from } = gesture;
      this.store.updateEdit(next, {
        announce: false,
        resource: edge ? from.resource : to.resource,
      });
    }
  }

  private eventAt(
    { event, edge, from }: Gesture,
    to: NSchedulerCell,
  ): NSchedulerEvent | null {
    const step = this.store.stepMinutes();
    const timeline = this.store.layout() === 'timeline';
    const options = {
      timeZone: this.store.timeZone(),
      step,
      acrossDays: timeline,
    };
    const days = daysBetween(from.date, to.date);
    if (from.minutes === null) {
      if (edge) return resizeEvent(event, edge, { days, minutes: 0 }, options);
      return to.minutes !== null && event.allDay
        ? toTimedEvent(
            event,
            to.date,
            Math.floor(to.minutes / step) * step,
            DEFAULT_DURATION,
            options.timeZone,
          )
        : moveEvent(event, { days, minutes: 0 }, options);
    }
    if (to.minutes === null) return edge ? null : toAllDayEvent(event, to.date);
    const distance = to.minutes - from.minutes;
    if (timeline) {
      const near = Math.abs(days * 1440 + distance) < step / 2;
      const shift = near && !event.allDay ? NONE : { days, minutes: distance };
      return edge
        ? resizeEvent(event, edge, shift, options)
        : moveEvent(event, shift, options);
    }
    const minutes = Math.abs(distance) < step / 2 ? 0 : distance;
    return edge
      ? resizeEvent(event, edge, { days: 0, minutes }, options)
      : moveEvent(event, { days, minutes }, options);
  }

  private finishGesture(gesture: Gesture): void {
    gesture.end.abort();
    this.gesture = null;
    if (!gesture.active) return;
    this.ignoreClick({ pressed: false });
    this.zone.run(() => {
      if (gesture.carried) this.store.closePanel();
      if (!this.finish()) this.store.cancelEdit();
    });
  }

  /** Saves the change, or asks which events of the series change. */
  private finish(): boolean {
    const done = this.store.finishEdit();
    if (this.store.edit()?.waiting) {
      afterNextRender(
        {
          read: () =>
            this.store.askScope(
              this.grid.querySelector<HTMLElement>('[data-lead]') ?? this.grid,
            ),
        },
        { injector: this.injector },
      );
    }
    return done;
  }

  private endGesture(): void {
    const gesture = this.gesture;
    gesture?.end.abort();
    this.gesture = null;
    if (gesture?.active && gesture.carried) this.store.closePanel();
  }

  private cancelGesture(): void {
    const gesture = this.gesture;
    this.endGesture();
    if (!gesture?.active) return;
    this.ignoreClick({ pressed: true });
    this.store.cancelEdit();
  }

  /** The click after a drag does not open the event or select a day. */
  private ignoreClick({ pressed }: { pressed: boolean }): void {
    const stop = new AbortController();
    const options = { capture: true, signal: stop.signal };
    const soon = () => setTimeout(() => stop.abort(), 50);
    this.document.addEventListener(
      'click',
      (click) => {
        click.preventDefault();
        click.stopPropagation();
      },
      options,
    );
    for (const type of ['pointerdown', 'keydown']) {
      this.document.addEventListener(type, () => stop.abort(), options);
    }
    // After Escape, the button of the mouse is still down.
    if (pressed) this.document.addEventListener('pointerup', soon, options);
    else soon();
  }

  /** A long press opens a menu in some phones. */
  protected onContextMenu(event: Event): void {
    if (this.gesture?.touch) event.preventDefault();
  }

  /** Finds the cell in a point, also under an event, with the exact minutes. */
  private cellAt(pointerX: number, pointerY: number): NSchedulerCell | null {
    const box = this.grid.getBoundingClientRect();
    const view = this.document.documentElement;
    const between = (value: number, from: number, to: number) =>
      Math.min(Math.max(value, from), to);
    const x = between(
      pointerX,
      Math.max(box.left, 0) + 1,
      Math.min(box.left + this.grid.clientWidth, view.clientWidth) - 1,
    );
    const y = between(
      pointerY,
      Math.max(box.top, 0) + 1,
      Math.min(box.top + this.grid.clientHeight, view.clientHeight) - 1,
    );
    const root = this.grid.getRootNode() as Document | ShadowRoot;
    for (const element of root.elementsFromPoint(x, y)) {
      // What is under the headers is not in sight.
      if (element.matches('.ns-head-cell, .ns-gutter')) return null;
      if (!element.matches('[data-ns-cell]')) continue;
      const { nsCell, nsMinutes, nsResource } = (element as HTMLElement)
        .dataset;
      const resource = nsResource ?? null;
      if (nsMinutes === undefined) {
        return { date: nsCell!, minutes: null, resource };
      }
      const cell = element.getBoundingClientRect();
      const across =
        directionOf(this.grid) === 'rtl' ? cell.right - x : x - cell.left;
      const part =
        this.store.layout() === 'timeline'
          ? between(across / cell.width, 0, 1)
          : between((y - cell.top) / cell.height, 0, 1);
      return {
        date: nsCell!,
        resource,
        minutes: Number(nsMinutes) + part * this.store.slotMinutes(),
      };
    }
    return null;
  }

  /** Returns whether it scrolled. */
  private scrollNearEdge({ x, y }: Gesture, step: number): boolean {
    const speed = (point: number, from: number, to: number) =>
      point < from + SCROLL_EDGE
        ? Math.max(-1, (point - from) / SCROLL_EDGE - 1)
        : point > to - SCROLL_EDGE
          ? Math.min(1, (point - to) / SCROLL_EDGE + 1)
          : 0;
    const scroll = (
      element: Element,
      box: { top: number; bottom: number; left: number; right: number },
    ) => {
      const { scrollLeft, scrollTop } = element;
      element.scrollBy({
        left: speed(x, box.left, box.right) * step,
        top: speed(y, box.top, box.bottom) * step,
        behavior: 'instant',
      });
      return (
        element.scrollLeft !== scrollLeft || element.scrollTop !== scrollTop
      );
    };
    const head = this.grid
      .querySelector('.ns-time__head, .ns-month__head, .ns-timeline__head')
      ?.getBoundingClientRect();
    const box = this.grid.getBoundingClientRect();
    const gutter = this.grid
      .querySelector('.ns-gutter')
      ?.getBoundingClientRect();
    const rtl = directionOf(this.grid) === 'rtl';
    // Over the all-day row, the event stays there.
    const overHead =
      this.store.layout() === 'hours' &&
      head &&
      y > head.top &&
      y < head.bottom;
    const inGrid = scroll(this.grid, {
      top: overHead ? y - SCROLL_EDGE : (head?.bottom ?? box.top),
      bottom: overHead ? y + SCROLL_EDGE : box.bottom,
      left: !rtl && gutter ? gutter.right : box.left,
      right: rtl && gutter ? gutter.left : box.right,
    });
    const page = this.document.scrollingElement;
    return (
      inGrid ||
      (page !== null &&
        scroll(page, {
          top: 0,
          bottom: page.clientHeight,
          left: 0,
          right: page.clientWidth,
        }))
    );
  }

  // ── Keyboard ──

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (this.gesture?.active) return;
    if (!this.steps) {
      if (!event.defaultPrevented) this.startWithKey(event);
      return;
    }
    event.preventDefault();
    switch (event.key) {
      case 'Enter':
        // Holding the key does not save by accident.
        if (!event.repeat && this.finish()) this.stopKeyboard();
        break;
      case 'Escape':
      case 'Tab':
        this.cancelKeyboard();
        break;
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
        this.step(event.key, event.shiftKey);
    }
  }

  private startWithKey(event: KeyboardEvent): void {
    const button = (event.target as HTMLElement).closest<HTMLElement>(
      '.ns-event',
    );
    const span = this.store.spanById(button?.dataset['eventId']);
    if (!span) return;
    const key = letterOf(event);
    const reason = key === 'm' ? 'move' : key === 'r' ? 'resize' : null;
    if (!reason || !this.store.canEdit(span.event, reason)) return;
    event.preventDefault();
    const resource = button?.dataset['resourceId'] ?? null;
    this.startKeyboard(span.event, reason, resource);
  }

  private startKeyboard(
    event: NSchedulerEvent,
    reason: 'move' | 'resize',
    resource: string | null,
  ): void {
    this.store.startEdit(event, reason, { announce: true, resource });
    this.steps = stepsFrom(event, resource);
    this.outside = new AbortController();
    this.document.addEventListener('pointerdown', () => this.cancelKeyboard(), {
      capture: true,
      signal: this.outside.signal,
    });
  }

  private step(key: string, shift: boolean): void {
    const preview = this.store.preview();
    if (!preview || !this.steps) return;
    const { next, reason, span } = preview;
    const edge = reason === 'move' ? 'move' : shift ? 'start' : 'end';
    const day = edge === 'end' ? span.lastDate : span.startDate;
    const step = this.store.stepMinutes();
    const timeZone = this.store.timeZone();
    const layout = this.store.layout();
    const hours = layout === 'hours';
    let steps = this.steps;
    let { resource } = steps;
    const add = (days: number, minutes: number) => {
      const shift = steps[edge];
      steps = {
        ...steps,
        [edge]: { days: shift.days + days, minutes: shift.minutes + minutes },
      };
    };

    const forward =
      directionOf(this.grid) === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const ahead = key === forward ? 1 : -1;

    if (layout === 'timeline') {
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        const row = this.store.neighborResource(
          resource,
          key === 'ArrowDown' ? 1 : -1,
          { assignable: true },
        );
        if (edge !== 'move' || !row) return;
        resource = row.id;
      } else if (next.allDay || !this.store.hasHours()) {
        add(daysBetween(day, this.store.neighborDay(day, ahead)), 0);
      } else if (edge !== 'move') {
        add(0, step * ahead);
      } else {
        // After the last hour comes the first one of the next day.
        const slots = this.store.slots();
        const first = slots[0]!;
        const last = Math.min(1440, slots.at(-1)! + this.store.slotMinutes());
        const from = span.startMinutes;
        const to = Math.round((from + step * ahead) / step) * step;
        if (to >= first && to < last) add(0, to - from);
        else {
          const date = this.store.neighborDay(day, ahead);
          const time =
            ahead === 1
              ? Math.ceil(first / step) * step
              : (Math.ceil(last / step) - 1) * step;
          add(daysBetween(day, date), time - from);
        }
      }
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      // The days of an event with hours change only when it moves.
      if (edge !== 'move' && hours && !span.wholeDays) return;
      if (edge === 'move') {
        const cell = { date: day, minutes: null, resource };
        const to = this.store.neighborCell(cell, ahead);
        resource = to.resource;
        add(daysBetween(day, to.date), 0);
      } else {
        add(daysBetween(day, this.store.neighborDay(day, ahead)), 0);
      }
    } else {
      const direction = key === 'ArrowDown' ? 1 : -1;
      const slots = this.store.slots();
      if (!hours) {
        add(7 * direction, 0);
      } else if (next.allDay) {
        // Like the cells: the hours are under the all-day row.
        if (edge !== 'move' || direction === -1) return;
        const minutes = this.store.firstSlotToShow();
        steps = stepsFrom(
          toTimedEvent(next, day, minutes, DEFAULT_DURATION, timeZone),
          resource,
        );
      } else if (span.wholeDays) {
        return;
      } else if (edge === 'move') {
        const last = slots.at(-1)! + this.store.slotMinutes();
        if (direction === -1 && span.startMinutes <= slots[0]!) {
          steps = stepsFrom(toAllDayEvent(next, day), resource);
        } else if (direction === 1 && span.startMinutes + step >= last) {
          return;
        } else {
          add(0, step * direction);
        }
      } else {
        add(0, step * direction);
      }
    }

    steps = { ...steps, resource };
    const options = { timeZone, step, acrossDays: layout === 'timeline' };
    const result =
      reason === 'move'
        ? moveEvent(steps.base, steps.move, options)
        : resizeEvent(
            resizeEvent(steps.base, 'start', steps.start, options),
            'end',
            steps.end,
            options,
          );
    // At a limit, more steps do not count.
    if (sameTime(result, next) && resource === this.steps.resource) return;
    this.steps = steps;
    this.store.updateEdit(result, { announce: true, resource });
    const shown = this.store.preview()!.span;
    this.store.reveal(edge === 'end' ? shown.lastDate : shown.startDate);
    afterNextRender(
      {
        read: () =>
          [...this.grid.querySelectorAll('[data-lead]')]
            .at(edge === 'end' ? -1 : 0)
            ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
      },
      { injector: this.injector },
    );
  }

  private cancelKeyboard(): void {
    const event = this.store.edit()?.event;
    this.stopKeyboard();
    this.store.cancelEdit();
    // The arrows can show another month.
    const span = this.store.spanById(event?.id);
    if (span) this.store.reveal(span.startDate);
  }

  private stopKeyboard(): void {
    this.steps = null;
    this.outside?.abort();
    this.outside = null;
  }

  // ── Focus ──

  protected onFocusIn(event: FocusEvent): void {
    const target = event.target as HTMLElement;
    // An event of the list of a day moves from the button of that list.
    const element =
      target.closest<HTMLElement>('.ns-event') ?? (this.steps ? target : null);
    const id = element?.dataset['eventId'] ?? this.store.edit()?.event.id;
    this.focused = element && id !== undefined ? { id, element } : null;
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (!to || this.grid.contains(to)) return;
    this.focused = null;
    if (this.steps) this.cancelKeyboard();
  }

  /** Gives the focus back when the button of the event is another one. */
  private keepFocus(): void {
    const { activeElement, body } = this.document;
    if (
      !this.focused ||
      this.focused.element.isConnected ||
      (activeElement && activeElement !== body)
    ) {
      return;
    }
    const { id } = this.focused;
    const resource = this.store.cursor().resource ?? undefined;
    const buttons = [
      ...this.grid.querySelectorAll<HTMLElement>('[data-event-id]'),
    ].filter(({ dataset }) => dataset['eventId'] === id);
    const button =
      buttons.find(({ dataset }) => dataset['resourceId'] === resource) ??
      buttons[0] ??
      this.grid.querySelector<HTMLElement>('[data-lead]') ??
      this.grid.querySelector<HTMLElement>('[data-ns-cell][tabindex="0"]');
    button?.focus({ preventScroll: true });
  }
}
