import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import {
  layoutRow,
  type NSchedulerView,
} from '@neuralangular/angular-scheduler/core';

import type {
  NSchedulerDayContext,
  NSchedulerMoreContext,
} from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import {
  type NSchedulerColumn,
  NSchedulerStore,
} from '../store/scheduler.store.js';
import { columnRuns } from '../utils/column-runs.js';
import { NSchedulerEventButton } from './event.component.js';
import { NSchedulerViewBase } from './scheduler-view.directive.js';

/** A row of whole days: a week of the month, or the all-day row of the hours. */
@Component({
  selector: '[nsDayRow]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NSchedulerEventButton],
  host: {
    role: 'row',
    class: 'ns-day-row',
    '[style.--ns-lanes]': 'layout().lanes',
  },
  template: `
    <ng-content />
    @for (cell of cells(); track cell.key) {
      <div
        role="gridcell"
        class="ns-cell ns-day"
        data-slot="scheduler-cell"
        [attr.data-ns-cell]="cell.date"
        [attr.data-ns-resource]="cell.resource"
        [attr.data-today]="cell.date === store.today() ? '' : null"
        [attr.data-outside]="cell.context.outside ? '' : null"
        [attr.data-closed]="store.isClosed(cell) ? '' : null"
        [attr.aria-disabled]="store.isDisabled(cell) ? true : null"
        [attr.data-selected]="store.isSelected(cell) ? '' : null"
        [attr.aria-selected]="
          store.selectionMode() === 'none' ? null : store.isSelected(cell)
        "
        [attr.aria-current]="cell.date === store.today() ? 'date' : null"
        [attr.aria-label]="cell.label"
        [attr.tabindex]="store.isCursor(cell) ? 0 : -1"
      >
        @if (view() === 'month') {
          <ng-template #number>
            @if (templates.dayNumber(); as custom) {
              <ng-container
                [ngTemplateOutlet]="custom.template"
                [ngTemplateOutletContext]="cell.context"
              />
            } @else {
              {{ cell.context.label }}
            }
          </ng-template>
          @if (store.hasView('day')) {
            <!-- With the keyboard, D does the same. -->
            <button
              type="button"
              class="ns-day__number ns-link"
              tabindex="-1"
              aria-hidden="true"
              (click)="store.openView('day', cell.date)"
            >
              <ng-container [ngTemplateOutlet]="number" />
            </button>
          } @else {
            <span class="ns-day__number" aria-hidden="true">
              <ng-container [ngTemplateOutlet]="number" />
            </span>
          }
          @if (cell.reason) {
            <span class="ns-day__blocked" aria-hidden="true">{{
              cell.reason
            }}</span>
          }
        }
        @if (templates.cell(); as custom) {
          <div class="ns-cell__content" data-slot="scheduler-cell-content">
            <ng-container
              [ngTemplateOutlet]="custom.template"
              [ngTemplateOutletContext]="store.contextOf(cell)"
            />
          </div>
        }
        @for (segment of cell.segments; track segment.span.event.id) {
          <button
            nsEvent
            [span]="segment.span"
            [view]="view()"
            [resource]="cell.resource"
            [variant]="
              segment.span.wholeDays ||
              segment.span.startDate !== segment.span.lastDate
                ? 'bar'
                : 'chip'
            "
            [continuesBefore]="segment.continuesBefore"
            [continuesAfter]="segment.continuesAfter"
            [template]="templates.event()"
            [style.--ns-lane]="segment.lane"
            [style.--ns-span]="segment.columns"
            [attr.tabindex]="
              hasCursor(segment.column, segment.columns) ? 0 : -1
            "
          ></button>
        }
        @for (segment of previews(); track segment.key) {
          @if (segment.column === cell.index) {
            <button
              nsEvent
              variant="bar"
              [preview]="segment.allowed ? 'allowed' : 'not-allowed'"
              [attr.data-lead]="segment.lead ? '' : null"
              [span]="segment.span"
              [view]="view()"
              [continuesBefore]="segment.continuesBefore"
              [continuesAfter]="segment.continuesAfter"
              [template]="templates.event()"
              [style.--ns-lane]="segment.lane"
              [style.--ns-span]="segment.columns"
              tabindex="-1"
            ></button>
          }
        }
        @if (cell.hidden > 0) {
          <button
            #more
            type="button"
            class="ns-more"
            data-slot="scheduler-more"
            aria-haspopup="dialog"
            [style.--ns-lane]="layout().lanes - 1"
            [attr.aria-label]="t.moreLabel(cell.hidden, cell.fullDate)"
            [attr.tabindex]="hasCursor(cell.index, 1) ? 0 : -1"
            (click)="store.openMore(cell.date, cell.resource, more)"
          >
            @if (templates.more(); as custom) {
              <ng-container
                [ngTemplateOutlet]="custom.template"
                [ngTemplateOutletContext]="cell.more"
              />
            } @else {
              {{ cell.more.label }}
            }
          </button>
        }
      </div>
    }
  `,
})
export class NSchedulerDayRow {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  protected readonly templates = inject(NSchedulerViewBase).templates;

  readonly columns = input.required<readonly NSchedulerColumn[]>();
  /** Shows only the events that go with whole days. */
  readonly wholeDays = input(false);
  readonly view = input.required<NSchedulerView>();

  /** Columns next to each other in which an event can be one bar. */
  private readonly runs = computed(() => {
    const byDate = this.store.grouped() && this.store.groupBy() === 'date';
    return columnRuns(this.columns(), ({ key, resource }) =>
      byDate ? key : (resource ?? ''),
    ).map(({ first, start, span }) => ({
      resource: first.resource,
      start,
      days: this.columns()
        .slice(start, start + span)
        .map(({ date }) => date),
      spans: this.store
        .spansIn(first.resource)
        .filter((other) => other.wholeDays || !this.wholeDays()),
    }));
  });
  protected readonly layout = computed(() => {
    const parts = this.runs().map(({ start, days, spans }) => {
      const row = layoutRow(spans, days, this.store.maxEventsPerDay());
      return {
        ...row,
        segments: row.segments.map((segment) => ({
          ...segment,
          column: segment.column + start,
        })),
      };
    });
    return {
      segments: parts.flatMap(({ segments }) => segments),
      days: parts.flatMap(({ days }) => days),
      hidden: parts.flatMap(({ hidden }) => hidden),
      lanes: Math.max(...parts.map(({ lanes }) => lanes)),
    };
  });
  /** Where the events that a person moves would go in this row. */
  protected readonly previews = computed(() => {
    const moving = this.store.movingIds();
    const lanes = this.layout().lanes;
    const previews = this.store
      .previews()
      .filter(({ span }) => span.wholeDays || !this.wholeDays());
    if (previews.length === 0) return [];
    return this.runs().flatMap(({ resource, start, days, spans }) => {
      const here = previews.filter((preview) => preview.resource === resource);
      if (here.length === 0) return [];
      const others = spans.filter(({ event }) => !moving.has(event.id));
      const { segments } = layoutRow(
        [...others, ...here.map(({ span }) => span)],
        days,
        Infinity,
      );
      return segments.flatMap((segment) => {
        const preview = here.find(({ span }) => span === segment.span);
        if (!preview) return [];
        return {
          ...segment,
          column: segment.column + start,
          // The row does not grow while the event moves.
          lane: Math.min(segment.lane, Math.max(0, lanes - 1)),
          key: preview.key,
          allowed: preview.allowed,
          lead: preview.lead,
        };
      });
    });
  });
  protected readonly cells = computed(() => {
    const layout = this.layout();
    const format = this.store.format();
    const month = this.store.date().slice(0, 7);
    return this.columns().map(({ key, date, resource }, index) => {
      const fullDate = format.fullDate(date);
      const count = this.store.countEvents(layout.days[index]!);
      const openings = layout.days[index]!.length - count;
      const cell = { date, minutes: null, resource };
      const blocked = this.store.blockedLabel(cell);
      const context: NSchedulerDayContext = {
        $implicit: date,
        view: this.view(),
        label: format.dayLabel(date),
        today: date === this.store.today(),
        outside: this.view() === 'month' && !date.startsWith(month),
        eventCount: count,
      };
      const name = this.store.resourceTitle(resource);
      const hidden = layout.hidden[index]!;
      const more: NSchedulerMoreContext = {
        $implicit: hidden,
        date,
        view: this.view(),
        label: this.t.more(hidden),
      };
      return {
        key,
        index,
        date,
        resource,
        minutes: null,
        fullDate,
        context,
        reason: blocked && this.store.blockTitle(cell),
        label: [
          ...(name ? [name] : []),
          fullDate,
          ...(this.view() === 'month' ? [] : [this.t.allDay]),
          ...(blocked ? [blocked] : []),
          ...(count > 0 ? [this.t.eventCount(count)] : []),
          ...(openings > 0 ? [this.t.available] : []),
        ].join(', '),
        segments: layout.segments.filter(({ column }) => column === index),
        hidden,
        more,
      };
    });
  });

  /** Tab reaches the events of the day that the keyboard is on. */
  protected hasCursor(column: number, columns: number): boolean {
    const { date, resource } = this.store.cursor();
    return this.columns()
      .slice(column, column + columns)
      .some((other) => other.date === date && other.resource === resource);
  }
}
