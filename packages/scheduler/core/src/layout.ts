import { addDays } from './calendar-date.js';
import { toZonedTime } from './time-zone.js';
import type { NCalendarDate, NSchedulerEvent } from './types.js';

const DAY_MINUTES = 1440;

/** An event with the days and the times that it has in a time zone. */
export interface NSchedulerSpan<TData = unknown> {
  event: NSchedulerEvent<TData>;
  /** Day on which it starts. */
  startDate: NCalendarDate;
  /** Last day that it covers. */
  lastDate: NCalendarDate;
  /** Minutes from the start of the first day. */
  startMinutes: number;
  /** Minutes from the start of the last day. */
  endMinutes: number;
  /** Whether it goes with the whole days: an all-day event, or 24 hours or more. */
  wholeDays: boolean;
}

/** An event in a row of days, such as a week of the month. */
export interface NSchedulerRowSegment<TData = unknown> {
  span: NSchedulerSpan<TData>;
  /** Index of its first day in the row. */
  column: number;
  /** How many days of the row it covers. */
  columns: number;
  /** Its line, from 0. */
  lane: number;
  /** Whether it started before this row. */
  continuesBefore: boolean;
  /** Whether it ends after this row. */
  continuesAfter: boolean;
}

/** The events of a row of days. */
export interface NSchedulerRowLayout<TData = unknown> {
  /** Events with a place in the row. */
  segments: readonly NSchedulerRowSegment<TData>[];
  /** Every event of each day, also the hidden ones. */
  days: readonly (readonly NSchedulerSpan<TData>[])[];
  /** How many events of each day have no place in the row. */
  hidden: readonly number[];
  /** How many lines the row needs, with the one that says how many are hidden. */
  lanes: number;
}

/** An event in the column of a day, with its place next to the others. */
export interface NSchedulerDaySegment<TData = unknown> {
  span: NSchedulerSpan<TData>;
  /** Where it starts in this day, in minutes. */
  start: number;
  /** Where it ends in this day, in minutes. */
  end: number;
  /** Where its left side is, from 0 to 1. */
  offset: number;
  /** How wide it is, from 0 to 1. */
  size: number;
  /** Whether it started before this day or before the visible hours. */
  continuesBefore: boolean;
  /** Whether it ends after this day or after the visible hours. */
  continuesAfter: boolean;
}

/** The events of one day of the agenda. */
export interface NSchedulerAgendaDay<TData = unknown> {
  date: NCalendarDate;
  spans: readonly NSchedulerSpan<TData>[];
}

/** Returns the days and the times of an event in a time zone. */
export function spanOf<TData>(
  event: NSchedulerEvent<TData>,
  timeZone: string,
): NSchedulerSpan<TData> {
  if (event.allDay) {
    const last = addDays(event.end, -1);
    return {
      event,
      startDate: event.start,
      lastDate: last < event.start ? event.start : last,
      startMinutes: 0,
      endMinutes: DAY_MINUTES,
      wholeDays: true,
    };
  }
  const start = toZonedTime(event.start, timeZone);
  const duration = event.end.getTime() - event.start.getTime();
  const end = duration > 0 ? toZonedTime(event.end, timeZone) : start;
  // An event until midnight does not belong to the next day.
  const atMidnight = end.minutes === 0 && end.date > start.date;
  return {
    event,
    startDate: start.date,
    lastDate: atMidnight ? addDays(end.date, -1) : end.date,
    startMinutes: start.minutes,
    endMinutes: atMidnight ? DAY_MINUTES : end.minutes,
    wholeDays: duration >= DAY_MINUTES * 60_000,
  };
}

/** Orders events by day, longer ones first, and then by time and title. */
export function compareSpans(a: NSchedulerSpan, b: NSchedulerSpan): number {
  const order = (x: string | number, y: string | number) =>
    x < y ? -1 : x > y ? 1 : 0;
  return (
    order(a.startDate, b.startDate) ||
    order(b.lastDate, a.lastDate) ||
    Number(b.wholeDays) - Number(a.wholeDays) ||
    a.startMinutes - b.startMinutes ||
    order(a.event.title, b.event.title) ||
    order(a.event.id, b.event.id)
  );
}

/** Whether an event covers a day. */
export function coversDay(span: NSchedulerSpan, day: NCalendarDate): boolean {
  return span.startDate <= day && span.lastDate >= day;
}

/**
 * Places events in a row of days. A day with more than `maxLanes` events keeps
 * its last line to say how many are hidden.
 */
export function layoutRow<TData>(
  spans: readonly NSchedulerSpan<TData>[],
  days: readonly NCalendarDate[],
  maxLanes: number,
): NSchedulerRowLayout<TData> {
  const limit = Math.max(1, maxLanes);
  const busy: boolean[][] = days.map(() => []);
  const perDay = days.map(() => [] as NSchedulerSpan<TData>[]);
  const placed: NSchedulerRowSegment<TData>[] = [];

  for (const span of [...spans].sort(compareSpans)) {
    const covered = days.flatMap((day, index) =>
      coversDay(span, day) ? [index] : [],
    );
    if (covered.length === 0) continue;
    const column = covered[0]!;
    let lane = 0;
    while (covered.some((index) => busy[index]![lane])) lane++;
    for (const index of covered) {
      busy[index]![lane] = true;
      perDay[index]!.push(span);
    }
    placed.push({
      span,
      column,
      columns: covered.length,
      lane,
      continuesBefore: span.startDate < days[column]!,
      continuesAfter: span.lastDate > days[covered.at(-1)!]!,
    });
  }

  const overflows = busy.map((lanes) => lanes.length > limit);
  const fits = (segment: NSchedulerRowSegment<TData>) =>
    segment.lane < limit - 1 ||
    (segment.lane === limit - 1 &&
      !overflows
        .slice(segment.column, segment.column + segment.columns)
        .includes(true));
  const segments = placed.filter(fits);
  const hidden = days.map((_, index) => {
    const shown = segments.filter(
      ({ column, columns }) => index >= column && index < column + columns,
    );
    return perDay[index]!.length - shown.length;
  });

  return {
    segments,
    days: perDay,
    hidden,
    lanes: Math.min(limit, Math.max(0, ...busy.map((lanes) => lanes.length))),
  };
}

/**
 * Places the events of a day by time. Events at the same time share the width,
 * and each one uses the free space next to it.
 */
export function layoutDay<TData>(
  spans: readonly NSchedulerSpan<TData>[],
  day: NCalendarDate,
  options: {
    /** First visible minute. */
    start: number;
    /** Last visible minute. */
    end: number;
    /** Minutes that a short event takes, so that people can read it. */
    minimum: number;
  },
): NSchedulerDaySegment<TData>[] {
  interface Box {
    span: NSchedulerSpan<TData>;
    from: number;
    to: number;
    start: number;
    end: number;
    column: number;
  }
  const boxes = spans
    .filter((span) => !span.wholeDays && coversDay(span, day))
    .map((span): Box => {
      const from = span.startDate < day ? 0 : span.startMinutes;
      const to = span.lastDate > day ? DAY_MINUTES : span.endMinutes;
      const start = Math.max(
        options.start,
        Math.min(from, options.end - options.minimum),
      );
      // The clock can go back while the event lasts.
      const end = Math.min(options.end, Math.max(to, start + options.minimum));
      return { span, from, to, start, end, column: 0 };
    })
    .filter(
      ({ from, to }) =>
        from < options.end && Math.max(to, from + 1) > options.start,
    )
    .sort(
      (a, b) =>
        a.start - b.start || b.end - a.end || compareSpans(a.span, b.span),
    );

  const segments: NSchedulerDaySegment<TData>[] = [];
  const place = (group: Box[]) => {
    const columns: Box[][] = [];
    for (const box of group) {
      let column = columns.findIndex((other) => other.at(-1)!.end <= box.start);
      if (column === -1) column = columns.push([]) - 1;
      box.column = column;
      columns[column]!.push(box);
    }
    for (const box of group) {
      let next = box.column + 1;
      while (
        next < columns.length &&
        !columns[next]!.some((o) => o.start < box.end && o.end > box.start)
      ) {
        next++;
      }
      segments.push({
        span: box.span,
        start: box.start,
        end: box.end,
        offset: box.column / columns.length,
        size: (next - box.column) / columns.length,
        continuesBefore: box.span.startDate < day || box.from < options.start,
        continuesAfter: box.span.lastDate > day || box.to > options.end,
      });
    }
  };

  let group: Box[] = [];
  let groupEnd = -1;
  for (const box of boxes) {
    if (group.length > 0 && box.start >= groupEnd) {
      place(group);
      group = [];
      groupEnd = -1;
    }
    group.push(box);
    groupEnd = Math.max(groupEnd, box.end);
  }
  place(group);
  return segments;
}

/** Groups events by day. An event of several days is in each one of them. */
export function groupByDay<TData>(
  spans: readonly NSchedulerSpan<TData>[],
  days: readonly NCalendarDate[],
  { emptyDays = false }: { emptyDays?: boolean } = {},
): NSchedulerAgendaDay<TData>[] {
  const from = (span: NSchedulerSpan, day: NCalendarDate) =>
    span.wholeDays || span.startDate < day ? -1 : span.startMinutes;
  return days
    .map((date) => ({
      date,
      spans: spans
        .filter((span) => coversDay(span, date))
        .sort((a, b) => from(a, date) - from(b, date) || compareSpans(a, b)),
    }))
    .filter(({ spans: found }) => emptyDays || found.length > 0);
}
