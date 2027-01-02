import {
  calendarDateToUtc,
  type NCalendarDate,
  type NSchedulerRecurrence,
  toCalendarDate,
  weekdayOf,
} from '@neuralangular/angular-scheduler/core';

/** Words with which the scheduler says when an event repeats. */
export interface NSchedulerRecurrenceMessages {
  /** How often, such as `Every 2 weeks`. */
  every: (
    frequency: NSchedulerRecurrence['frequency'],
    interval: number,
  ) => string;
  /** Adds the days to how often it repeats. */
  on: (every: string, days: string) => string;
  /** A day of the month. The last one is -1. */
  monthDay: (day: number) => string;
  /** One of the days in the month, such as the second Tuesday, or the last one (-1). */
  position: (position: number, days: string) => string;
  /** How many times it happens. */
  times: (count: number) => string;
  /** The last day. */
  until: (date: string) => string;
  /** Other days on which it happens. `dates` is empty when there are many. */
  also: (count: number, dates: string) => string;
}

/** More days than these are a number. */
const DAYS_TO_NAME = 4;

/** Says when an event repeats, such as `Every week on Monday and Friday`. */
export function describeRecurrence(
  rule: NSchedulerRecurrence,
  start: NCalendarDate,
  {
    messages,
    locale,
    timeZone,
    calendar,
    numberingSystem,
  }: {
    messages: NSchedulerRecurrenceMessages;
    locale: string;
    timeZone: string;
    calendar: string;
    numberingSystem: string | undefined;
  },
): string {
  const { frequency, months, monthDays, weekdays, positions, until } = rule;
  const format = (options: Intl.DateTimeFormatOptions, date: NCalendarDate) =>
    new Intl.DateTimeFormat(locale, {
      calendar: 'gregory',
      numberingSystem,
      timeZone: 'UTC',
      ...options,
    }).format(calendarDateToUtc(date));
  // January 3, 2027 is a Sunday.
  const weekday = (day: number) =>
    format({ weekday: 'long' }, `2027-01-0${day + 3}`);
  const list = (values: readonly string[], type: 'and' | 'or' = 'and') =>
    new Intl.ListFormat(locale, {
      type: type === 'and' ? 'conjunction' : 'disjunction',
    }).format(values);

  const nameDays = (dates: readonly NCalendarDate[]) =>
    dates.length > DAYS_TO_NAME
      ? ''
      : list(
          dates.map((date) =>
            format({ calendar, month: 'short', day: 'numeric' }, date),
          ),
        );
  const { include = [] } = rule;
  // An event on some days, without a rule.
  if (rule.count === 1 && include.length > 0) {
    return messages.times(new Set(include).size + 1);
  }

  let days: string[] = [];
  if (weekdays) {
    days = weekdays.map((entry) =>
      typeof entry === 'number'
        ? weekday(entry)
        : messages.position(entry.position, weekday(entry.weekday)),
    );
  } else if (frequency === 'weekly') {
    days = [weekday(weekdayOf(start))];
  }
  if (monthDays) {
    days.push(...monthDays.map(messages.monthDay));
  } else if (!weekdays && frequency === 'monthly') {
    days = [messages.monthDay(Number(start.slice(8)))];
  }
  if (positions) {
    const from = list(days, 'or');
    days = positions.map((position) => messages.position(position, from));
  }
  if (!weekdays && !monthDays && !months && frequency === 'yearly') {
    days = [format({ month: 'long', day: 'numeric' }, start)];
  } else if (months) {
    const names = months.map((month) =>
      format({ month: 'long' }, `2027-${String(month).padStart(2, '0')}-01`),
    );
    if (days.length === 0 && frequency === 'yearly') {
      days = [messages.monthDay(Number(start.slice(8)))];
    }
    days = [...(days.length > 0 ? [list(days)] : []), list(names)];
    days = [days.join(', ')];
  }

  const every = messages.every(frequency, Math.max(1, rule.interval ?? 1));
  const last = until instanceof Date ? toCalendarDate(until, timeZone) : until;
  return [
    days.length > 0 ? messages.on(every, list(days)) : every,
    ...(rule.count !== undefined ? [messages.times(rule.count)] : []),
    ...(last
      ? [
          messages.until(
            // The rule counts in the Gregorian calendar, but its end is a date.
            format(
              { calendar, month: 'short', day: 'numeric', year: 'numeric' },
              last,
            ),
          ),
        ]
      : []),
    ...(include.length > 0
      ? [messages.also(include.length, nameDays(include))]
      : []),
  ].join(', ');
}
