import {
  addDays,
  calendarDateToUtc,
  utcToCalendarDate,
} from './calendar-date.js';
import {
  formatRecurrence,
  isSeries,
  parseRecurrence,
  zoneOfSeries,
} from './recurrence.js';
import { fromZonedTime, offsetAt, toZonedTime } from './time-zone.js';
import { messageOf, type NSchedulerImport } from './transfer.js';
import type {
  NCalendarDate,
  NSchedulerCategory,
  NSchedulerEvent,
  NSchedulerRecurrence,
} from './types.js';

/** Texts of an event in iCalendar that the scheduler does not have. */
export interface NSchedulerICalendarData {
  description?: string;
  location?: string;
  url?: string;
}

/** How to write a file of iCalendar. */
export interface NSchedulerToICalendarOptions<TData = unknown> {
  /** Time zone in which the events without their own one repeat. */
  timeZone: string;
  /** Name of the calendar. */
  name?: string;
  /** Names of the categories of the events. */
  categories?: readonly NSchedulerCategory[];
  /** The description, the place and the link of each event. */
  details?: (event: NSchedulerEvent<TData>) => NSchedulerICalendarData;
  /** When you write the file. It is now by default. */
  now?: Date;
}

/** How to read a file of iCalendar. */
export interface NSchedulerFromICalendarOptions {
  /** Time zone of the times that do not say theirs. */
  timeZone: string;
  /** Categories of your app. The others keep their name as their id. */
  categories?: readonly NSchedulerCategory[];
}

const DAY = 86_400_000;
const pad = (value: number, size = 2) => String(value).padStart(size, '0');

// ── Write ──

/**
 * Writes events in the format of iCalendar (`.ics`), which Google Calendar,
 * Outlook and Apple Calendar read. Give it the events of your app, not the ones
 * of a view, so the ones that repeat are only once.
 */
export function eventsToICalendar<TData>(
  events: readonly NSchedulerEvent<TData>[],
  {
    timeZone,
    name,
    categories = [],
    details,
    now = new Date(),
  }: NSchedulerToICalendarOptions<TData>,
): string {
  const series = new Map(
    events.filter(isSeries).map((event) => [event.id, event]),
  );
  const zones = new Map<string, number>();
  for (const event of series.values()) {
    const zone = zoneOfSeries(event, timeZone);
    if (event.allDay || zone === 'UTC') continue;
    const year = event.start.getUTCFullYear();
    zones.set(zone, Math.min(zones.get(zone) ?? year, year));
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Neural Angular//Scheduler//EN',
    'CALSCALE:GREGORIAN',
    ...(name ? [`X-WR-CALNAME:${escapeText(name)}`] : []),
    ...[...zones].flatMap(([zone, year]) => timeZoneLines(zone, year - 1)),
  ];
  for (const event of events) {
    const { occurrenceOf } = event;
    const parent = event.recurrence
      ? undefined
      : series.get(occurrenceOf?.id ?? '');
    const repeats = isSeries(event);
    const zone = repeats ? zoneOfSeries(event, timeZone) : 'UTC';
    const { description, location, url } = details?.(event) ?? {};
    const names = (event.categoryIds ?? []).map(
      (id) => categories.find((category) => category.id === id)?.title ?? id,
    );
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeText(parent?.id ?? event.id)}`,
      `DTSTAMP:${utcText(now)}`,
      ...(parent
        ? [
            `RECURRENCE-ID${dayOf(parent, occurrenceOf!.date, zoneOfSeries(parent, timeZone))}`,
          ]
        : []),
      ...(event.allDay
        ? [`DTSTART${dateText(event.start)}`, `DTEND${dateText(event.end)}`]
        : [
            `DTSTART${momentText(event.start, zone)}`,
            `DTEND${momentText(event.end, zone)}`,
          ]),
      ...(repeats ? ruleLines(event, zone) : []),
      `SUMMARY:${escapeText(event.title)}`,
      ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
      ...(location ? [`LOCATION:${escapeText(location)}`] : []),
      ...(url ? [`URL:${url.replace(/[\r\n]/g, '')}`] : []),
      ...(names.length > 0
        ? [`CATEGORIES:${names.map(escapeText).join(',')}`]
        : []),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map((line) => `${fold(line)}\r\n`).join('');
}

function ruleLines(event: NSchedulerEvent, zone: string): string[] {
  const rule = event.recurrence!;
  let { until } = rule;
  // The last moment has to be like the start: a day, or a time in UTC.
  if (until instanceof Date && event.allDay) {
    until = toZonedTime(until, zone).date;
  } else if (typeof until === 'string' && !event.allDay) {
    const next = fromZonedTime(addDays(until, 1), 0, zone);
    until = new Date(next.getTime() - 1000);
  }
  return [
    `RRULE:${formatRecurrence({ ...rule, until })}`,
    ...(rule.include ?? []).map((date) => `RDATE${dayOf(event, date, zone)}`),
    ...(rule.except ?? []).map((date) => `EXDATE${dayOf(event, date, zone)}`),
  ];
}

/** When a series happens on a day, in the form of its start. */
function dayOf(
  series: NSchedulerEvent,
  date: NCalendarDate,
  zone: string,
): string {
  if (series.allDay) return dateText(date);
  const { minutes } = toZonedTime(series.start, zone);
  return momentText(fromZonedTime(date, minutes, zone), zone);
}

function dateText(date: NCalendarDate): string {
  return `;VALUE=DATE:${date.replaceAll('-', '')}`;
}

function momentText(moment: Date, zone: string): string {
  return zone === 'UTC'
    ? `:${utcText(moment)}`
    : `;TZID=${zone}:${clockText(moment.getTime() + offsetAt(moment.getTime(), zone))}`;
}

function utcText(moment: Date): string {
  return `${clockText(moment.getTime())}Z`;
}

function clockText(time: number): string {
  return new Date(time).toISOString().replace(/[-:]|\..*$/g, '');
}

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');
}

/** A line has 75 bytes at most. The next ones start with a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let folded = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      folded += '\r\n ';
      size = 1;
    }
    folded += char;
    size += bytes;
  }
  return folded;
}

interface Transition {
  at: number;
  from: number;
  to: number;
}

/** When the clock of a time zone changes in a year. */
function transitionsOf(year: number, zone: string): Transition[] {
  const found: Transition[] = [];
  let time = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  let from = offsetAt(time, zone);
  while (time < end) {
    const next = time + DAY;
    const to = offsetAt(next, zone);
    if (to !== from) {
      let [before, after] = [time, next];
      while (after - before > 1000) {
        const middle = Math.floor((before + after) / 2000) * 1000;
        if (offsetAt(middle, zone) === from) before = middle;
        else after = middle;
      }
      found.push({ at: after, from, to });
      from = to;
    }
    time = next;
  }
  return found;
}

/** Describes a time zone, for the calendars that do not know its name. */
function timeZoneLines(zone: string, year: number): string[] {
  const years = Array.from({ length: 12 }, (_, index) =>
    transitionsOf(year + index, zone),
  );
  const offset = (time: number) => {
    const minutes = Math.round(Math.abs(time) / 60_000);
    return `${time < 0 ? '-' : '+'}${pad(Math.floor(minutes / 60))}${pad(minutes % 60)}`;
  };
  const part = ({ at, from, to }: Transition, rule = '') => {
    const kind = to > from ? 'DAYLIGHT' : 'STANDARD';
    return [
      `BEGIN:${kind}`,
      `DTSTART:${clockText(at + from)}`,
      ...(rule ? [`RRULE:${rule}`] : []),
      `TZOFFSETFROM:${offset(from)}`,
      `TZOFFSETTO:${offset(to)}`,
      `END:${kind}`,
    ];
  };
  const [first = []] = years;
  const rules = first.map(
    (transition, index) => yearlyRule(years.map((list) => list[index])) ?? null,
  );
  const regular =
    rules.every(Boolean) &&
    years.every(({ length }) => length === first.length);
  const start = Date.UTC(year, 0, 1);
  const initial = offsetAt(start, zone);
  return [
    'BEGIN:VTIMEZONE',
    `TZID:${zone}`,
    ...part({ at: start - initial, from: initial, to: initial }),
    ...(regular
      ? first.flatMap((transition, index) => part(transition, rules[index]!))
      : years.flat().flatMap((transition) => part(transition))),
    'END:VTIMEZONE',
  ];
}

/** The rule of a change of the clock, such as the last Sunday of March. */
function yearlyRule(
  changes: readonly (Transition | undefined)[],
): string | undefined {
  const days = changes.map(
    (change) => change && new Date(change.at + change.from),
  );
  const [first] = days;
  if (!first || days.includes(undefined)) return undefined;
  const candidates = (day: Date) => {
    const date = utcToCalendarDate(day);
    const number = day.getUTCDate();
    const last = addDays(date, 7).slice(0, 7) !== date.slice(0, 7);
    return [Math.ceil(number / 7), ...(last ? [-1] : [])];
  };
  const same = (day: Date) =>
    day.getUTCMonth() === first.getUTCMonth() &&
    day.getUTCDay() === first.getUTCDay() &&
    day.getTime() % DAY === first.getTime() % DAY;
  const position = candidates(first).find((candidate) =>
    days.every((day) => same(day!) && candidates(day!).includes(candidate)),
  );
  if (position === undefined) return undefined;
  const weekday = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][first.getUTCDay()];
  return `FREQ=YEARLY;BYMONTH=${first.getUTCMonth() + 1};BYDAY=${position}${weekday}`;
}

// ── Read ──

interface Property {
  name: string;
  params: Record<string, string>;
  value: string;
}

type When =
  | { date: NCalendarDate; moment: null; zone: string }
  | { date: NCalendarDate; moment: Date; zone: string };

/**
 * Reads the events of a file of iCalendar (`.ics`). It never throws. What the
 * scheduler cannot do, such as an event that repeats each hour, is in
 * `problems`, and the event stays with its first time.
 */
export function eventsFromICalendar(
  text: string,
  { timeZone, categories = [] }: NSchedulerFromICalendarOptions,
): NSchedulerImport<NSchedulerICalendarData> {
  const problems: NSchedulerImport['problems'] = [];
  const found = readComponents(text);
  if (!/^\uFEFF?\s*BEGIN:VCALENDAR/i.test(text)) {
    problems.push({ item: 0, message: 'It is not a file of iCalendar' });
    return { events: [], problems };
  }
  const events = new Map<string, NSchedulerEvent<NSchedulerICalendarData>>();
  const canceled: { id: string; when: When }[] = [];
  const changed: {
    event: NSchedulerEvent<NSchedulerICalendarData>;
    id: string;
    when: When;
  }[] = [];

  found.forEach((properties, index) => {
    const item = index + 1;
    const problem = (message: string) => problems.push({ item, message });
    const get = (name: string) =>
      properties.find((property) => property.name === name);
    const textOf = (name: string) => unescapeText(get(name)?.value ?? '');
    const read = (property: Property) => readWhen(property, timeZone, problem);
    try {
      const startProperty = get('DTSTART');
      if (!startProperty) throw new Error('It has no DTSTART');
      const start = read(startProperty);
      const id = textOf('UID') || `event-${item}`;
      const changedDay = get('RECURRENCE-ID');
      const isCanceled = get('STATUS')?.value.toUpperCase() === 'CANCELLED';
      if (isCanceled) {
        if (changedDay) canceled.push({ id, when: read(changedDay) });
        return;
      }
      const endProperty = get('DTEND');
      const end = endProperty && read(endProperty);
      const duration = readDuration(get('DURATION')?.value);
      const names = properties
        .filter(({ name }) => name === 'CATEGORIES')
        .flatMap(({ value }) => value.split(/(?<!\\),/).map(unescapeText))
        .filter(Boolean);
      const categoryIds = names.map(
        (name) => categories.find(({ title }) => title === name)?.id ?? name,
      );
      const data: NSchedulerICalendarData = {
        ...(textOf('DESCRIPTION') && { description: textOf('DESCRIPTION') }),
        ...(textOf('LOCATION') && { location: textOf('LOCATION') }),
        ...(get('URL') && { url: get('URL')!.value }),
      };
      const recurrence = readRule(properties, start, read, problem);
      const base = {
        id,
        title: textOf('SUMMARY') || id,
        ...(categoryIds.length > 0 && { categoryIds }),
        ...(recurrence && !changedDay && { recurrence }),
        ...(Object.keys(data).length > 0 && { data }),
      };
      let event: NSchedulerEvent<NSchedulerICalendarData>;
      if (start.moment === null) {
        const last =
          end?.date ?? addDays(start.date, Math.round(duration / DAY) || 1);
        event = {
          ...base,
          allDay: true,
          start: start.date,
          end: last > start.date ? last : addDays(start.date, 1),
        };
      } else {
        const from = start.moment;
        const to = end?.moment ?? new Date(from.getTime() + duration);
        if (to < from) throw new Error('It ends before it starts');
        event = { ...base, start: from, end: to };
      }
      if (!changedDay) {
        events.set(id, event);
        return;
      }
      if (changedDay.params['RANGE']) {
        problem('It changes the following events too, and only one changed');
      }
      changed.push({ event, id, when: read(changedDay) });
    } catch (error) {
      problem(messageOf(error));
    }
  });

  /** The day of a time, in the time zone of its series. */
  const dateIn = (id: string, { date, moment }: When) => {
    const zone = events.get(id)?.recurrence?.timeZone;
    return moment && zone ? toZonedTime(moment, zone).date : date;
  };
  for (const { event, id, when } of changed) {
    const date = dateIn(id, when);
    events.set(`${id}@${date}`, {
      ...event,
      id: `${id}@${date}`,
      occurrenceOf: { id, date },
    });
  }
  for (const { id, when } of canceled) {
    const event = events.get(id);
    if (!event?.recurrence) continue;
    const { except = [] } = event.recurrence;
    const date = dateIn(id, when);
    events.set(id, {
      ...event,
      recurrence: { ...event.recurrence, except: [...except, date] },
    });
  }
  return { events: [...events.values()], problems };
}

function readRule(
  properties: readonly Property[],
  start: When,
  read: (property: Property) => When,
  problem: (message: string) => void,
): NSchedulerRecurrence | undefined {
  const all = (name: string) =>
    properties.filter((property) => property.name === name);
  const [rule, ...others] = all('RRULE');
  if (others.length > 0)
    problem('It has more than one RRULE. Only the first one counts');
  const timeOf = ({ date, moment }: When) =>
    moment && start.moment
      ? toZonedTime(moment, start.zone)
      : { date, minutes: null };
  const valuesOf = (name: string) =>
    all(name).flatMap((property) =>
      property.value.split(',').map((value) => ({ ...property, value })),
    );
  const { minutes } = timeOf(start);
  const include = valuesOf('RDATE').flatMap((property) => {
    const [value = '', period] = property.value.split('/');
    const time = timeOf(read({ ...property, value }));
    if (time.minutes !== null && time.minutes !== minutes) {
      problem(`It has another time on ${time.date}, which is not here`);
      return [];
    }
    if (period) {
      problem(`On ${time.date}, it lasts the same as on the other days`);
    }
    return time.date === timeOf(start).date ? [] : time.date;
  });
  if (!rule && include.length === 0) return undefined;
  let recurrence: NSchedulerRecurrence = { frequency: 'daily', count: 1 };
  try {
    if (rule) recurrence = parseRecurrence(rule.value);
  } catch (error) {
    const text =
      include.length > 0 ? 'Its rule is not here' : 'It does not repeat';
    problem(`${text}: ${messageOf(error)}`);
    if (include.length === 0) return undefined;
  }
  const except = valuesOf('EXDATE').map(
    (property) => timeOf(read(property)).date,
  );
  return {
    ...recurrence,
    ...(start.moment && { timeZone: start.zone }),
    ...(except.length > 0 && { except }),
    ...(include.length > 0 && { include: [...new Set(include)].sort() }),
  };
}

/** The properties of each event, without the ones of its alarms. */
function readComponents(text: string): Property[][] {
  const events: Property[][] = [];
  const open: string[] = [];
  for (const line of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const property = readProperty(line);
    if (!property) continue;
    const { name, value } = property;
    if (name === 'BEGIN') {
      open.push(value.toUpperCase());
      if (open.at(-1) === 'VEVENT') events.push([]);
    } else if (name === 'END') open.pop();
    else if (open.at(-1) === 'VEVENT') events.at(-1)!.push(property);
  }
  return events;
}

function readProperty(line: string): Property | null {
  const match = /^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^;:"]*))*):(.*)$/.exec(line);
  if (!match) return null;
  const params: Record<string, string> = {};
  for (const [, name, quoted, plain] of match[2]!.matchAll(
    /;([\w-]+)=(?:"([^"]*)"|([^;:"]*))/g,
  )) {
    params[name!.toUpperCase()] = quoted ?? plain ?? '';
  }
  return { name: match[1]!.toUpperCase(), params, value: match[3]! };
}

function readWhen(
  { name, params, value }: Property,
  timeZone: string,
  problem: (message: string) => void,
): When {
  const match = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?$/.exec(
    value.trim(),
  );
  const date = match ? `${match[1]}-${match[2]}-${match[3]}` : '';
  if (!match) throw new Error(`It has a wrong ${name}: ${value}`);
  calendarDateToUtc(date);
  if (match[4] === undefined) return { date, moment: null, zone: timeZone };
  let zone = match[7] ? 'UTC' : params['TZID'] || timeZone;
  const minutes =
    Number(match[4]) * 60 + Number(match[5]) + Number(match[6]) / 60;
  try {
    return { date, moment: fromZonedTime(date, minutes, zone), zone };
  } catch {
    problem(`The time zone "${zone}" is not known. It has the one of the app`);
    zone = timeZone;
    return { date, moment: fromZonedTime(date, minutes, zone), zone };
  }
}

/** Returns the milliseconds of a duration such as `PT1H30M`. */
function readDuration(value = ''): number {
  const [, weeks, days, hours, minutes, seconds] =
    /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(
      value.trim(),
    ) ?? [];
  const total =
    (Number(weeks ?? 0) * 7 + Number(days ?? 0)) * 86_400 +
    Number(hours ?? 0) * 3600 +
    Number(minutes ?? 0) * 60 +
    Number(seconds ?? 0);
  return total * 1000;
}

function unescapeText(text: string): string {
  return text.replace(/\\(.)/g, (_, char: string) =>
    char === 'n' || char === 'N' ? '\n' : char,
  );
}
