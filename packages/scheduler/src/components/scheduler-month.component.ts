import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
} from '@angular/core';
import {
  isoWeekNumber,
  weekdayOf,
  weeksOf,
} from '@neuralangular/angular-scheduler/core';

import { NSchedulerGrid } from '../directives/grid.directive.js';
import type { NSchedulerWeekdayContext } from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { columnRuns } from '../utils/column-runs.js';
import { NSchedulerDayRow } from './day-row.component.js';
import { NSchedulerResourceHeads } from './resource-heads.component.js';
import {
  NSchedulerViewBase,
  provideSchedulerView,
} from './scheduler-view.directive.js';

/** Month view: the weeks of a month, with its events in lines. */
@Component({
  selector: 'n-scheduler-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    NSchedulerDayRow,
    NSchedulerGrid,
    NSchedulerResourceHeads,
  ],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerMonth))],
  template: `
    @if (store.view() === name) {
      <div
        nsGrid
        class="ns-grid ns-month"
        data-slot="scheduler-month"
        [attr.aria-description]="
          store.editable() ? t.gridHelp + ' ' + t.editHelp : t.gridHelp
        "
        [attr.data-week-numbers]="store.weekNumbers() ? '' : null"
        [attr.data-resources]="store.grouped() ? '' : null"
        [style.--ns-columns]="weeks()[0]!.columns.length"
      >
        <div role="rowgroup" class="ns-month__head">
          @if (store.groupBy() !== 'date') {
            <ns-resource-heads
              [columns]="weeks()[0]!.columns"
              [gutter]="store.weekNumbers()"
            />
          }
          <div role="row" class="ns-head-row">
            @if (store.weekNumbers()) {
              <div
                role="columnheader"
                class="ns-gutter"
                [attr.aria-label]="t.weekColumn"
              >
                @if (templates.corner(); as custom) {
                  <ng-container
                    [ngTemplateOutlet]="custom.template"
                    [ngTemplateOutletContext]="{
                      $implicit: name,
                      label: t.weekColumn,
                    }"
                  />
                }
              </div>
            }
            @for (day of weekdays(); track $index) {
              <div
                role="columnheader"
                class="ns-head-cell"
                data-slot="scheduler-header-cell"
                [attr.aria-label]="day.context.name"
                [attr.aria-colspan]="day.span > 1 ? day.span : null"
                [style.grid-column]="'span ' + day.span"
              >
                @if (templates.weekday(); as custom) {
                  <ng-container
                    [ngTemplateOutlet]="custom.template"
                    [ngTemplateOutletContext]="day.context"
                  />
                } @else {
                  {{ day.context.label }}
                }
              </div>
            }
          </div>
          @if (store.groupBy() === 'date') {
            <ns-resource-heads
              [columns]="weeks()[0]!.columns"
              [gutter]="store.weekNumbers()"
            />
          }
        </div>
        @for (week of weeks(); track week.key) {
          <div
            nsDayRow
            class="ns-month__week"
            [columns]="week.columns"
            [view]="name"
          >
            @if (store.weekNumbers()) {
              <div
                role="rowheader"
                class="ns-gutter"
                [attr.aria-label]="t.weekLabel(week.number)"
              >
                @if (store.hasView('week')) {
                  <button
                    type="button"
                    class="ns-link"
                    tabindex="-1"
                    aria-hidden="true"
                    (click)="store.openView('week', week.key)"
                  >
                    {{ t.week(week.number) }}
                  </button>
                } @else {
                  {{ t.week(week.number) }}
                }
              </div>
            }
          </div>
        }
      </div>
    }
  `,
})
export class NSchedulerMonth extends NSchedulerViewBase {
  /** Name of the view. */
  override readonly name = 'month';
  protected readonly t = injectNSchedulerMessages();

  protected readonly weeks = computed(() =>
    weeksOf(this.store.range(), this.store.firstDayOfWeek()).map((days) => ({
      key: days[0]!,
      columns: this.store.columnsFor(days),
      number: isoWeekNumber(days.find((day) => day > days[0]!) ?? days[0]!),
    })),
  );
  protected readonly weekdays = computed(() =>
    columnRuns(this.weeks()[0]!.columns, ({ date }) => date).map(
      ({ first: { date }, span }) => ({
        span,
        context: {
          $implicit: weekdayOf(date),
          view: this.name,
          label: this.store.format().weekday(date),
          name: this.store.format().weekdayLong(date),
        } satisfies NSchedulerWeekdayContext,
      }),
    ),
  );
}
