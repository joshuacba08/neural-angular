import { addDays } from './calendar-date.js';
import { eventsOverlap, shareResource } from './edit.js';
import { coversDay, type NSchedulerSpan, spanOf } from './layout.js';
import { fromZonedTime } from './time-zone.js';
import type {
  NCalendarDate,
  NSchedulerBlock,
  NSchedulerEvent,
  NSchedulerOpening,
} from './types.js';

const DAY_MINUTES = 1440;
const MINUTE = 60_000;

/** Part of a day, in minutes from its start. */
export interface NSchedulerMinutes {
  start: number;
  end: number;
}

/** Returns the parts of a day that some events cover, joined and in order. */
export function coveredMinutes(
  spans: readonly NSchedulerSpan[],
  date: NCalendarDate,
): NSchedulerMinutes[] {
  const parts = spans
    .filter((span) => coversDay(span, date))
    .map((span) => ({
      start: span.startDate < date ? 0 : span.startMinutes,
      end: span.lastDate > date ? DAY_MINUTES : span.endMinutes,
    }))
    .sort((a, b) => a.start - b.start);
  const joined: NSchedulerMinutes[] = [];
  for (const part of parts) {
    const last = joined.at(-1);
    if (last && part.start <= last.end) last.end = Math.max(last.end, part.end);
    else joined.push(part);
  }
  return joined;
}

/**
 * Whether an event is in blocked time. An all-day event is only blocked when
 * one of its days is blocked from start to end.
 *
 * It does not look at the resources: pass the blocks of the ones of the event.
 */
export function isBlocked(
  event: NSchedulerEvent,
  blocks: readonly NSchedulerBlock[],
  timeZone: string,
): boolean {
  if (event.allDay) {
    const spans = blocks.map((block) => spanOf(blockEvent(block), timeZone));
    for (let day = event.start; day < event.end; day = addDays(day, 1)) {
      const [part] = coveredMinutes(spans, day);
      if (part?.start === 0 && part.end === DAY_MINUTES) return true;
    }
    return false;
  }
  return blocks.some((block) => {
    const [start, end] = block.allDay
      ? [
          fromZonedTime(block.start, 0, timeZone),
          fromZonedTime(block.end, 0, timeZone),
        ]
      : [block.start, block.end];
    return event.start < end && start < event.end;
  });
}

/** A block as an event, to place it in the days. */
function blockEvent(block: NSchedulerBlock): NSchedulerEvent {
  return { ...block, title: block.title ?? '' } as NSchedulerEvent;
}

/** Returns, by id, the events at the same time in the same resource. */
export function findConflicts<TData>(
  events: readonly NSchedulerEvent<TData>[],
): Map<string, NSchedulerEvent<TData>[]> {
  const found = new Map<string, NSchedulerEvent<TData>[]>();
  const add = (event: NSchedulerEvent<TData>, other: NSchedulerEvent<TData>) =>
    found.set(event.id, [...(found.get(event.id) ?? []), other]);
  for (const allDay of [true, false]) {
    let active: NSchedulerEvent<TData>[] = [];
    for (const event of events
      .filter((other) => Boolean(other.allDay) === allDay)
      .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))) {
      active = active.filter((other) => other.end > event.start);
      for (const other of active) {
        if (eventsOverlap(event, other) && shareResource(event, other)) {
          add(event, other);
          add(other, event);
        }
      }
      active.push(event);
    }
  }
  return found;
}

/** Places that an opening still has, from 0. */
export function openingsLeft({
  capacity = 1,
  booked = 0,
  occurrenceOf,
}: NSchedulerOpening): number {
  const taken =
    typeof booked === 'number'
      ? booked
      : (booked[occurrenceOf?.date ?? ''] ?? 0);
  return Math.max(0, capacity - taken);
}

/**
 * Splits some time into openings of the same length, such as visits of 30
 * minutes with a pause of 10. The last one never ends after `end`.
 */
export function splitOpenings<TData>(
  opening: NSchedulerOpening<TData>,
  options: {
    /** Minutes that each opening lasts. */
    duration: number;
    /** Minutes between one and the next one. */
    pause?: number;
  },
): NSchedulerOpening<TData>[] {
  const length = Math.max(1, options.duration) * MINUTE;
  const step = length + Math.max(0, options.pause ?? 0) * MINUTE;
  const parts: NSchedulerOpening<TData>[] = [];
  let start = opening.start.getTime();
  for (; start + length <= opening.end.getTime(); start += step) {
    parts.push({
      ...opening,
      id: `${opening.id}-${parts.length + 1}`,
      start: new Date(start),
      end: new Date(start + length),
    });
  }
  return parts;
}
