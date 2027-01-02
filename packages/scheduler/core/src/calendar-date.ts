import type { NCalendarDate, NTimeOfDay, NWeekday } from './types.js';

const DAY = 86_400_000;
const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Returns a calendar date as the start of that day in UTC. Throws if it is not valid. */
export function calendarDateToUtc(date: NCalendarDate): Date {
  const match = PATTERN.exec(date);
  const utc = new Date(match ? `${date}T00:00:00Z` : NaN);
  // JavaScript reads February 30 as March 2.
  if (Number.isNaN(utc.getTime()) || utc.toISOString().slice(0, 10) !== date) {
    throw new RangeError(
      `"${date}" is not a calendar date. Use YYYY-MM-DD, such as 2027-01-15.`,
    );
  }
  return utc;
}

/** Returns the calendar date of a moment in UTC. */
export function utcToCalendarDate(utc: Date): NCalendarDate {
  return utc.toISOString().slice(0, 10);
}

/** Whether a text is a real day in the form `YYYY-MM-DD`. */
export function isCalendarDate(value: string): value is NCalendarDate {
  try {
    calendarDateToUtc(value);
    return true;
  } catch {
    return false;
  }
}

/** Adds days to a calendar date. Use a negative number to go back. */
export function addDays(date: NCalendarDate, days: number): NCalendarDate {
  return utcToCalendarDate(
    new Date(calendarDateToUtc(date).getTime() + days * DAY),
  );
}

/** Adds months. January 31 plus one month is the last day of February. */
export function addMonths(date: NCalendarDate, months: number): NCalendarDate {
  const utc = calendarDateToUtc(date);
  const day = utc.getUTCDate();
  utc.setUTCDate(1);
  utc.setUTCMonth(utc.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(utc.getUTCFullYear(), utc.getUTCMonth() + 1, 0),
  ).getUTCDate();
  utc.setUTCDate(Math.min(day, lastDay));
  return utcToCalendarDate(utc);
}

/** Returns how many days there are from one date to another. */
export function daysBetween(from: NCalendarDate, to: NCalendarDate): number {
  return Math.round(
    (calendarDateToUtc(to).getTime() - calendarDateToUtc(from).getTime()) / DAY,
  );
}

/** Returns the day of the week, from 0 (Sunday) to 6 (Saturday). */
export function weekdayOf(date: NCalendarDate): NWeekday {
  return calendarDateToUtc(date).getUTCDay() as NWeekday;
}

/** Returns the first day of the month of a date. */
export function startOfMonth(date: NCalendarDate): NCalendarDate {
  return `${date.slice(0, 8)}01`;
}

/** Returns the first day of the week of a date. */
export function startOfWeek(
  date: NCalendarDate,
  firstDayOfWeek: NWeekday,
): NCalendarDate {
  return addDays(date, -((weekdayOf(date) - firstDayOfWeek + 7) % 7));
}

/** Returns the ISO 8601 number of the week of a date. */
export function isoWeekNumber(date: NCalendarDate): number {
  // The week belongs to the year of its Thursday.
  const thursday = addDays(startOfWeek(date, 1), 3);
  return (
    Math.floor(daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday) / 7) + 1
  );
}

/** Returns the minutes from the start of the day to a time such as `09:30`. */
export function minutesOf(time: NTimeOfDay): number {
  const match = /^(\d{2}):([0-5]\d)$/.exec(time);
  const minutes = match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  if (!(minutes <= 1440)) {
    throw new RangeError(
      `"${time}" is not a time of the day. Use HH:mm, from 00:00 to 24:00.`,
    );
  }
  return minutes;
}
