import { calendarDateToUtc, isCalendarDate } from './calendar-date.js';
import {
  checkOrder,
  messageOf,
  type NSchedulerImport,
  readMoment,
} from './transfer.js';
import type {
  NCalendarDate,
  NSchedulerEvent,
  NSchedulerRecurrence,
} from './types.js';

/** Writes events as JSON, with everything that they have. */
export function eventsToJson<TData>(
  events: readonly NSchedulerEvent<TData>[],
): string {
  return JSON.stringify(events, null, 2);
}

/**
 * Reads events from JSON: a list, or an object with `events`. It never throws.
 * What it cannot read is in `problems`. The type of `data` is the one that you
 * say, so check it when other people write the file.
 */
export function eventsFromJson<TData = unknown>(
  text: string,
  options: {
    /** Time zone of the times without an offset. */
    timeZone: string;
  },
): NSchedulerImport<TData> {
  const result: NSchedulerImport<TData> = { events: [], problems: [] };
  let list: unknown;
  try {
    const value: unknown = JSON.parse(text);
    list = isObject(value) ? value['events'] : value;
  } catch (error) {
    result.problems.push({ item: 0, message: messageOf(error) });
    return result;
  }
  if (!Array.isArray(list)) {
    result.problems.push({ item: 0, message: 'It has no list of events' });
    return result;
  }
  const ids = new Set<string>();
  list.forEach((value: unknown, index) => {
    try {
      const event = readEvent<TData>(value, options.timeZone);
      if (ids.has(event.id)) {
        throw new Error(`Another event has the id "${event.id}"`);
      }
      ids.add(event.id);
      result.events.push(event);
    } catch (error) {
      result.problems.push({ item: index + 1, message: messageOf(error) });
    }
  });
  return result;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(source: Record<string, unknown>, name: string): string {
  const value = source[name];
  if (typeof value !== 'string' || value === '') {
    throw new Error(`It has no ${name}`);
  }
  return value;
}

function readEvent<TData>(
  value: unknown,
  timeZone: string,
): NSchedulerEvent<TData> {
  if (!isObject(value)) throw new Error('It is not an event');
  const [start, end] = [text(value, 'start'), text(value, 'end')];
  const strings = (name: string) => {
    const list = value[name];
    if (list === undefined || list === null) return {};
    if (!Array.isArray(list) || list.some((id) => typeof id !== 'string')) {
      throw new Error(`${name} is not a list of texts`);
    }
    return { [name]: list as string[] };
  };
  const { color, editable, occurrenceOf, recurrence, data } = value;
  const base = {
    id: text(value, 'id'),
    title: text(value, 'title'),
    ...(typeof color === 'string' && { color }),
    ...(editable !== undefined && {
      editable: editable as NSchedulerEvent['editable'],
    }),
    ...strings('resourceIds'),
    ...strings('categoryIds'),
    ...(isObject(recurrence) && {
      recurrence: readRecurrence(recurrence, timeZone),
    }),
    ...(isObject(occurrenceOf) && {
      occurrenceOf: {
        id: text(occurrenceOf, 'id'),
        date: checkDate(text(occurrenceOf, 'date')),
      },
    }),
    ...(data !== undefined && { data: data as TData }),
  };
  const event: NSchedulerEvent<TData> =
    value['allDay'] === true
      ? { ...base, allDay: true, start: checkDate(start), end: checkDate(end) }
      : {
          ...base,
          start: readMoment(start, timeZone),
          end: readMoment(end, timeZone),
        };
  checkOrder(event);
  return event;
}

function checkDate(date: string): NCalendarDate {
  calendarDateToUtc(date);
  return date;
}

function readRecurrence(
  source: Record<string, unknown>,
  timeZone: string,
): NSchedulerRecurrence {
  const { frequency, until, except, include } = source;
  if (!['daily', 'weekly', 'monthly', 'yearly'].includes(frequency as string)) {
    throw new Error('Its recurrence has no frequency');
  }
  for (const dates of [except ?? [], include ?? []]) {
    if (!Array.isArray(dates)) {
      throw new Error('The days of its recurrence are not a list');
    }
    dates.forEach((date) => checkDate(String(date)));
  }
  return {
    ...(source as unknown as NSchedulerRecurrence),
    ...(typeof until === 'string' && {
      until: isCalendarDate(until) ? until : readMoment(until, timeZone),
    }),
  };
}
