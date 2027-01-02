import { compareSpans, type NSchedulerSpan } from './layout.js';
import type { NCalendarDate } from './types.js';

const DAY_MINUTES = 1440;
/** Shortest event that people can still press, in columns. */
const MINIMUM = 0.5;

/** The columns of a timeline: every slot of every day. */
export interface NSchedulerAxis {
  /** Days, in order. */
  days: readonly NCalendarDate[];
  /** Where each slot of a day starts, in minutes. Only 0 when a column is a day. */
  slots: readonly number[];
  /** Minutes of each slot. It is 1440 when a column is a day. */
  slotMinutes: number;
}

/** An event in a row of a timeline. Its sides are in columns, from 0. */
export interface NSchedulerTimelineSegment<TData = unknown> {
  span: NSchedulerSpan<TData>;
  /** Where it starts. */
  start: number;
  /** Where it ends. */
  end: number;
  /** Its line, from 0. */
  lane: number;
  /** Whether it started before what the timeline shows. */
  continuesBefore: boolean;
  /** Whether it ends after what the timeline shows. */
  continuesAfter: boolean;
}

/** The events of a row of a timeline. */
export interface NSchedulerTimelineLayout<TData = unknown> {
  segments: readonly NSchedulerTimelineSegment<TData>[];
  /** How many lines they need. */
  lanes: number;
}

/** Time with one event or more, in a group that hides its resources. */
export interface NSchedulerTimelineSummary {
  start: number;
  end: number;
  /** How many events it has. */
  count: number;
}

/** Returns the column of a time, with decimals, or `null` if it is not shown. */
export function timelinePosition(
  { days, slots, slotMinutes }: NSchedulerAxis,
  date: NCalendarDate,
  minutes: number,
): number | null {
  const day = days.indexOf(date);
  const slot = (minutes - slots[0]!) / slotMinutes;
  return day === -1 || slot < 0 || slot >= slots.length
    ? null
    : day * slots.length + slot;
}

/**
 * Places events in a row of a timeline, with the ones at the same time in
 * different lines. When a column is a day, an event takes its whole days.
 */
export function layoutTimeline<TData>(
  spans: readonly NSchedulerSpan<TData>[],
  { days, slots, slotMinutes }: NSchedulerAxis,
): NSchedulerTimelineLayout<TData> {
  const size = slots.length;
  const total = days.length * size;
  const open = slots[0]!;
  const close = Math.min(DAY_MINUTES, open + size * slotMinutes);
  const wholeDays = slotMinutes >= DAY_MINUTES;
  const column = (minutes: number) =>
    minutes >= DAY_MINUTES
      ? size
      : Math.min(size, Math.max(0, (minutes - open) / slotMinutes));

  const placed: NSchedulerTimelineSegment<TData>[] = [];
  for (const span of spans) {
    const first = days.findIndex((day) => day >= span.startDate);
    const after = days.findIndex((day) => day > span.lastDate);
    const last = (after === -1 ? days.length : after) - 1;
    if (first === -1 || last < first) continue;
    const starts = days[first] === span.startDate;
    const ends = days[last] === span.lastDate;
    let start = first;
    let end = last + 1;
    if (!wholeDays) {
      start = first * size + (starts ? column(span.startMinutes) : 0);
      end = last * size + (ends ? column(span.endMinutes) : size);
      const startsInside =
        starts && span.startMinutes >= open && span.startMinutes < close;
      if (end <= start && !startsInside) continue;
      end = Math.min(total, Math.max(end, start + MINIMUM));
      start = Math.min(start, end - MINIMUM);
    }
    placed.push({
      span,
      start,
      end,
      lane: 0,
      continuesBefore: !starts || (!wholeDays && span.startMinutes < open),
      continuesAfter: !ends || (!wholeDays && span.endMinutes > close),
    });
  }

  placed.sort(
    (a, b) =>
      a.start - b.start || b.end - a.end || compareSpans(a.span, b.span),
  );
  const lanes: number[] = [];
  for (const segment of placed) {
    const free = lanes.findIndex((end) => end <= segment.start + 1e-6);
    segment.lane = free === -1 ? lanes.length : free;
    lanes[segment.lane] = segment.end;
  }
  return { segments: placed, lanes: lanes.length };
}

/** Joins the events that touch, to show when a group is busy. */
export function summarizeTimeline(
  segments: readonly NSchedulerTimelineSegment[],
): NSchedulerTimelineSummary[] {
  const summary: NSchedulerTimelineSummary[] = [];
  for (const { start, end } of [...segments].sort(
    (a, b) => a.start - b.start,
  )) {
    const last = summary.at(-1);
    if (last && start < last.end) {
      last.end = Math.max(last.end, end);
      last.count++;
    } else {
      summary.push({ start, end, count: 1 });
    }
  }
  return summary;
}
