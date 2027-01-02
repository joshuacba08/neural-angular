import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
} from '@angular/core';
import {
  addDays,
  addMonths,
  type NCalendarDate,
  startOfMonth,
  startOfWeek,
} from '@neuralangular/angular-scheduler/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { directionOf } from '../utils/direction.js';

/** A small month. It shows the days of the view, and a day changes the date. */
@Component({
  selector: 'n-scheduler-navigator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ns-navigator',
    'data-slot': 'scheduler-navigator',
    role: 'group',
    '[attr.aria-label]': 't.navigator',
  },
  template: `
    <div class="ns-navigator__head">
      <span class="ns-navigator__title" aria-live="polite">{{
        store.format().month(focused())
      }}</span>
      <button
        type="button"
        class="ns-button ns-button--icon"
        [attr.aria-label]="t.previous.month"
        (click)="shift(-1)"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M10 3.5 5.5 8l4.5 4.5" />
        </svg>
      </button>
      <button
        type="button"
        class="ns-button ns-button--icon"
        [attr.aria-label]="t.next.month"
        (click)="shift(1)"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M6 3.5 10.5 8 6 12.5" />
        </svg>
      </button>
    </div>
    <div
      role="grid"
      [attr.aria-label]="store.format().month(focused())"
      (keydown)="onKeydown($event)"
    >
      <div role="row" class="ns-navigator__row">
        @for (day of weeks()[0]!.days; track day.date) {
          <span
            role="columnheader"
            class="ns-navigator__weekday"
            [attr.aria-label]="store.format().weekdayLong(day.date)"
            >{{ store.format().weekdayNarrow(day.date) }}</span
          >
        }
      </div>
      @for (week of weeks(); track week.key) {
        <div role="row" class="ns-navigator__row">
          @for (day of week.days; track day.date) {
            <span
              role="gridcell"
              class="ns-navigator__cell"
              [attr.data-shown]="day.shown ? '' : null"
              [attr.aria-selected]="day.selected"
            >
              <button
                type="button"
                class="ns-navigator__day"
                [attr.data-date]="day.date"
                [attr.data-outside]="day.outside ? '' : null"
                [attr.data-today]="day.today ? '' : null"
                [attr.data-selected]="day.selected ? '' : null"
                [attr.aria-current]="day.today ? 'date' : null"
                [attr.aria-label]="store.format().fullDate(day.date)"
                [attr.tabindex]="day.date === focused() ? 0 : -1"
                (click)="choose(day.date)"
              >
                {{ store.format().dayNumber(day.date) }}
              </button>
            </span>
          }
        </div>
      }
    </div>
  `,
})
export class NSchedulerNavigator {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** The day that the keyboard is on. Its month is the one that shows. */
  protected readonly focused = linkedSignal<NCalendarDate>(() =>
    this.store.date(),
  );

  protected readonly weeks = computed(() => {
    const focused = this.focused();
    const month = focused.slice(0, 7);
    const date = this.store.date();
    const view = this.store.view();
    // A month or a year would mark every day.
    const marks = !/month|year/.test(view);
    const range = this.store.range();
    const first = startOfWeek(
      startOfMonth(focused),
      this.store.firstDayOfWeek(),
    );
    // Six weeks always, so what is under it does not move.
    return Array.from({ length: 6 }, (_, week) => ({
      key: week,
      days: Array.from({ length: 7 }, (_, index) => {
        const day = addDays(first, week * 7 + index);
        return {
          date: day,
          outside: !day.startsWith(month),
          today: day === this.store.today(),
          selected: day === date,
          shown: marks && day >= range.start && day < range.end,
        };
      }),
    }));
  });

  protected shift(months: 1 | -1): void {
    this.focused.update((date) => addMonths(date, months));
  }

  protected choose(date: NCalendarDate): void {
    this.focused.set(date);
    this.store.goTo(date);
    this.store.cursor.update((cell) => ({ ...cell, date }));
    this.store.closeDrawer();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const date = this.focused();
    const first = startOfWeek(date, this.store.firstDayOfWeek());
    const forward = directionOf(this.host) === 'rtl' ? -1 : 1;
    const moves: Record<string, () => NCalendarDate> = {
      ArrowLeft: () => addDays(date, -forward),
      ArrowRight: () => addDays(date, forward),
      ArrowUp: () => addDays(date, -7),
      ArrowDown: () => addDays(date, 7),
      Home: () => first,
      End: () => addDays(first, 6),
      PageUp: () => addMonths(date, -1),
      PageDown: () => addMonths(date, 1),
    };
    const move = Object.hasOwn(moves, event.key) ? moves[event.key] : undefined;
    if (!move) return;
    event.preventDefault();
    this.focused.set(move());
    afterNextRender(
      {
        read: () =>
          this.host
            .querySelector<HTMLElement>('.ns-navigator__day[tabindex="0"]')
            ?.focus(),
      },
      { injector: this.injector },
    );
  }
}
