import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
} from '@angular/core';
import {
  compareSpans,
  monthsOf,
  type NCalendarDate,
  weekdayOf,
  weeksOf,
} from '@neuralangular/angular-scheduler/core';

import { NSchedulerGrid } from '../directives/grid.directive.js';
import type {
  NSchedulerDayContext,
  NSchedulerWeekdayContext,
} from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { eventColor } from '../utils/event-color.js';
import {
  NSchedulerViewBase,
  provideSchedulerView,
} from './scheduler-view.directive.js';

/** Colors that fit in a day. */
const DOTS = 3;

/** Year view: twelve small months. Each day shows if it has events. */
@Component({
  selector: 'n-scheduler-year',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NSchedulerGrid],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerYear))],
  template: `
    @if (store.view() === name) {
      <div
        nsGrid
        class="ns-grid ns-year"
        data-slot="scheduler-year"
        [attr.aria-description]="t.gridHelp"
        [style.--ns-columns]="weekdays().length"
      >
        @for (month of months(); track month.key) {
          <div
            role="rowgroup"
            class="ns-year__month"
            [attr.aria-label]="month.title"
          >
            <div class="ns-year__title" role="row">
              <div role="columnheader" [attr.aria-colspan]="weekdays().length">
                @if (hasMonth()) {
                  <button
                    type="button"
                    class="ns-button"
                    tabindex="-1"
                    (click)="open(month.key)"
                  >
                    {{ month.name }}
                  </button>
                } @else {
                  {{ month.name }}
                }
              </div>
            </div>
            <div class="ns-year__row" role="row">
              @for (day of weekdays(); track day.$implicit) {
                <div
                  role="columnheader"
                  class="ns-year__weekday"
                  [attr.aria-label]="day.name"
                >
                  @if (templates.weekday(); as custom) {
                    <ng-container
                      [ngTemplateOutlet]="custom.template"
                      [ngTemplateOutletContext]="day"
                    />
                  } @else {
                    {{ day.label }}
                  }
                </div>
              }
            </div>
            @for (week of month.weeks; track week.key) {
              <div class="ns-year__row" role="row">
                @for (day of week.days; track day.date) {
                  <div
                    role="gridcell"
                    class="ns-cell ns-year__day"
                    data-slot="scheduler-cell"
                    [style.grid-column-start]="day.column"
                    [attr.aria-colindex]="day.column"
                    [attr.data-ns-cell]="day.date"
                    [attr.data-today]="day.context.today ? '' : null"
                    [attr.data-closed]="store.isClosed(day.cell) ? '' : null"
                    [attr.aria-disabled]="
                      store.isDisabled(day.cell) ? true : null
                    "
                    [attr.data-selected]="
                      store.isSelected(day.cell) ? '' : null
                    "
                    [attr.aria-selected]="
                      store.selectionMode() === 'none'
                        ? null
                        : store.isSelected(day.cell)
                    "
                    [attr.aria-current]="day.context.today ? 'date' : null"
                    [attr.aria-label]="day.label"
                    [attr.tabindex]="store.isCursor(day.cell) ? 0 : -1"
                  >
                    <span class="ns-year__number" aria-hidden="true">
                      @if (templates.dayNumber(); as custom) {
                        <ng-container
                          [ngTemplateOutlet]="custom.template"
                          [ngTemplateOutletContext]="day.context"
                        />
                      } @else {
                        {{ day.context.label }}
                      }
                    </span>
                    @if (day.dots.length > 0) {
                      <button
                        #more
                        type="button"
                        class="ns-year__events"
                        aria-haspopup="dialog"
                        [attr.aria-label]="t.showDay(day.fullDate)"
                        [attr.tabindex]="store.isCursor(day.cell) ? 0 : -1"
                        (click)="store.openMore(day.date, null, more)"
                      >
                        @for (color of day.dots; track $index) {
                          <span
                            class="ns-year__dot"
                            [style.--ns-event]="color"
                          ></span>
                        }
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      </div>
    }
  `,
})
export class NSchedulerYear extends NSchedulerViewBase {
  /** Name of the view. */
  override readonly name = 'year';
  protected readonly t = injectNSchedulerMessages();

  protected readonly hasMonth = computed(() =>
    this.store.views().includes('month'),
  );
  /** The days of the week, one for each column. */
  protected readonly weekdays = computed(() =>
    // Every week of the year is whole, except the first one and the last one.
    weeksOf(this.store.range(), this.store.firstDayOfWeek())
      .at(1)!
      .map(
        (date): NSchedulerWeekdayContext => ({
          $implicit: weekdayOf(date),
          view: this.name,
          label: this.store.format().weekday(date),
          name: this.store.format().weekdayLong(date),
        }),
      ),
  );
  protected readonly months = computed(() => {
    const format = this.store.format();
    const first = this.store.firstDayOfWeek();
    const order = this.weekdays().map(({ $implicit }) => $implicit);
    return monthsOf(this.store.range().days).map((days) => ({
      key: days[0]!,
      name: format.monthName(days[0]!),
      title: format.month(days[0]!),
      weeks: weeksOf({ days }, first).map((week) => ({
        key: week[0]!,
        days: week.map((date) => ({
          ...this.dayOf(date),
          column: order.indexOf(weekdayOf(date)) + 1,
        })),
      })),
    }));
  });

  private dayOf(date: NCalendarDate) {
    const format = this.store.format();
    const spans = [...(this.store.spansByDay().get(date) ?? [])].sort(
      compareSpans,
    );
    const count = this.store.countEvents(spans);
    const cell = { date, minutes: null, resource: null };
    const blocked = this.store.blockedLabel(cell);
    const fullDate = format.fullDate(date);
    const colors = spans.map(({ event }) =>
      eventColor(this.store.colorOf(event)),
    );
    const context: NSchedulerDayContext = {
      $implicit: date,
      view: this.name,
      label: format.dayNumber(date),
      today: date === this.store.today(),
      outside: false,
      eventCount: count,
    };
    return {
      date,
      cell,
      context,
      fullDate,
      label: [
        fullDate,
        ...(blocked ? [blocked] : []),
        ...(count > 0 ? [this.t.eventCount(count)] : []),
        ...(spans.length > count ? [this.t.available] : []),
      ].join(', '),
      dots: [...new Set(colors)].slice(0, DOTS),
    };
  }

  protected open(date: NCalendarDate): void {
    this.store.goTo(date);
    this.store.setView('month');
  }
}
