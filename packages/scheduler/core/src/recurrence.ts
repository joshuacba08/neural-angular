import {
  addDays,
  addMonths,
  daysBetween,
  startOfMonth,
  startOfWeek,
  weekdayOf,
} from './calendar-date.js';
import { moveEvent } from './edit.js';
import { spanOf } from './layout.js';
import { toCalendarDate, toZonedTime } from './time-zone.js';
import type {
  NCalendarDate,
  NRecurrenceWeekday,
  NSchedulerEvent,
  NSchedulerRecurrence,
  NWeekday,
} from './types.js';

const DAY = 86_400_000;
const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const MONDAY = 1;

/** Days between which a function looks for events. `end` is not included. */
export interface NSchedulerPeriod {
  start: NCalendarDate;
  end: NCalendarDate;
}

// ── Days of a rule ──

const dayOf = (date: NCalendarDate) => Number(date.slice(8));
const monthOf = (date: NCalendarDate) => Number(date.slice(5, 7));
const lastDayOf = (date: NCalendarDate) =>
  dayOf(addDays(addMonths(startOfMonth(date), 1), -1));
const monthsBetween = (from: NCalendarDate, to: NCalendarDate) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
  monthOf(to) -
  monthOf(from);

const ordinal = (entry: NRecurrenceWeekday) =>
  typeof entry === 'number' ? { weekday: entry, position: 0 } : entry;

function isWeekday(date: NCalendarDate, entry: NRecurrenceWeekday): boolean {
  const { weekday, position } = ordinal(entry);
  return (
    weekdayOf(date) === weekday &&
    (position === 0 || position === positionOf(date, position < 0))
  );
}

/** Which one of its weekday it is in the month, from the start or the end. */
function positionOf(date: NCalendarDate, fromEnd: boolean): number {
  return fromEnd
    ? -Math.ceil((lastDayOf(date) - dayOf(date) + 1) / 7)
    : Math.ceil(dayOf(date) / 7);
}

const isMonthDay = (date: NCalendarDate, entry: number) =>
  entry === dayOf(date) || entry === dayOf(date) - lastDayOf(date) - 1;

/** The days of a month that a rule has. */
function daysInMonth(
  month: NCalendarDate,
  start: NCalendarDate,
  { monthDays, weekdays }: NSchedulerRecurrence,
): NCalendarDate[] {
  return Array.from({ length: lastDayOf(month) }, (_, index) =>
    addDays(month, index),
  ).filter((date) =>
    monthDays || weekdays
      ? (!monthDays || monthDays.some((entry) => isMonthDay(date, entry))) &&
        (!weekdays || weekdays.some((entry) => isWeekday(date, entry)))
      : dayOf(date) === dayOf(start),
  );
}

/** The days of a rule from its start, which is always the first one. */
function ruleDates(
  start: NCalendarDate,
  rule: NSchedulerRecurrence,
  { start: from, end }: NSchedulerPeriod,
): NCalendarDate[] {
  const { frequency, months, monthDays, weekdays, positions, count } = rule;
  const interval = Math.max(1, Math.floor(rule.interval ?? 1));
  const weekStart = rule.weekStart ?? MONDAY;
  const origin =
    frequency === 'daily'
      ? start
      : frequency === 'weekly'
        ? startOfWeek(start, weekStart)
        : frequency === 'monthly'
          ? startOfMonth(start)
          : `${start.slice(0, 4)}-01-01`;
  const periodAt = (index: number): NCalendarDate => {
    switch (frequency) {
      case 'daily':
        return addDays(origin, index);
      case 'weekly':
        return addDays(origin, index * 7);
      case 'monthly':
        return addMonths(origin, index);
      case 'yearly':
        return addMonths(origin, index * 12);
    }
  };
  const inMonths = (date: NCalendarDate) =>
    !months || months.includes(monthOf(date));
  const datesIn = (period: NCalendarDate): NCalendarDate[] => {
    switch (frequency) {
      case 'daily':
        return [period].filter(
          (date) =>
            inMonths(date) &&
            (!monthDays || monthDays.some((day) => isMonthDay(date, day))) &&
            (!weekdays || weekdays.some((day) => isWeekday(date, day))),
        );
      case 'weekly':
        return (weekdays ?? [weekdayOf(start)])
          .map((entry) =>
            addDays(period, (ordinal(entry).weekday - weekStart + 7) % 7),
          )
          .filter(inMonths)
          .sort();
      case 'monthly':
        return inMonths(period) ? daysInMonth(period, start, rule) : [];
      case 'yearly':
        return [...(months ?? [monthOf(start)])]
          .sort((a, b) => a - b)
          .flatMap((month) =>
            daysInMonth(addMonths(period, month - 1), start, rule),
          );
    }
  };
  const chosen = (dates: NCalendarDate[]) =>
    positions
      ? dates.filter(
          (_, index) =>
            positions.includes(index + 1) ||
            positions.includes(index - dates.length),
        )
      : dates;

  const found: NCalendarDate[] = [];
  let left = count ?? Infinity;
  const add = (date: NCalendarDate) => {
    if (left-- > 0 && date >= from && date < end) found.push(date);
  };
  add(start);
  // A rule that counts has to start from the beginning.
  const passed =
    count !== undefined || from <= start
      ? 0
      : frequency === 'daily'
        ? daysBetween(origin, from)
        : frequency === 'weekly'
          ? daysBetween(origin, from) / 7
          : monthsBetween(origin, from) / (frequency === 'yearly' ? 12 : 1);
  for (let turn = Math.max(0, Math.floor(passed / interval) - 1); ; turn++) {
    const period = periodAt(turn * interval);
    if (period >= end || left <= 0) return found;
    for (const date of chosen(datesIn(period))) if (date > start) add(date);
  }
}

// ── Events of a series ──

/** Whether an event repeats: the one that the app has, not each time it happens. */
export function isSeries(event: NSchedulerEvent): boolean {
  return Boolean(event.recurrence && !event.occurrenceOf);
}

/** Whether it is one of the times that an event happens, made from its rule. */
export function isOccurrence(event: NSchedulerEvent): boolean {
  return Boolean(event.recurrence && event.occurrenceOf);
}

/** @internal Time zone in which an event repeats. */
export function zoneOfSeries(
  { recurrence }: NSchedulerEvent,
  timeZone: string,
): string {
  return recurrence?.timeZone ?? timeZone;
}

/** @internal Day on which an event starts. */
export function firstDateOf(event: NSchedulerEvent, timeZone: string): string {
  return event.allDay ? event.start : toCalendarDate(event.start, timeZone);
}

/** @internal Last day on which a series can start, if it has one. */
export function lastDateOfSeries(
  series: NSchedulerEvent,
  timeZone: string,
): NCalendarDate | null {
  const until = series.recurrence?.until;
  if (!until || typeof until === 'string') return until ?? null;
  const { date, minutes } = toZonedTime(until, timeZone);
  return !series.allDay && toZonedTime(series.start, timeZone).minutes > minutes
    ? addDays(date, -1)
    : date;
}

/** @internal The first day of a series. One of its other days can be before its event. */
export function startOfSeries(
  series: NSchedulerEvent,
  timeZone: string,
): NCalendarDate {
  return [
    firstDateOf(series, timeZone),
    ...(series.recurrence?.include ?? []),
  ].sort()[0]!;
}

/** @internal Days on which a series starts, also the ones that it skips. */
export function datesOfSeries(
  series: NSchedulerEvent,
  period: NSchedulerPeriod,
  timeZone: string,
): NCalendarDate[] {
  const dates = ruleDatesOfSeries(series, period, timeZone);
  const more = series.recurrence!.include?.filter(
    (date) => date >= period.start && date < period.end,
  );
  return more?.length ? [...new Set([...dates, ...more])].sort() : dates;
}

/** @internal The same, without the days that are not in the rule. */
export function ruleDatesOfSeries(
  series: NSchedulerEvent,
  { start, end }: NSchedulerPeriod,
  timeZone: string,
): NCalendarDate[] {
  const last = lastDateOfSeries(series, timeZone);
  const after = last === null ? end : addDays(last, 1);
  return ruleDates(firstDateOf(series, timeZone), series.recurrence!, {
    start,
    end: after < end ? after : end,
  });
}

/** Returns each time that the events of a list repeat in some days. */
export function occurrencesBetween<TData>(
  events: readonly NSchedulerEvent<TData>[],
  { start, end }: NSchedulerPeriod,
  timeZone: string,
): NSchedulerEvent<TData>[] {
  const series = events.filter(isSeries);
  if (series.length === 0) return [];
  // An event that changed alone takes the place of its occurrence.
  const changed = new Set(
    events.flatMap(({ occurrenceOf, recurrence }) =>
      occurrenceOf && !recurrence
        ? [`${occurrenceOf.id} ${occurrenceOf.date}`]
        : [],
    ),
  );
  const ids = new Set(events.map(({ id }) => id));
  return series.flatMap((event) => {
    const zone = zoneOfSeries(event, timeZone);
    const first = firstDateOf(event, zone);
    const length = event.allDay
      ? daysBetween(event.start, event.end)
      : Math.ceil((event.end.getTime() - event.start.getTime()) / DAY);
    const skipped = new Set(event.recurrence!.except);
    // The day can be another one in the time zone of the series.
    const dates = datesOfSeries(
      event,
      { start: addDays(start, -length - 1), end: addDays(end, 1) },
      zone,
    );
    return dates.flatMap((date): NSchedulerEvent<TData>[] => {
      if (skipped.has(date) || changed.has(`${event.id} ${date}`)) return [];
      const moved = moveEvent(
        event,
        { days: daysBetween(first, date), minutes: 0 },
        { timeZone: zone, step: 1 },
      );
      const { startDate, lastDate } = spanOf(moved, timeZone);
      if (startDate >= end || lastDate < start) return [];
      let id = `${event.id}@${date}`;
      while (ids.has(id)) id += '+';
      return [{ ...moved, id, occurrenceOf: { id: event.id, date } }];
    });
  });
}

/**
 * Returns the events of a list with the ones that repeat as separate events,
 * one for each time that they happen in some days.
 */
export function expandEvents<TData>(
  events: readonly NSchedulerEvent<TData>[],
  period: NSchedulerPeriod,
  timeZone: string,
): NSchedulerEvent<TData>[] {
  return [
    ...events.filter((event) => !isSeries(event)),
    ...occurrencesBetween(events, period, timeZone),
  ];
}

// ── A rule whose events go to another day ──

/** @internal A rule after one of its days moves, and where the others go. */
export interface MovedRule {
  rule: NSchedulerRecurrence;
  /** The new day of one of its days, or `null` if that month does not have it. */
  move: (date: NCalendarDate) => NCalendarDate | null;
}

/**
 * @internal Changes a rule so that the event of `from` is on `to`. Each Monday
 * becomes each Tuesday, and the 15th of each month becomes the 17th.
 */
export function moveRule(
  rule: NSchedulerRecurrence,
  from: NCalendarDate,
  to: NCalendarDate,
): MovedRule {
  const days = daysBetween(from, to);
  if (days === 0) return { rule, move: (date) => date };
  const { weekdays, monthDays, positions } = rule;

  if (rule.frequency === 'daily' || rule.frequency === 'weekly') {
    const shift = (weekday: NWeekday) =>
      ((((weekday + days) % 7) + 7) % 7) as NWeekday;
    return {
      move: (date) => addDays(date, days),
      rule: weekdays
        ? {
            ...rule,
            weekdays: weekdays.map((entry) => shift(ordinal(entry).weekday)),
            // The same days stay in the same week.
            weekStart: shift(rule.weekStart ?? MONDAY),
          }
        : rule,
    };
  }

  const months = monthsBetween(from, to);
  const changed: NSchedulerRecurrence = {
    ...rule,
    ...(rule.months && {
      months: [
        ...new Set(
          rule.months.map((month) =>
            month === monthOf(from) ? monthOf(to) : month,
          ),
        ),
      ],
    }),
  };
  /** Finds a day in the month to which the event of another day goes. */
  const inMonthOf = (
    date: NCalendarDate,
    matches: (date: NCalendarDate) => boolean,
  ) => {
    const month = addMonths(startOfMonth(date), months);
    for (let day = 0; day < lastDayOf(month); day++) {
      if (matches(addDays(month, day))) return addDays(month, day);
    }
    return null;
  };
  const sameDay = (date: NCalendarDate) => dayOf(date) === dayOf(to);

  if (!weekdays && !monthDays && !positions) {
    return { rule: changed, move: (date) => inMonthOf(date, sameDay) };
  }
  if (monthDays && !weekdays && !positions) {
    const entry = monthDays.find((day) => isMonthDay(from, day));
    if (entry === undefined) return { rule: changed, move: (date) => date };
    const next = entry < 0 ? dayOf(to) - lastDayOf(to) - 1 : dayOf(to);
    return {
      rule: {
        ...changed,
        monthDays: monthDays.map((day) => (day === entry ? next : day)),
      },
      move: (date) =>
        isMonthDay(date, entry)
          ? inMonthOf(date, (day) => isMonthDay(day, next))
          : date,
    };
  }
  if (weekdays && !monthDays && !positions) {
    const entry = weekdays.find((day) => isWeekday(from, day));
    if (entry === undefined) return { rule: changed, move: (date) => date };
    const { position } = ordinal(entry);
    // Not every month has a fifth Monday, but all of them have a last one.
    const last = position < 0 || positionOf(to, false) > 4;
    const next: NRecurrenceWeekday =
      position === 0
        ? weekdayOf(to)
        : { weekday: weekdayOf(to), position: positionOf(to, last) };
    return {
      rule: {
        ...changed,
        weekdays: weekdays.map((day) => (day === entry ? next : day)),
      },
      move: (date) =>
        !isWeekday(date, entry)
          ? date
          : position === 0
            ? addDays(date, days)
            : inMonthOf(date, (day) => isWeekday(day, next)),
    };
  }
  // «The last working day» has no equivalent, so it becomes a day of the month.
  const simple: NSchedulerRecurrence = {
    ...changed,
    monthDays: [dayOf(to)],
  };
  delete simple.weekdays;
  delete simple.positions;
  return { rule: simple, move: (date) => inMonthOf(date, sameDay) };
}

// ── iCalendar ──

/**
 * Reads a rule of iCalendar, such as `FREQ=WEEKLY;BYDAY=MO,WE`. It throws an
 * error if the rule has something that the scheduler cannot repeat.
 */
export function parseRecurrence(text: string): NSchedulerRecurrence {
  const fail = (reason: string): never => {
    throw new Error(`The rule "${text}" ${reason}.`);
  };
  const parts = new Map<string, string>();
  for (const part of text
    .trim()
    .replace(/^RRULE:/i, '')
    .split(';')) {
    if (!part) continue;
    const [name, value] = part.toUpperCase().split('=');
    if (!value) fail(`has a part without a value: ${part}`);
    if (parts.has(name!)) fail(`has ${name} twice`);
    parts.set(name!, value!);
  }
  const take = (name: string) => {
    const value = parts.get(name);
    parts.delete(name);
    return value;
  };
  const numbers = (name: string, from: number, to: number) =>
    take(name)
      ?.split(',')
      .map((value) => {
        const number = Number(value);
        const size = from < 0 ? Math.abs(number) : number;
        return Number.isInteger(number) &&
          size >= Math.max(1, from) &&
          size <= to
          ? number
          : fail(`has a wrong ${name}: ${value}`);
      });
  const weekday = (value: string, name: string) => {
    const index = WEEKDAYS.indexOf(value);
    return index === -1
      ? fail(`has a wrong ${name}: ${value}`)
      : (index as NWeekday);
  };

  const frequency = take('FREQ')?.toLowerCase();
  if (
    frequency !== 'daily' &&
    frequency !== 'weekly' &&
    frequency !== 'monthly' &&
    frequency !== 'yearly'
  ) {
    return fail('needs FREQ with DAILY, WEEKLY, MONTHLY or YEARLY');
  }
  const [interval] = numbers('INTERVAL', 1, 1e6) ?? [];
  const [count] = numbers('COUNT', 1, 1e6) ?? [];
  const untilText = take('UNTIL');
  const weekStart = take('WKST');
  const weekdays = take('BYDAY')
    ?.split(',')
    .map((value): NRecurrenceWeekday => {
      const [, position, name] = /^([+-]?\d+)?([A-Z]{2})$/.exec(value) ?? [];
      const day = weekday(name ?? value, 'BYDAY');
      if (position === undefined) return day;
      if (frequency === 'daily' || frequency === 'weekly') {
        fail(`can only have a number in BYDAY by month or by year: ${value}`);
      }
      const number = Number(position);
      if (number === 0 || Math.abs(number) > 5) {
        fail(`has a wrong BYDAY: ${value}`);
      }
      return { weekday: day, position: number };
    });
  const monthDays = numbers('BYMONTHDAY', -1, 31);
  const months = numbers('BYMONTH', 1, 12);
  const positions = numbers('BYSETPOS', -1, 366);
  const [other] = parts.keys();
  if (other) fail(`has ${other}, which the scheduler does not support`);
  if (count !== undefined && untilText) fail('has COUNT and UNTIL');
  if (frequency === 'weekly' && monthDays) fail('has BYMONTHDAY by week');
  if (frequency === 'yearly' && (weekdays || monthDays) && !months) {
    fail('needs BYMONTH to use BYDAY or BYMONTHDAY by year');
  }

  let until: NCalendarDate | Date | undefined;
  if (untilText) {
    const match = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?$/.exec(
      untilText,
    );
    if (!match) return fail(`has a wrong UNTIL: ${untilText}`);
    const [, year, month, day, hour, minute, second, utc] = match;
    const date = `${year}-${month}-${day}`;
    until = utc ? new Date(`${date}T${hour}:${minute}:${second}Z`) : date;
    if (Number.isNaN(new Date(until).getTime())) {
      fail(`has a wrong UNTIL: ${untilText}`);
    }
  }
  return {
    frequency,
    ...(interval !== undefined && interval > 1 && { interval }),
    ...(count !== undefined && { count }),
    ...(until && { until }),
    ...(weekdays && { weekdays }),
    ...(monthDays && { monthDays }),
    ...(months && { months }),
    ...(positions && { positions }),
    ...(weekStart && { weekStart: weekday(weekStart, 'WKST') }),
  };
}

/**
 * Writes a rule in the format of iCalendar, such as `FREQ=WEEKLY;BYDAY=MO,WE`.
 * The days in `except` and `include` and the time zone are not part of a rule.
 */
export function formatRecurrence(rule: NSchedulerRecurrence): string {
  const { until } = rule;
  const list = (name: string, values: readonly (string | number)[] = []) =>
    values.length > 0 ? [`${name}=${values.join(',')}`] : [];
  return [
    `FREQ=${rule.frequency.toUpperCase()}`,
    ...((rule.interval ?? 1) > 1 ? [`INTERVAL=${rule.interval}`] : []),
    ...(rule.count !== undefined ? [`COUNT=${rule.count}`] : []),
    ...(until
      ? [
          `UNTIL=${
            typeof until === 'string'
              ? until.replaceAll('-', '')
              : until.toISOString().replace(/[-:]|\.\d+/g, '')
          }`,
        ]
      : []),
    ...list('BYMONTH', rule.months),
    ...list('BYMONTHDAY', rule.monthDays),
    ...list(
      'BYDAY',
      rule.weekdays?.map((entry) => {
        const { weekday, position } = ordinal(entry);
        return `${position || ''}${WEEKDAYS[weekday]}`;
      }),
    ),
    ...list('BYSETPOS', rule.positions),
    ...(rule.weekStart !== undefined
      ? [`WKST=${WEEKDAYS[rule.weekStart]}`]
      : []),
  ].join(';');
}
