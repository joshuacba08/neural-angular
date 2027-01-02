import { calendarDateToUtc } from './calendar-date.js';
import type { NCalendarDate } from './types.js';

/** A moment as the clock and the calendar of a time zone show it. */
export interface NZonedTime {
  /** Day in the time zone. */
  date: NCalendarDate;
  /** Minutes from the start of the day, by the clock. */
  minutes: number;
}

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const formats = new Map<string, Intl.DateTimeFormat>();

function formatFor(timeZone: string): Intl.DateTimeFormat {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      calendar: 'gregory',
      numberingSystem: 'latn',
      hourCycle: 'h23',
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formats.set(timeZone, format);
  }
  return format;
}

/** Returns the day and the time that a moment has in a time zone. */
export function toZonedTime(instant: Date, timeZone: string): NZonedTime {
  const parts: Record<string, string> = {};
  for (const { type, value } of formatFor(timeZone).formatToParts(instant)) {
    parts[type] = value;
  }
  return {
    date: `${parts['year']!.padStart(4, '0')}-${parts['month']}-${parts['day']}`,
    minutes:
      Number(parts['hour']) * 60 +
      Number(parts['minute']) +
      Number(parts['second']) / 60,
  };
}

/** Returns the day that a moment has in a time zone. */
export function toCalendarDate(instant: Date, timeZone: string): NCalendarDate {
  return toZonedTime(instant, timeZone).date;
}

/** @internal Returns how far a time zone is from UTC at a moment, in milliseconds. */
export function offsetAt(instant: number, timeZone: string): number {
  const { date, minutes } = toZonedTime(new Date(instant), timeZone);
  const clock =
    calendarDateToUtc(date).getTime() + Math.round(minutes * 60) * 1000;
  return clock - Math.floor(instant / 1000) * 1000;
}

/**
 * Returns the moment at which a time zone shows a day and a time.
 *
 * When the clock goes forward and skips that time, it returns the same time
 * after the jump, such as 3:30 for 2:30. When the clock goes back and the time
 * happens twice, it returns the first one.
 */
export function fromZonedTime(
  date: NCalendarDate,
  minutes: number,
  timeZone: string,
): Date {
  const clock = calendarDateToUtc(date).getTime() + minutes * MINUTE;
  const before = offsetAt(clock - DAY, timeZone);
  const after = offsetAt(clock + DAY, timeZone);
  const matches = [before, after]
    .filter((offset) => offsetAt(clock - offset, timeZone) === offset)
    .map((offset) => clock - offset);
  return new Date(matches.length > 0 ? Math.min(...matches) : clock - before);
}
