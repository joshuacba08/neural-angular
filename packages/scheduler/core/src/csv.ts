import { addDays, calendarDateToUtc, isCalendarDate } from './calendar-date.js';
import { formatRecurrence, parseRecurrence } from './recurrence.js';
import {
  checkOrder,
  messageOf,
  type NSchedulerImport,
  readMoment,
} from './transfer.js';
import type { NSchedulerEvent, NSchedulerRecurrence } from './types.js';

const COLUMNS = [
  'id',
  'title',
  'allDay',
  'start',
  'end',
  'color',
  'resourceIds',
  'categoryIds',
  'recurrence',
  'recurrenceTimeZone',
  'recurrenceExcept',
  'recurrenceInclude',
  'occurrenceOf',
  'occurrenceDate',
  'data',
] as const;
type Column = (typeof COLUMNS)[number];

/** A spreadsheet runs a cell that starts like this. */
const FORMULA = /^'*[=+\-@\t\r]/;
const GUARDED = /^'+[=+\-@\t\r]/;

/**
 * Writes events as CSV, for a spreadsheet. The times are in UTC, lists have `|`
 * between their ids, and `data` is JSON. A text that a spreadsheet would run as
 * a formula starts with an apostrophe, and `eventsFromCsv()` removes it.
 */
export function eventsToCsv(events: readonly NSchedulerEvent[]): string {
  const cell = (value: string) => {
    const safe = FORMULA.test(value) ? `'${value}` : value;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  const list = (ids: readonly string[] = []) =>
    ids.map((id) => id.replace(/[\\|]/g, '\\$&')).join('|');
  const rows = events.map((event) => {
    const { recurrence, occurrenceOf, data } = event;
    const values: Record<Column, string> = {
      id: event.id,
      title: event.title,
      allDay: String(!!event.allDay),
      start: event.allDay ? event.start : event.start.toISOString(),
      end: event.allDay ? event.end : event.end.toISOString(),
      color: event.color ?? '',
      resourceIds: list(event.resourceIds),
      categoryIds: list(event.categoryIds),
      recurrence: recurrence ? formatRecurrence(recurrence) : '',
      recurrenceTimeZone: recurrence?.timeZone ?? '',
      recurrenceExcept: list(recurrence?.except),
      recurrenceInclude: list(recurrence?.include),
      occurrenceOf: occurrenceOf?.id ?? '',
      occurrenceDate: occurrenceOf?.date ?? '',
      data: data === undefined ? '' : JSON.stringify(data),
    };
    return COLUMNS.map((column) => cell(values[column]));
  });
  return [COLUMNS, ...rows].map((row) => `${row.join(',')}\r\n`).join('');
}

/**
 * Reads events from CSV. Only `title` and `start` are necessary. The other
 * columns are the ones of `eventsToCsv()`, in any order. It never throws. What
 * it cannot read is in `problems`.
 */
export function eventsFromCsv<TData = unknown>(
  text: string,
  options: {
    /** Time zone of the times without an offset, such as `2027-01-15 09:30`. */
    timeZone: string;
  },
): NSchedulerImport<TData> {
  const result: NSchedulerImport<TData> = { events: [], problems: [] };
  const [header = [], ...rows] = readRows(text);
  const columns = header.map((name) => name.trim().toLowerCase());
  for (const name of ['title', 'start']) {
    if (!columns.includes(name)) {
      result.problems.push({ item: 0, message: `It has no column ${name}` });
    }
  }
  if (result.problems.length > 0) return result;

  const ids = new Set<string>();
  rows.forEach((row, index) => {
    const item = index + 1;
    const value = (column: Column) => {
      const found = row[columns.indexOf(column.toLowerCase())] ?? '';
      return GUARDED.test(found) ? found.slice(1) : found;
    };
    try {
      const id = value('id') || `row-${item}`;
      if (ids.has(id)) throw new Error(`Another event has the id "${id}"`);
      const event = readEvent<TData>(id, value, options.timeZone);
      ids.add(id);
      result.events.push(event);
    } catch (error) {
      result.problems.push({ item, message: messageOf(error) });
    }
  });
  return result;
}

function readEvent<TData>(
  id: string,
  value: (column: Column) => string,
  timeZone: string,
): NSchedulerEvent<TData> {
  const title = value('title');
  if (!title) throw new Error('It has no title');
  const list = (column: Column) =>
    [...value(column).matchAll(/((?:\\.|[^|\\])+)/g)].map(([part]) =>
      part.replace(/\\(.)/g, '$1'),
    );
  const [resourceIds, categoryIds] = [list('resourceIds'), list('categoryIds')];
  const except = list('recurrenceExcept');
  const include = list('recurrenceInclude');
  [...except, ...include].forEach(calendarDateToUtc);
  const rule = value('recurrence');
  const ruleTimeZone = value('recurrenceTimeZone');
  const recurrence: NSchedulerRecurrence | undefined = rule
    ? {
        ...parseRecurrence(rule),
        ...(ruleTimeZone && { timeZone: ruleTimeZone }),
        ...(except.length > 0 && { except }),
        ...(include.length > 0 && { include }),
      }
    : undefined;
  const occurrence = value('occurrenceOf');
  const date = value('occurrenceDate');
  if (occurrence) calendarDateToUtc(date);
  const data = value('data');
  const base = {
    id,
    title,
    ...(value('color') && { color: value('color') }),
    ...(resourceIds.length > 0 && { resourceIds }),
    ...(categoryIds.length > 0 && { categoryIds }),
    ...(recurrence && { recurrence }),
    ...(occurrence && { occurrenceOf: { id: occurrence, date } }),
    ...(data && { data: JSON.parse(data) as TData }),
  };
  const [start, end] = [value('start').trim(), value('end').trim()];
  const event: NSchedulerEvent<TData> = isCalendarDate(start)
    ? { ...base, allDay: true, start, end: end || addDays(start, 1) }
    : {
        ...base,
        start: readMoment(start, timeZone),
        end: readMoment(end, timeZone),
      };
  if (event.allDay) calendarDateToUtc(event.end);
  checkOrder(event);
  return event;
}

/** Reads the cells. Some languages save them with `;` between them. */
function readRows(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '');
  const line = /^[^\r\n]*/.exec(source)![0];
  const separator = !line.includes(',') && line.includes(';') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    cell = '';
    if (row.some((value) => value !== '')) rows.push(row);
    row = [];
  };
  for (let index = 0; index < source.length; index++) {
    const char = source[index]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[index + 1] === '"') {
        cell += '"';
        index++;
      } else quoted = false;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = '';
    } else if (char === '\n') endRow();
    else if (char !== '\r') cell += char;
  }
  endRow();
  return rows;
}
