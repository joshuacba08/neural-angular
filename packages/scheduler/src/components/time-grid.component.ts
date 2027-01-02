import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
} from '@angular/core';
import {
  coversDay,
  fromZonedTime,
  isoWeekNumber,
  layoutDay,
  type NSchedulerDaySegment,
  type NSchedulerView,
  toZonedTime,
} from '@neuralangular/angular-scheduler/core';

import { NSchedulerGrid } from '../directives/grid.directive.js';
import type {
  NSchedulerDayContext,
  NSchedulerHourContext,
} from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { columnRuns } from '../utils/column-runs.js';
import { directionOf } from '../utils/direction.js';
import { NSchedulerDayRow } from './day-row.component.js';
import { NSchedulerEventButton } from './event.component.js';
import { NSchedulerResourceHeads } from './resource-heads.component.js';
import { NSchedulerViewBase } from './scheduler-view.directive.js';

/** Shortest event that people can still read and press, in minutes. */
const MINIMUM = 20;

/** Half of the line of text of an hour, in pixels. */
const HOUR_TEXT = 10;

/** The days and the hours of the week and day views. */
@Component({
  selector: 'ns-time-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    NSchedulerDayRow,
    NSchedulerEventButton,
    NSchedulerGrid,
    NSchedulerResourceHeads,
  ],
  template: `
    <div
      nsGrid
      class="ns-grid ns-time"
      [attr.data-slot]="'scheduler-' + view()"
      [attr.aria-description]="
        store.editable() ? t.gridHelp + ' ' + t.editHelp : t.gridHelp
      "
      [attr.data-zones]="secondZone() ? 2 : null"
      [style.--ns-columns]="columns().length"
    >
      <div role="rowgroup" class="ns-time__head">
        @if (store.groupBy() !== 'date') {
          <ns-resource-heads [columns]="columns()" [gutter]="true" />
        }
        <div role="row" class="ns-time__days">
          <div
            role="columnheader"
            class="ns-gutter"
            [attr.aria-label]="
              t.timeZone +
              ': ' +
              zoneName() +
              (secondZone() ? ', ' + secondZone() : '')
            "
          >
            @if (templates.corner(); as custom) {
              <ng-container
                [ngTemplateOutlet]="custom.template"
                [ngTemplateOutletContext]="{
                  $implicit: view(),
                  label: zoneName(),
                }"
              />
            } @else {
              @if (store.weekNumbers() && view() === 'week') {
                <span aria-hidden="true">{{ weekNumber() }}</span>
              }
              @if (secondZone()) {
                <span class="ns-gutter__zone">{{ secondZone() }}</span>
              }
              <span class="ns-gutter__zone">{{ zoneName() }}</span>
            }
          </div>
          @for (day of headers(); track day.key) {
            <div
              role="columnheader"
              class="ns-head-cell"
              data-slot="scheduler-header-cell"
              [attr.data-today]="day.today ? '' : null"
              [attr.aria-colspan]="day.span > 1 ? day.span : null"
              [style.grid-column]="'span ' + day.span"
              [attr.aria-label]="store.format().fullDate(day.$implicit)"
            >
              @if (templates.dayHeader(); as custom) {
                <ng-container
                  [ngTemplateOutlet]="custom.template"
                  [ngTemplateOutletContext]="day"
                />
              } @else {
                <span>{{ store.format().weekday(day.$implicit) }}</span>
                @if (view() !== 'day' && store.hasView('day')) {
                  <button
                    type="button"
                    class="ns-head-cell__number ns-link"
                    tabindex="-1"
                    aria-hidden="true"
                    (click)="store.openView('day', day.$implicit)"
                  >
                    {{ day.label }}
                  </button>
                } @else {
                  <span class="ns-head-cell__number">{{ day.label }}</span>
                }
              }
            </div>
          }
        </div>
        @if (store.groupBy() === 'date') {
          <ns-resource-heads [columns]="columns()" [gutter]="true" />
        }
        <div
          nsDayRow
          class="ns-time__all-day"
          [columns]="columns()"
          [wholeDays]="true"
          [view]="view()"
        >
          <div role="rowheader" class="ns-gutter">{{ t.allDay }}</div>
        </div>
      </div>
      <div role="rowgroup" class="ns-time__body">
        @for (row of rows(); track row.minutes) {
          <div
            role="row"
            class="ns-slot-row"
            [attr.data-hour]="row.minutes % 60 === 0 ? '' : null"
            [attr.data-ns-row]="row.minutes"
          >
            <div role="rowheader" class="ns-gutter">
              @if (row.minutes % 60 === 0) {
                @if (row.second) {
                  <span class="ns-gutter__second" aria-hidden="true">{{
                    row.second
                  }}</span>
                }
                <span aria-hidden="true">
                  @if (templates.hour(); as custom) {
                    <ng-container
                      [ngTemplateOutlet]="custom.template"
                      [ngTemplateOutletContext]="row.context"
                    />
                  } @else {
                    {{ row.context.label }}
                  }
                </span>
              }
              <span class="ns-sr-only">{{ row.label }}</span>
            </div>
            @for (cell of row.cells; track cell.key) {
              <div
                role="gridcell"
                class="ns-cell ns-slot"
                data-slot="scheduler-cell"
                [attr.data-ns-cell]="cell.date"
                [attr.data-ns-minutes]="row.minutes"
                [attr.data-ns-resource]="cell.resource"
                [attr.data-today]="cell.date === store.today() ? '' : null"
                [attr.data-closed]="store.isClosed(cell) ? '' : null"
                [attr.data-blocked]="cell.blocked ? '' : null"
                [attr.data-selected]="store.isSelected(cell) ? '' : null"
                [attr.aria-disabled]="store.isDisabled(cell) ? true : null"
                [attr.aria-selected]="
                  store.selectionMode() === 'none'
                    ? null
                    : store.isSelected(cell)
                "
                [attr.aria-label]="cell.day + ', ' + row.label + cell.blocked"
                [attr.tabindex]="store.isCursor(cell) ? 0 : -1"
              >
                @if (templates.cell(); as custom) {
                  <div
                    class="ns-cell__content"
                    data-slot="scheduler-cell-content"
                  >
                    <ng-container
                      [ngTemplateOutlet]="custom.template"
                      [ngTemplateOutletContext]="store.contextOf(cell)"
                    />
                  </div>
                }
                @for (block of cell.blocks; track block.id) {
                  <span
                    class="ns-block"
                    data-slot="scheduler-block"
                    aria-hidden="true"
                    [style.--ns-top]="
                      (block.start - row.minutes) / store.slotMinutes()
                    "
                    [style.--ns-length]="
                      (block.end - block.start) / store.slotMinutes()
                    "
                    ><span>{{ block.title }}</span></span
                  >
                }
                @for (segment of cell.segments; track segment.span.event.id) {
                  <button
                    nsEvent
                    variant="block"
                    [span]="segment.span"
                    [view]="view()"
                    [resource]="cell.resource"
                    [continuesBefore]="segment.continuesBefore"
                    [continuesAfter]="segment.continuesAfter"
                    [template]="templates.event()"
                    [attr.data-short]="isShort(segment) ? '' : null"
                    [style.--ns-top]="
                      (segment.start - row.minutes) / store.slotMinutes()
                    "
                    [style.--ns-length]="
                      (segment.end - segment.start) / store.slotMinutes()
                    "
                    [style.--ns-offset]="segment.offset"
                    [style.--ns-size]="segment.size"
                    [attr.tabindex]="
                      cell.date === store.cursor().date &&
                      cell.resource === store.cursor().resource
                        ? 0
                        : -1
                    "
                  ></button>
                }
                @for (segment of previews(); track segment.key) {
                  @if (
                    segment.column === cell.key && segment.row === row.minutes
                  ) {
                    <button
                      nsEvent
                      variant="block"
                      [preview]="segment.allowed ? 'allowed' : 'not-allowed'"
                      [attr.data-lead]="segment.lead ? '' : null"
                      [span]="segment.span"
                      [view]="view()"
                      [continuesBefore]="segment.continuesBefore"
                      [continuesAfter]="segment.continuesAfter"
                      [template]="templates.event()"
                      [attr.data-short]="isShort(segment) ? '' : null"
                      [style.--ns-top]="
                        (segment.start - row.minutes) / store.slotMinutes()
                      "
                      [style.--ns-length]="
                        (segment.end - segment.start) / store.slotMinutes()
                      "
                      [style.--ns-offset]="segment.offset"
                      [style.--ns-size]="segment.size"
                      tabindex="-1"
                    ></button>
                  }
                }
                @if (now(); as line) {
                  @if (line.date === cell.date && line.row === row.minutes) {
                    <span
                      class="ns-now"
                      data-slot="scheduler-now"
                      aria-hidden="true"
                      [style.--ns-top]="line.offset"
                    ></span>
                  }
                }
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class NSchedulerTimeGrid {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  protected readonly templates = inject(NSchedulerViewBase).templates;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  readonly view = input.required<NSchedulerView>();

  protected readonly days = computed(() => this.store.range().days);
  protected readonly columns = computed(() =>
    this.store.columnsFor(this.days()),
  );
  protected readonly zoneName = computed(() =>
    this.store.format().zoneName(this.store.now()),
  );
  private readonly secondFormat = computed(() => this.store.secondFormat());
  protected readonly secondZone = computed(
    () => this.secondFormat()?.zoneName(this.store.now()) ?? '',
  );
  protected readonly weekNumber = computed(() =>
    this.t.week(isoWeekNumber(this.days().at(-1)!)),
  );
  protected readonly headers = computed(() =>
    columnRuns(this.columns(), ({ date }) => date).map(
      ({
        key,
        span,
        first: { date, resource },
      }): NSchedulerDayContext & { key: string; span: number } => ({
        key,
        span,
        $implicit: date,
        view: this.view(),
        label: this.store.format().dayNumber(date),
        today: date === this.store.today(),
        outside: false,
        eventCount: this.store.countEvents(this.store.spansOn(date, resource)),
      }),
    ),
  );
  /** Whether its title and its time only fit in the same line. */
  protected isShort({ start, end }: { start: number; end: number }): boolean {
    return (end - start) / this.store.slotMinutes() < 1.75;
  }

  private readonly hours = computed(() => {
    const slots = this.store.slots();
    return {
      start: slots[0]!,
      end: Math.min(1440, slots.at(-1)! + this.store.slotMinutes()),
      minimum: MINIMUM,
    };
  });
  /** Where the events that a person moves would go, in each day that they have. */
  protected readonly previews = computed(() => {
    const previews = this.store.previews();
    if (previews.length === 0) return [];
    const { start } = this.hours();
    const step = this.store.slotMinutes();
    return this.columns().flatMap(({ key, date, resource }) => {
      const here = previews.filter((preview) => preview.resource === resource);
      return layoutDay(
        here.map(({ span }) => span),
        date,
        this.hours(),
      ).map((segment) => {
        const preview = here.find(({ span }) => span === segment.span)!;
        return {
          ...segment,
          key: `${key} ${preview.key}`,
          column: key,
          row: start + Math.floor((segment.start - start) / step) * step,
          allowed: preview.allowed,
          lead: preview.lead,
        };
      });
    });
  });
  protected readonly rows = computed(() => {
    const format = this.store.format();
    const slots = this.store.slots();
    const step = this.store.slotMinutes();
    const hours = this.hours();
    const { start } = hours;
    const columns = this.columns().map(({ key, date, resource }) => {
      const bySlot = new Map<number, NSchedulerDaySegment[]>();
      for (const segment of layoutDay(
        this.store.spansIn(resource),
        date,
        hours,
      )) {
        const slot = start + Math.floor((segment.start - start) / step) * step;
        bySlot.set(slot, [...(bySlot.get(slot) ?? []), segment]);
      }
      const blocks = this.store
        .blocksIn(resource)
        .filter((span) => coversDay(span, date))
        .map((span) => ({
          id: span.event.id,
          title: span.event.title,
          start: Math.max(start, span.startDate < date ? 0 : span.startMinutes),
          end: Math.min(
            hours.end,
            span.lastDate > date ? 1440 : span.endMinutes,
          ),
        }))
        .filter((block) => block.end > block.start);
      const name = this.store.resourceTitle(resource);
      const day = format.fullDate(date);
      return {
        blocks,
        key,
        date,
        resource,
        day: name ? `${name}, ${day}` : day,
        bySlot,
      };
    });
    return slots.map((minutes) => ({
      minutes,
      label: format.clock(minutes),
      context: {
        $implicit: minutes,
        view: this.view(),
        label: format.shortClock(minutes),
      } satisfies NSchedulerHourContext,
      second:
        this.secondFormat()?.shortTime(
          fromZonedTime(this.days()[0]!, minutes, this.store.timeZone()),
        ) ?? '',
      cells: columns.map(({ bySlot, blocks, ...column }) => {
        const blocked = this.store.blockedLabel({ ...column, minutes });
        return {
          ...column,
          minutes,
          blocked: blocked && `, ${blocked}`,
          blocks: blocks.filter(
            (block) => block.start >= minutes && block.start < minutes + step,
          ),
          segments: bySlot.get(minutes) ?? [],
        };
      }),
    }));
  });
  /** Where the line of the current time goes. */
  protected readonly now = computed(() => {
    // The time of the server would be old when the page arrives.
    if (!this.store.live()) return null;
    const { date, minutes } = toZonedTime(
      this.store.now(),
      this.store.timeZone(),
    );
    const step = this.store.slotMinutes();
    const row = this.store
      .slots()
      .find((slot) => minutes >= slot && minutes < slot + step);
    return row === undefined
      ? null
      : { date, row, offset: (minutes - row) / step };
  });

  constructor() {
    const injector = inject(Injector);
    effect(() => {
      // A phone shows one resource, with fewer headers.
      this.store.picksResource();
      afterNextRender(
        {
          earlyRead: () => {
            const grid = this.host.querySelector<HTMLElement>('.ns-time')!;
            const head = grid.querySelector('.ns-time__head')!;
            const row = [
              ...grid.querySelectorAll<HTMLElement>('[data-ns-row]'),
            ].find(
              ({ dataset }) =>
                Number(dataset['nsRow']) >= this.store.scrollMinutes(),
            );
            // In a narrow place, the day of the scheduler goes next to the hours.
            const day = head
              .querySelector(`[data-ns-cell="${this.store.date()}"]`)
              ?.getBoundingClientRect();
            const hours = head
              .querySelector('.ns-gutter')!
              .getBoundingClientRect();
            return {
              grid,
              top: row
                ? grid.scrollTop +
                  row.getBoundingClientRect().top -
                  head.getBoundingClientRect().bottom
                : 0,
              left: !day
                ? 0
                : grid.scrollLeft +
                  (directionOf(grid) === 'rtl'
                    ? day.right - hours.left
                    : day.left - hours.right),
            };
          },
          write: ({ grid, top, left }) => {
            // The text of the hour goes over its line.
            grid.scrollTop = top - HOUR_TEXT;
            grid.scrollLeft = left;
          },
        },
        { injector },
      );
    });
  }
}
