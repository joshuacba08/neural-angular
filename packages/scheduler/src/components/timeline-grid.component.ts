import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  NgZone,
  signal,
} from '@angular/core';
import {
  isoWeekNumber,
  layoutTimeline,
  monthsOf,
  type NCalendarDate,
  type NSchedulerView,
  summarizeTimeline,
  timelinePosition,
  toZonedTime,
} from '@neuralangular/angular-scheduler/core';

import { NSchedulerGrid } from '../directives/grid.directive.js';
import type { NSchedulerDayContext } from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { NSchedulerEventButton } from './event.component.js';
import { NSchedulerResourceName } from './resource-name.component.js';
import { NSchedulerViewBase } from './scheduler-view.directive.js';

/** Rows and columns that are ready before people scroll to them. */
const EXTRA_ROWS = 4;
const EXTRA_COLUMNS = 6;
/** Hours with their text in the width of a page. */
const PRINTED_HOURS = 14;
/** What the server renders, because it does not know the size of the screen. */
const FIRST_ROWS = 20;
const FIRST_COLUMNS = 48;

interface Viewport {
  top: number;
  left: number;
  width: number;
  height: number;
  /** Height of a line of events. */
  line: number;
  /** Height that a row has around its lines. */
  space: number;
  /** Width of the narrowest column. */
  column: number;
  gutter: number;
}

interface Window {
  from: number;
  to: number;
}
const sameWindow = (a: Window, b: Window) => a.from === b.from && a.to === b.to;

/**
 * The rows of resources and the columns of time of the timelines. It only
 * renders the rows, the columns and the events that are in sight.
 */
@Component({
  selector: 'ns-timeline-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    NSchedulerEventButton,
    NSchedulerGrid,
    NSchedulerResourceName,
  ],
  template: `
    <ng-template #dayHeads>
      @for (day of days(); track day.$implicit) {
        <div
          role="columnheader"
          class="ns-head-cell"
          data-slot="scheduler-header-cell"
          [attr.aria-colindex]="day.from + 2"
          [attr.aria-colspan]="perDay() > 1 ? perDay() : null"
          [attr.data-today]="day.today ? '' : null"
          [attr.aria-label]="store.format().fullDate(day.$implicit)"
          [style.--ns-from]="day.from"
          [style.--ns-size]="perDay()"
        >
          <span class="ns-timeline__day">
            @if (templates.dayHeader(); as custom) {
              <ng-container
                [ngTemplateOutlet]="custom.template"
                [ngTemplateOutletContext]="day"
              />
            } @else {
              @if (!months().length) {
                <span>{{ store.format().weekday(day.$implicit) }}</span>
              }
              <span class="ns-head-cell__number">{{ day.label }}</span>
              @if (day.week) {
                <span>{{ day.week }}</span>
              }
            }
          </span>
        </div>
      }
    </ng-template>
    <span class="ns-probe" aria-hidden="true"></span>
    <div
      nsGrid
      class="ns-grid ns-timeline"
      [attr.data-slot]="'scheduler-' + view()"
      [attr.data-hours]="store.hasHours() ? '' : null"
      [attr.data-fine]="store.slotMinutes() < 60 ? '' : null"
      [attr.data-year]="view() === 'timeline-year' ? '' : null"
      [attr.data-resources]="store.grouped() ? '' : null"
      [attr.aria-description]="
        store.editable() ? t.gridHelp + ' ' + t.editHelp : t.gridHelp
      "
      [attr.aria-rowcount]="rows().length + headRows()"
      [attr.aria-colcount]="columnCount() + 2"
      [style.--ns-columns]="columnCount()"
      (focusin)="hold($event)"
    >
      <div role="rowgroup" class="ns-timeline__head">
        <div role="row" class="ns-timeline__line" aria-rowindex="1">
          <div role="columnheader" class="ns-gutter" aria-colindex="1">
            @if (templates.corner(); as custom) {
              <ng-container
                [ngTemplateOutlet]="custom.template"
                [ngTemplateOutletContext]="{
                  $implicit: view(),
                  label: store.grouped() ? t.resources : t.events,
                }"
              />
            } @else {
              {{ store.grouped() ? t.resources : t.events }}
            }
          </div>
          <div class="ns-track" role="presentation">
            @for (month of months(); track month.key) {
              <div
                role="columnheader"
                class="ns-head-cell"
                [attr.aria-colindex]="month.from + 2"
                [attr.aria-colspan]="month.size"
                [style.--ns-from]="month.from"
                [style.--ns-size]="month.size"
              >
                <span class="ns-timeline__day">{{ month.title }}</span>
              </div>
            }
            @if (!months().length) {
              <ng-container [ngTemplateOutlet]="dayHeads" />
            }
          </div>
        </div>
        @if (months().length) {
          <div role="row" class="ns-timeline__line" aria-rowindex="2">
            <div class="ns-gutter" role="presentation"></div>
            <div class="ns-track" role="presentation">
              <ng-container [ngTemplateOutlet]="dayHeads" />
            </div>
          </div>
        }
        @if (store.hasHours()) {
          <div role="row" class="ns-timeline__line" aria-rowindex="2">
            <div
              role="columnheader"
              class="ns-gutter"
              aria-colindex="1"
              [attr.aria-label]="t.timeZone + ': ' + zoneName()"
            >
              {{ zoneName() }}
            </div>
            <div class="ns-track" role="presentation">
              @for (column of columns(); track column.key) {
                <div
                  role="columnheader"
                  class="ns-head-cell ns-timeline__hour"
                  [attr.aria-colindex]="column.index + 2"
                  [style.--ns-from]="column.index"
                >
                  @if (column.minutes! % (printed() ?? 60) === 0) {
                    @if (templates.hour(); as custom) {
                      <ng-container
                        [ngTemplateOutlet]="custom.template"
                        [ngTemplateOutletContext]="{
                          $implicit: column.minutes!,
                          view: view(),
                          label: store.format().shortClock(column.minutes!),
                        }"
                      />
                    } @else {
                      {{ store.format().shortClock(column.minutes!) }}
                    }
                  } @else {
                    <span class="ns-sr-only">{{ column.time }}</span>
                  }
                </div>
              }
            </div>
          </div>
        }
      </div>
      <div
        role="rowgroup"
        class="ns-timeline__body"
        [style.--ns-rows]="rows().length"
        [style.--ns-lines]="lines()"
      >
        @for (row of shownRows(); track row.key) {
          <div
            role="row"
            class="ns-timeline__row"
            [attr.data-group]="row.source.group ? '' : null"
            [attr.aria-rowindex]="row.index + headRows() + 1"
            [style.--ns-row]="row.index"
            [style.--ns-before]="row.before"
            [style.--ns-lanes]="row.lanes"
          >
            <div
              role="rowheader"
              class="ns-gutter"
              data-slot="scheduler-resource"
              aria-colindex="1"
              [style.--ns-depth]="row.source.depth"
            >
              <ns-resource-name
                [row]="row.source"
                [tabbable]="row.id === store.cursor().resource"
              />
            </div>
            <div class="ns-track" role="presentation">
              @for (column of columns(); track column.key) {
                <div
                  role="gridcell"
                  class="ns-cell"
                  data-slot="scheduler-cell"
                  [attr.data-ns-cell]="column.date"
                  [attr.data-ns-minutes]="column.minutes"
                  [attr.data-ns-resource]="row.id"
                  [attr.data-day-start]="column.first ? '' : null"
                  [attr.data-today]="column.date === store.today() ? '' : null"
                  [attr.data-closed]="
                    store.isClosed({
                      date: column.date,
                      minutes: column.minutes,
                      resource: row.id,
                    })
                      ? ''
                      : null
                  "
                  [attr.data-blocked]="
                    store.hasHours() &&
                    blocked(column.date, column.minutes, row.id)
                      ? ''
                      : null
                  "
                  [attr.aria-disabled]="
                    store.isDisabled({
                      date: column.date,
                      minutes: column.minutes,
                      resource: row.id,
                    })
                      ? true
                      : null
                  "
                  [attr.data-selected]="
                    isSelected(column.date, column.minutes, row.id) ? '' : null
                  "
                  [attr.aria-selected]="
                    store.selectionMode() === 'none'
                      ? null
                      : isSelected(column.date, column.minutes, row.id)
                  "
                  [attr.aria-label]="
                    row.label +
                    column.label +
                    blocked(column.date, column.minutes, row.id)
                  "
                  [attr.aria-colindex]="column.index + 2"
                  [attr.tabindex]="
                    isCursor(column.date, column.minutes, row.id) ? 0 : -1
                  "
                  [style.--ns-from]="column.index"
                >
                  @if (templates.cell(); as custom) {
                    <div
                      class="ns-cell__content"
                      data-slot="scheduler-cell-content"
                    >
                      <ng-container
                        [ngTemplateOutlet]="custom.template"
                        [ngTemplateOutletContext]="
                          store.contextOf({
                            date: column.date,
                            minutes: column.minutes,
                            resource: row.id,
                          })
                        "
                      />
                    </div>
                  }
                </div>
              }
              @for (block of row.blocks; track block.span.event.id) {
                <span
                  class="ns-block"
                  data-slot="scheduler-block"
                  aria-hidden="true"
                  [style.--ns-from]="block.start"
                  [style.--ns-size]="block.end - block.start"
                  ><span>{{ block.span.event.title }}</span></span
                >
              }
              @if (
                row.events.length + row.summary.length + row.previews.length > 0
              ) {
                <div
                  role="gridcell"
                  class="ns-timeline__events"
                  [attr.aria-colindex]="columnCount() + 2"
                  [attr.aria-label]="row.label + t.eventCount(row.count)"
                >
                  @for (segment of row.events; track segment.span.event.id) {
                    <button
                      nsEvent
                      variant="bar"
                      [span]="segment.span"
                      [view]="view()"
                      [resource]="row.id"
                      [continuesBefore]="segment.continuesBefore"
                      [continuesAfter]="segment.continuesAfter"
                      [template]="templates.event()"
                      [style.--ns-from]="segment.start"
                      [style.--ns-size]="segment.end - segment.start"
                      [style.--ns-lane]="segment.lane"
                      [attr.tabindex]="
                        row.id === store.cursor().resource &&
                        segment.span.startDate <= store.cursor().date &&
                        segment.span.lastDate >= store.cursor().date
                          ? 0
                          : -1
                      "
                    ></button>
                  }
                  @for (part of row.summary; track part.start) {
                    <span
                      class="ns-summary"
                      data-slot="scheduler-summary"
                      aria-hidden="true"
                      [style.--ns-from]="part.start"
                      [style.--ns-size]="part.end - part.start"
                    >
                      @if (templates.summary(); as custom) {
                        <ng-container
                          [ngTemplateOutlet]="custom.template"
                          [ngTemplateOutletContext]="{
                            $implicit: part.count,
                            resource: row.source.resource,
                            view: view(),
                          }"
                        />
                      } @else {
                        {{ part.count }}
                      }
                    </span>
                  }
                  @for (segment of row.previews; track segment.key) {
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
                      [style.--ns-from]="segment.start"
                      [style.--ns-size]="segment.end - segment.start"
                      [style.--ns-lane]="segment.lane"
                      tabindex="-1"
                    ></button>
                  }
                </div>
              }
            </div>
          </div>
        }
        @if (now() !== null) {
          <div
            class="ns-timeline__now"
            data-slot="scheduler-now"
            aria-hidden="true"
            [style.--ns-from]="now()"
          ></div>
        }
      </div>
    </div>
  `,
})
export class NSchedulerTimelineGrid {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  protected readonly templates = inject(NSchedulerViewBase).templates;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  readonly view = input.required<NSchedulerView>();

  /** What people see. It is `null` until the browser measures it. */
  private readonly viewport = signal<Viewport | null>(null);
  /** The event with the focus stays in the page while people scroll. */
  private readonly held = signal<{
    id: string;
    resource: string | null;
  } | null>(null);

  protected readonly perDay = computed(() => this.store.axis().slots.length);
  protected readonly columnCount = computed(
    () => this.store.axis().days.length * this.perDay(),
  );
  private readonly isYear = computed(() => this.view() === 'timeline-year');
  protected readonly headRows = computed(() =>
    this.store.hasHours() || this.isYear() ? 2 : 1,
  );
  protected readonly zoneName = computed(() =>
    this.store.format().zoneName(this.store.now()),
  );

  // ── Rows ──

  /** Every row, with the place of its events. */
  protected readonly rows = computed(() => {
    const axis = this.store.axis();
    let before = 0;
    return this.store.resourceRows().map((source, index) => {
      const spans = this.store.spansIn(source.id);
      const layout = layoutTimeline(spans, axis);
      const lanes = source.collapsed ? 1 : Math.max(1, layout.lanes);
      const name = this.store.resourceTitle(source.id);
      const row = {
        key: source.id ?? '',
        id: source.id,
        index,
        source,
        before,
        lanes,
        count: this.store.countEvents(spans),
        label: name ? `${name}, ` : '',
        segments: source.collapsed ? [] : layout.segments,
        summary: source.collapsed ? summarizeTimeline(layout.segments) : [],
      };
      before += lanes;
      return row;
    });
  });
  protected readonly lines = computed(() =>
    this.rows().reduce((total, { lanes }) => total + lanes, 0),
  );
  private readonly rowWindow = computed(
    (): Window => {
      const viewport = this.viewport();
      if (this.store.printing()) return { from: 0, to: Infinity };
      if (!viewport) return { from: 0, to: FIRST_ROWS };
      const { top, height, line, space } = viewport;
      const rows = this.rows();
      const topOf = (index: number) =>
        rows[index]!.before * line + index * space;
      let from = 0;
      while (from + 1 < rows.length && topOf(from + 1) <= top) from++;
      let to = from + 1;
      while (to < rows.length && topOf(to) < top + height) to++;
      return { from: from - EXTRA_ROWS, to: to + EXTRA_ROWS };
    },
    { equal: sameWindow },
  );
  private readonly columnWindow = computed(
    (): Window => {
      const viewport = this.viewport();
      if (this.store.printing()) return { from: 0, to: Infinity };
      if (!viewport) return { from: 0, to: FIRST_COLUMNS };
      const { left, width } = viewport;
      const size = this.columnSize(viewport);
      return {
        from: Math.floor(left / size) - EXTRA_COLUMNS,
        to: Math.ceil((left + width) / size) + EXTRA_COLUMNS,
      };
    },
    { equal: sameWindow },
  );
  /** Where the events that a person moves would go. */
  private readonly previews = computed(() => {
    const all = this.store.previews();
    if (all.length === 0) return [];
    const moving = this.store.movingIds();
    return this.rows().flatMap((row) => {
      const here = all.filter(({ resource }) => resource === row.id);
      if (here.length === 0) return [];
      const others = row.source.collapsed
        ? []
        : row.segments
            .map(({ span }) => span)
            .filter(({ event }) => !moving.has(event.id));
      return layoutTimeline(
        [...others, ...here.map(({ span }) => span)],
        this.store.axis(),
      ).segments.flatMap((segment) => {
        const preview = here.find(({ span }) => span === segment.span);
        if (!preview) return [];
        return {
          ...segment,
          key: preview.key,
          row: row.index,
          // The row does not grow while the event moves.
          lane: Math.min(segment.lane, row.lanes - 1),
          allowed: preview.allowed,
          lead: preview.lead,
        };
      });
    });
  });
  protected readonly shownRows = computed(() => {
    const { from, to } = this.rowWindow();
    const columns = this.columnWindow();
    const cursor = this.store.cursor().resource;
    const edit = this.store.edit();
    const held = this.held();
    const previews = this.previews();
    const moving = this.store.movingIds();
    const axis = this.store.axis();
    return this.rows()
      .filter(
        ({ id, index }) =>
          (index >= from && index < to) ||
          id === cursor ||
          id === held?.resource ||
          previews.some(({ lead, row }) => lead && row === index) ||
          // A touch ends if its element goes away.
          (edit && id === edit.from),
      )
      .map((row) => ({
        ...row,
        previews: previews.filter((preview) => preview.row === row.index),
        blocks: this.store
          .blocksIn(row.id)
          .filter(({ wholeDays }) => wholeDays || this.store.hasHours())
          .flatMap((span) => layoutTimeline([span], axis).segments)
          .filter(({ start, end }) => start < columns.to && end > columns.from),
        events: row.segments.filter(
          ({ start, end, span }) =>
            (start < columns.to && end > columns.from) ||
            moving.has(span.event.id) ||
            (held?.id === span.event.id && held.resource === row.id),
        ),
      }));
  });

  // ── Columns ──

  protected readonly columns = computed(() => {
    const format = this.store.format();
    const { days, slots } = this.store.axis();
    const hours = this.store.hasHours();
    const { from, to } = this.columnWindow();
    const cursor = this.cursorColumn();
    const columns = [];
    for (let index = 0; index < this.columnCount(); index++) {
      if ((index < from || index >= to) && index !== cursor) continue;
      const date = days[Math.floor(index / slots.length)]!;
      const minutes = hours ? slots[index % slots.length]! : null;
      const time = minutes === null ? '' : format.clock(minutes);
      const day = format.fullDate(date);
      columns.push({
        key: `${date} ${minutes ?? ''}`,
        index,
        date,
        minutes,
        time,
        first: index % slots.length === 0,
        label: time ? `${day}, ${time}` : day,
      });
    }
    return columns;
  });
  /** On paper every hour fits, but not its text. Minutes between two of them. */
  protected readonly printed = computed(() => {
    if (!this.store.printing()) return null;
    const total = this.store.axis().days.length * 1440;
    return (
      [60, 120, 180, 240, 360, 720].find(
        (step) => total / step <= PRINTED_HOURS,
      ) ?? 1440
    );
  });
  private readonly cursorColumn = computed(() => {
    const { date, minutes } = this.store.cursor();
    return timelinePosition(this.store.axis(), date, minutes ?? 0);
  });
  /** The year has its months over the days. */
  protected readonly months = computed(() => {
    if (!this.isYear()) return [];
    let from = 0;
    return monthsOf(this.store.axis().days).map((days) => {
      const month = {
        key: days[0]!,
        title: this.store.format().monthName(days[0]!),
        from,
        size: days.length,
      };
      from += days.length;
      return month;
    });
  });
  protected readonly days = computed(() => {
    const format = this.store.format();
    const perDay = this.perDay();
    const { from, to } = this.columnWindow();
    const weeks = this.store.weekNumbers();
    return this.store.axis().days.flatMap((date, index) => {
      const start = index * perDay;
      if (start >= to || start + perDay <= from) return [];
      const count = this.store
        .visibleSpans()
        .filter(
          ({ startDate, lastDate }) => startDate <= date && lastDate >= date,
        );
      const first =
        index === 0 ||
        isoWeekNumber(date) !==
          isoWeekNumber(this.store.axis().days[index - 1]!);
      return [
        {
          $implicit: date,
          view: this.view(),
          label: format.dayNumber(date),
          today: date === this.store.today(),
          outside: false,
          eventCount: this.store.countEvents(count),
          from: start,
          week: weeks && first ? this.t.week(isoWeekNumber(date)) : '',
        } satisfies NSchedulerDayContext & { from: number; week: string },
      ];
    });
  });
  /** Where the line of the current time goes. */
  protected readonly now = computed(() => {
    if (!this.store.live()) return null;
    const { date, minutes } = toZonedTime(
      this.store.now(),
      this.store.timeZone(),
    );
    return timelinePosition(this.store.axis(), date, minutes);
  });

  constructor() {
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const grid = this.host.querySelector<HTMLElement>('.ns-timeline')!;
      const probe = this.host.querySelector<HTMLElement>('.ns-probe')!;
      const gutter = grid.querySelector<HTMLElement>('.ns-gutter')!;
      const measure = () => {
        const { width, height } = probe.getBoundingClientRect();
        // A hidden scheduler has no size.
        if (width === 0 || grid.clientWidth === 0) return;
        const side = gutter.getBoundingClientRect().width;
        this.viewport.set({
          top: grid.scrollTop,
          left: Math.abs(grid.scrollLeft),
          width: grid.clientWidth - side,
          height: grid.clientHeight,
          line: height,
          space: parseFloat(getComputedStyle(probe).marginBlockStart),
          column: width,
          gutter: side,
        });
      };
      measure();
      this.scrollToDate(grid);
      zone.runOutsideAngular(() => {
        const observer = new ResizeObserver(measure);
        observer.observe(grid);
        observer.observe(probe);
        grid.addEventListener('scroll', measure, { passive: true });
        destroyRef.onDestroy(() => observer.disconnect());
      });
    });
  }

  /** Keeps the event that gets the focus. */
  protected hold(event: FocusEvent): void {
    const { eventId, resourceId } =
      (event.target as HTMLElement).closest<HTMLElement>('[data-event-id]')
        ?.dataset ?? {};
    this.held.set(
      eventId === undefined
        ? null
        : { id: eventId, resource: resourceId ?? null },
    );
  }

  protected isSelected(
    date: NCalendarDate,
    minutes: number | null,
    resource: string | null,
  ): boolean {
    return this.store.isSelected({ date, minutes, resource });
  }

  /** Why a cell is blocked, to add it to its name. */
  protected blocked(
    date: NCalendarDate,
    minutes: number | null,
    resource: string | null,
  ): string {
    const label = this.store.blockedLabel({ date, minutes, resource });
    return label && `, ${label}`;
  }

  protected isCursor(
    date: NCalendarDate,
    minutes: number | null,
    resource: string | null,
  ): boolean {
    return this.store.isCursor({ date, minutes, resource });
  }

  /** The columns grow when there is space for them. */
  private columnSize({ column, width }: Viewport): number {
    return Math.max(column, width / this.columnCount());
  }

  private scrollToDate(grid: HTMLElement): void {
    const viewport = this.viewport();
    if (!viewport) return;
    const hours = this.store.hasHours();
    const column = timelinePosition(
      this.store.axis(),
      this.store.date(),
      hours ? this.store.firstSlotToShow() : 0,
    );
    if (column === null) return;
    const before = hours ? 0 : viewport.width / 2;
    const left = Math.max(0, column * this.columnSize(viewport) - before);
    const rtl = getComputedStyle(grid).direction === 'rtl';
    grid.scrollLeft = rtl ? -left : left;
  }
}
