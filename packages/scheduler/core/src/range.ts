import {
  addDays,
  addMonths,
  daysBetween,
  startOfMonth,
  startOfWeek,
  weekdayOf,
} from './calendar-date.js';
import type {
  NCalendarDate,
  NSchedulerView,
  NSchedulerVisibleRange,
  NWeekday,
} from './types.js';

/** What decides the days of a view. */
export interface NSchedulerRangeOptions {
  /** First day of the week. */
  firstDayOfWeek: NWeekday;
  /** Days of the week that the month, week and day views show. */
  weekdays: readonly NWeekday[];
  /** Days that the day view shows. */
  dayCount: number;
  /** Days that the agenda shows. */
  agendaDays: number;
  /** Days that the day timeline shows. Without it, `dayCount`. */
  timelineDays?: number;
}

function daysFrom(start: NCalendarDate, count: number): NCalendarDate[] {
  return Array.from({ length: count }, (_, index) => addDays(start, index));
}

function shownWeekdays(options: NSchedulerRangeOptions): ReadonlySet<NWeekday> {
  return new Set<NWeekday>(
    options.weekdays.length > 0 ? options.weekdays : [0, 1, 2, 3, 4, 5, 6],
  );
}

/** Takes `count` days of the shown weekdays, from a date forward or back. */
function takeShown(
  from: NCalendarDate,
  count: number,
  step: 1 | -1,
  shown: ReadonlySet<NWeekday>,
): NCalendarDate[] {
  const days: NCalendarDate[] = [];
  for (let day = from; days.length < count; day = addDays(day, step)) {
    if (shown.has(weekdayOf(day))) days.push(day);
  }
  return days;
}

function daysOf(
  view: NSchedulerView,
  { dayCount, timelineDays }: NSchedulerRangeOptions,
): number {
  return Math.max(
    1,
    view === 'timeline-day' ? (timelineDays ?? dayCount) : dayCount,
  );
}

/** Returns the days that a view shows for a date. */
export function visibleRange(
  view: NSchedulerView,
  date: NCalendarDate,
  options: NSchedulerRangeOptions,
): NSchedulerVisibleRange {
  const shown = shownWeekdays(options);
  if (view === 'agenda') {
    const days = daysFrom(date, Math.max(1, options.agendaDays));
    return { start: date, end: addDays(days.at(-1)!, 1), days };
  }
  if (view === 'day' || view === 'timeline-day') {
    const days = takeShown(date, daysOf(view, options), 1, shown);
    return { start: days[0]!, end: addDays(days.at(-1)!, 1), days };
  }
  if (view === 'year' || view === 'timeline-year') {
    const start = `${date.slice(0, 4)}-01-01`;
    const end = addMonths(start, 12);
    const days = daysFrom(start, daysBetween(start, end));
    return {
      start,
      end,
      days: days.filter((day) => shown.has(weekdayOf(day))),
    };
  }
  if (view === 'timeline-month') {
    const start = startOfMonth(date);
    const end = addMonths(start, 1);
    const days = daysFrom(start, daysBetween(start, end));
    const open = days.filter((day) => shown.has(weekdayOf(day)));
    return { start, end, days: open };
  }
  const first = view === 'month' ? startOfMonth(date) : date;
  const start = startOfWeek(first, options.firstDayOfWeek);
  const weeks =
    view === 'month'
      ? Math.ceil(daysBetween(start, addMonths(first, 1)) / 7)
      : 1;
  return {
    start,
    end: addDays(start, weeks * 7),
    days: daysFrom(start, weeks * 7).filter((day) => shown.has(weekdayOf(day))),
  };
}

/** Returns the date of the previous (-1) or next (1) period of a view. */
export function shiftDate(
  view: NSchedulerView,
  date: NCalendarDate,
  direction: 1 | -1,
  options: NSchedulerRangeOptions,
): NCalendarDate {
  switch (view) {
    case 'month':
    case 'timeline-month':
      return addMonths(date, direction);
    case 'year':
    case 'timeline-year':
      return addMonths(date, 12 * direction);
    case 'week':
    case 'timeline-week':
      return addDays(date, 7 * direction);
    case 'agenda':
      return addDays(date, Math.max(1, options.agendaDays) * direction);
    case 'day':
    case 'timeline-day': {
      const shown = shownWeekdays(options);
      const count = daysOf(view, options);
      const [first] = takeShown(date, 1, 1, shown);
      return takeShown(addDays(first!, direction), count, direction, shown).at(
        -1,
      )!;
    }
  }
}

/** Splits days into the months that they belong to. */
export function monthsOf(days: readonly NCalendarDate[]): NCalendarDate[][] {
  const months = new Map<string, NCalendarDate[]>();
  for (const day of days) {
    const month = day.slice(0, 7);
    const found = months.get(month);
    if (found) found.push(day);
    else months.set(month, [day]);
  }
  return [...months.values()];
}

/** Splits the days of the month view into weeks. */
export function weeksOf(
  range: Pick<NSchedulerVisibleRange, 'days'>,
  firstDayOfWeek: NWeekday,
): NCalendarDate[][] {
  const weeks = new Map<NCalendarDate, NCalendarDate[]>();
  for (const day of range.days) {
    const week = startOfWeek(day, firstDayOfWeek);
    weeks.set(week, [...(weeks.get(week) ?? []), day]);
  }
  return [...weeks.values()];
}
