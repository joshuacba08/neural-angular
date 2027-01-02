import {
  addDays,
  addMonths,
  calendarDateToUtc,
  startOfMonth,
} from './calendar-date.js';
import type {
  NCalendarDate,
  NSchedulerEvent,
  NSchedulerRange,
} from './types.js';

/** What decides how dates and times read. */
export interface NSchedulerFormatOptions {
  /** Language and region, such as `es-PE`. */
  locale: string;
  /** IANA name of the time zone, such as `America/Lima`. */
  timeZone: string;
  /** Clock of 12 or 24 hours. Without it, the one of the language. */
  hourCycle?: 'h12' | 'h23';
  /**
   * Calendar of the dates that people read, such as `persian` or `japanese`.
   * It is `gregory` by default.
   */
  calendar?: string;
  /** Digits, such as `arab` or `deva`. Without it, the ones of the language. */
  numberingSystem?: string;
}

/** Writes dates and times for people. Days never change with the time zone. */
export interface NSchedulerFormatter {
  /** Time of a moment, such as `9:30 AM`. */
  time(instant: Date): string;
  /** From one moment to another, such as `9:30 – 11:00 AM`. */
  timeRange(start: Date, end: Date): string;
  /** The shortest time of a moment, such as `9 AM` or `9:30 AM`. */
  shortTime(instant: Date): string;
  /** Time of the clock from the start of the day, such as `9:00 AM`. */
  clock(minutes: number): string;
  /** The shortest time of the clock, such as `9 AM` or `9:30 AM`. */
  shortClock(minutes: number): string;
  /** Number of the day. */
  dayNumber(date: NCalendarDate): string;
  /**
   * Number of the day, with its month on the first day of a month of another
   * calendar, such as `1 Bahman`.
   */
  dayLabel(date: NCalendarDate): string;
  /** Short name of the day of the week. */
  weekday(date: NCalendarDate): string;
  /** One letter of the day of the week, when the language has it. */
  weekdayNarrow(date: NCalendarDate): string;
  /** Full name of the day of the week. */
  weekdayLong(date: NCalendarDate): string;
  /** Full date, such as `Friday, January 1, 2027`. */
  fullDate(date: NCalendarDate): string;
  /** Month and year. In another calendar, it can be two months. */
  month(date: NCalendarDate): string;
  /** Name of the month, without its year. */
  monthName(date: NCalendarDate): string;
  /** The year of a date. */
  year(date: NCalendarDate): string;
  /** From one day to the last one, without repeating what they share. */
  dateRange(start: NCalendarDate, last: NCalendarDate): string;
  /** Short name of the time zone at a moment, such as `GMT+9`. */
  zoneName(instant: Date): string;
  /** When an event happens, with its date. */
  event(event: NSchedulerEvent): string;
  /** Days or time of a selection. */
  range(range: NSchedulerRange): string;
}

/** Makes the functions that write dates and times in a language and a time zone. */
export function createSchedulerFormatter({
  locale,
  timeZone,
  hourCycle,
  calendar = 'gregory',
  numberingSystem,
}: NSchedulerFormatOptions): NSchedulerFormatter {
  const cache = new Map<string, Intl.DateTimeFormat>();
  const format = (key: string, options: Intl.DateTimeFormatOptions) => {
    let found = cache.get(key);
    if (!found) {
      found = new Intl.DateTimeFormat(locale, {
        calendar,
        numberingSystem,
        ...options,
      });
      cache.set(key, found);
    }
    return found;
  };
  const day = (key: string, options: Intl.DateTimeFormatOptions) => {
    const dayFormat = () => format(key, { ...options, timeZone: 'UTC' });
    return (date: NCalendarDate) => dayFormat().format(calendarDateToUtc(date));
  };
  /** From the first day of a period to its last one, without repeating. */
  const period = (
    key: string,
    options: Intl.DateTimeFormatOptions,
    start: NCalendarDate,
    months: number,
  ) =>
    format(key, { ...options, timeZone: 'UTC' }).formatRange(
      calendarDateToUtc(start),
      calendarDateToUtc(addDays(addMonths(start, months), -1)),
    );
  const firstOfMonth = (date: NCalendarDate) =>
    format('dayOfCalendar', {
      day: 'numeric',
      numberingSystem: 'latn',
      timeZone: 'UTC',
    })
      .formatToParts(calendarDateToUtc(date))
      .some(({ type, value }) => type === 'day' && value === '1');
  const time: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle,
  };
  /** With a clock of 24 hours, an hour alone does not read as a time. */
  const short = (zone: string, instant: Date | number) => {
    const full = format(`time ${zone}`, { ...time, timeZone: zone });
    const sharp =
      format(`minute ${zone}`, {
        minute: 'numeric',
        numberingSystem: 'latn',
        timeZone: zone,
      })
        .formatToParts(instant)
        .find(({ type }) => type === 'minute')?.value === '0';
    return sharp && full.resolvedOptions().hour12
      ? format(`hour ${zone}`, {
          hour: 'numeric',
          hourCycle,
          timeZone: zone,
        }).format(instant)
      : full.format(instant);
  };
  const medium: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  };

  const formatter: NSchedulerFormatter = {
    time: (instant) => format('time', { ...time, timeZone }).format(instant),
    timeRange: (start, end) =>
      format('time', { ...time, timeZone }).formatRange(
        start,
        end < start ? start : end,
      ),
    shortTime: (instant) => short(timeZone, instant),
    shortClock: (minutes) => short('UTC', minutes * 60_000),
    clock: (minutes) =>
      format('clock', { ...time, timeZone: 'UTC' }).format(minutes * 60_000),
    dayNumber: (date) => {
      // Some languages add a word to the number, such as 1日.
      const parts = format('dayNumber', {
        day: 'numeric',
        timeZone: 'UTC',
      }).formatToParts(calendarDateToUtc(date));
      return parts.find(({ type }) => type === 'day')!.value;
    },
    dayLabel: (date) =>
      firstOfMonth(date) && !date.endsWith('-01')
        ? day('dayAndMonth', { day: 'numeric', month: 'short' })(date)
        : formatter.dayNumber(date),
    weekday: day('weekday', { weekday: 'short' }),
    weekdayNarrow: day('weekdayNarrow', { weekday: 'narrow' }),
    weekdayLong: day('weekdayLong', { weekday: 'long' }),
    fullDate: day('fullDate', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    month: (date) =>
      period(
        'month',
        { month: 'long', year: 'numeric' },
        startOfMonth(date),
        1,
      ),
    monthName: (date) =>
      period('monthName', { month: 'long' }, startOfMonth(date), 1),
    year: (date) =>
      period('year', { year: 'numeric' }, `${date.slice(0, 4)}-01-01`, 12),
    dateRange: (start, last) =>
      format('dateRange', { ...medium, timeZone: 'UTC' }).formatRange(
        calendarDateToUtc(start),
        calendarDateToUtc(last < start ? start : last),
      ),
    zoneName: (instant) =>
      format('zoneName', { timeZone, timeZoneName: 'short' })
        .formatToParts(instant)
        .find(({ type }) => type === 'timeZoneName')!.value,
    event: (event) =>
      formatter.range({ ...event, allDay: !!event.allDay } as NSchedulerRange),
    range: (range) =>
      range.allDay
        ? formatter.dateRange(range.start, addDays(range.end, -1))
        : format('dateTime', { ...medium, ...time, timeZone }).formatRange(
            range.start,
            range.end < range.start ? range.start : range.end,
          ),
  };
  return formatter;
}
