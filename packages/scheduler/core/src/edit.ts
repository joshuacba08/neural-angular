import { addDays, daysBetween } from './calendar-date.js';
import { spanOf } from './layout.js';
import { sameResources } from './resources.js';
import { fromZonedTime, toZonedTime } from './time-zone.js';
import type {
  NCalendarDate,
  NSchedulerAllDayEvent,
  NSchedulerEvent,
  NSchedulerTimedEvent,
} from './types.js';

const MINUTE = 60_000;
const DAY_MINUTES = 1440;

/** Side of an event that changes when its duration changes. */
export type NSchedulerEdge = 'start' | 'end';

/** How far an event goes, by the calendar and the clock. */
export interface NSchedulerShift {
  /** Days, or a negative number to go back. */
  days: number;
  /** Minutes, or a negative number to go back. */
  minutes: number;
}

/** How events change. */
export interface NSchedulerEditOptions {
  /** IANA name of the time zone in which people see the event. */
  timeZone: string;
  /** Minutes between the times that an event can take, such as 15. */
  step: number;
  /** Lets the minutes take the event to another day, as in a timeline. */
  acrossDays?: boolean;
}

/** Limits for the events that people change. */
export interface NSchedulerEditLimits {
  /** First day that an event can have. */
  min?: NCalendarDate | null;
  /** Last day that an event can have. */
  max?: NCalendarDate | null;
  /** Whether two events can be at the same time in the same resource. */
  allowOverlap: boolean;
}

/**
 * Returns the event in another place. It never changes the one that it gets.
 *
 * It keeps the time of the clock when it goes to another day, also if the clock
 * changes between them, and it starts in the same day when it goes to another
 * time, unless `acrossDays` is set. Events of less than 24 hours keep their duration.
 */
export function moveEvent<TData>(
  event: NSchedulerEvent<TData>,
  { days, minutes }: NSchedulerShift,
  { timeZone, step, acrossDays }: NSchedulerEditOptions,
): NSchedulerEvent<TData> {
  if (event.allDay) {
    return {
      ...event,
      start: addDays(event.start, days),
      end: addDays(event.end, days),
    };
  }
  if (days === 0 && minutes === 0) return event;
  const from = toZonedTime(event.start, timeZone);
  const last = (Math.ceil(DAY_MINUTES / step) - 1) * step;
  const moved = snap(from.minutes + minutes, step);
  const time =
    minutes === 0
      ? from.minutes
      : acrossDays
        ? moved
        : Math.min(last, Math.max(0, moved));
  const start = fromZonedTime(addDays(from.date, days), time, timeZone);
  const duration = event.end.getTime() - event.start.getTime();
  if (minutes === 0 && duration >= DAY_MINUTES * MINUTE) {
    const to = toZonedTime(event.end, timeZone);
    const end = fromZonedTime(addDays(to.date, days), to.minutes, timeZone);
    return { ...event, start, end };
  }
  return { ...event, start, end: new Date(start.getTime() + duration) };
}

/**
 * Returns the event with another start or end. An all-day event keeps one day
 * at least, and the others one step, or what they lasted if it was less.
 */
export function resizeEvent<TData>(
  event: NSchedulerEvent<TData>,
  edge: NSchedulerEdge,
  { days, minutes }: NSchedulerShift,
  { timeZone, step }: NSchedulerEditOptions,
): NSchedulerEvent<TData> {
  if (event.allDay) {
    const room = Math.max(1, daysBetween(event.start, event.end)) - 1;
    return edge === 'start'
      ? { ...event, start: addDays(event.start, Math.min(days, room)) }
      : { ...event, end: addDays(event.end, Math.max(days, -room)) };
  }
  if (days === 0 && minutes === 0) return event;
  const clock = toZonedTime(event[edge], timeZone);
  const time =
    minutes === 0 ? clock.minutes : snap(clock.minutes + minutes, step);
  const moved = fromZonedTime(
    addDays(clock.date, days),
    time,
    timeZone,
  ).getTime();
  const [start, end] = [event.start.getTime(), event.end.getTime()];
  const shortest = Math.min(step * MINUTE, Math.max(MINUTE, end - start));
  return edge === 'start'
    ? { ...event, start: new Date(Math.min(moved, end - shortest)) }
    : { ...event, end: new Date(Math.max(moved, start + shortest)) };
}

/** Returns the event as an all-day event of one day. */
export function toAllDayEvent<TData>(
  event: NSchedulerEvent<TData>,
  date: NCalendarDate,
): NSchedulerAllDayEvent<TData> {
  return { ...event, allDay: true, start: date, end: addDays(date, 1) };
}

/** Returns the event with a time, which can be one that lasted all day. */
export function toTimedEvent<TData>(
  event: NSchedulerEvent<TData>,
  date: NCalendarDate,
  minutes: number,
  /** How long it lasts, in minutes. */
  duration: number,
  timeZone: string,
): NSchedulerTimedEvent<TData> {
  const start = fromZonedTime(date, minutes, timeZone);
  return {
    ...event,
    allDay: false,
    start,
    end: new Date(start.getTime() + duration * MINUTE),
  };
}

/** Whether two events start and end at the same moments. */
export function sameTime(a: NSchedulerEvent, b: NSchedulerEvent): boolean {
  return (
    Boolean(a.allDay) === Boolean(b.allDay) &&
    a.start.valueOf() === b.start.valueOf() &&
    a.end.valueOf() === b.end.valueOf()
  );
}

/**
 * Whether two events are at the same time. An all-day event, such as a holiday,
 * only overlaps with other all-day events.
 */
export function eventsOverlap(a: NSchedulerEvent, b: NSchedulerEvent): boolean {
  return (
    Boolean(a.allDay) === Boolean(b.allDay) &&
    a.start < b.end &&
    b.start < a.end
  );
}

/** Whether two events have a resource in common, or neither of them has any. */
export function shareResource(a: NSchedulerEvent, b: NSchedulerEvent): boolean {
  return (
    sameResources(a, b) ||
    (a.resourceIds ?? []).some((id) => b.resourceIds?.includes(id))
  );
}

/** Whether an event respects the limits, next to the other events. */
export function fitsLimits(
  event: NSchedulerEvent,
  others: readonly NSchedulerEvent[],
  { min, max, allowOverlap }: NSchedulerEditLimits,
  timeZone: string,
): boolean {
  const { startDate, lastDate } = spanOf(event, timeZone);
  return (
    (!min || startDate >= min) &&
    (!max || lastDate <= max) &&
    (allowOverlap ||
      !others.some(
        (other) =>
          other.id !== event.id &&
          eventsOverlap(event, other) &&
          shareResource(event, other),
      ))
  );
}

function snap(minutes: number, step: number): number {
  return Math.round(minutes / step) * step;
}
