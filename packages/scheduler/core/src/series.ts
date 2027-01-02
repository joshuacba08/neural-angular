import { addDays, addMonths, daysBetween } from './calendar-date.js';
import { moveEvent } from './edit.js';
import {
  firstDateOf,
  isOccurrence,
  isSeries,
  lastDateOfSeries,
  type MovedRule,
  moveRule,
  ruleDatesOfSeries,
  startOfSeries,
  zoneOfSeries,
} from './recurrence.js';
import type {
  NCalendarDate,
  NSchedulerEvent,
  NSchedulerRecurrence,
  NSchedulerScope,
  NSchedulerUpdates,
} from './types.js';

/** How far to look for the next day of a rule. A leap day can take eight years. */
const DAYS_TO_NEXT = 3000;

/** Removes what makes an event repeat or belong to a series. */
function alone<TData>(event: NSchedulerEvent<TData>): NSchedulerEvent<TData> {
  const copy = { ...event };
  delete copy.recurrence;
  delete copy.occurrenceOf;
  return copy;
}

/** Writes the rule of a series, without empty values. */
function withRule<TData>(
  event: NSchedulerEvent<TData>,
  rule: NSchedulerRecurrence,
  values: Pick<NSchedulerRecurrence, 'count' | 'until' | 'except' | 'include'>,
): NSchedulerEvent<TData> {
  const recurrence = { ...rule, ...values };
  if (recurrence.count === undefined) delete recurrence.count;
  if (recurrence.until === undefined) delete recurrence.until;
  if (!recurrence.except?.length) delete recurrence.except;
  if (!recurrence.include?.length) delete recurrence.include;
  return { ...alone(event), recurrence };
}

const findSeries = <TData>(
  events: readonly NSchedulerEvent<TData>[],
  id: string | undefined,
) => events.find((event) => event.id === id && isSeries(event));

/** Events that were part of a series and changed alone. */
const changedOf = <TData>(
  events: readonly NSchedulerEvent<TData>[],
  id: string,
) =>
  events.filter(
    ({ occurrenceOf, recurrence }) => occurrenceOf?.id === id && !recurrence,
  );

function skipDate<TData>(
  series: NSchedulerEvent<TData>,
  date: NCalendarDate,
): NSchedulerEvent<TData> {
  const rule = series.recurrence!;
  return withRule(series, rule, {
    count: rule.count,
    until: rule.until,
    except: [...new Set([...(rule.except ?? []), date])].sort(),
    include: rule.include?.filter((day) => day !== date),
  });
}

/** An event that is only on some days, without a rule. */
function onDays<TData>(
  event: NSchedulerEvent<TData>,
  [first, ...include]: readonly NCalendarDate[],
  timeZone: string,
): NSchedulerEvent<TData> {
  const { timeZone: own } = event.recurrence ?? {};
  return withRule(
    moveEvent(
      event,
      { days: daysBetween(firstDateOf(event, timeZone), first!), minutes: 0 },
      { timeZone, step: 1 },
    ),
    { frequency: 'daily', ...(own && { timeZone: own }) },
    { count: 1, until: undefined, except: undefined, include },
  );
}

/** The series until the day before a date. */
function until<TData>(
  series: NSchedulerEvent<TData>,
  date: NCalendarDate,
  timeZone: string,
): NSchedulerEvent<TData> {
  const rule = series.recurrence!;
  const include = rule.include?.filter((day) => day < date);
  // Its event can be after one of its other days.
  const first = firstDateOf(series, timeZone);
  if (include?.length && first >= date) {
    return onDays(series, [...include].sort(), timeZone);
  }
  const last = lastDateOfSeries(series, timeZone);
  // Only its other days can be after the end of the rule.
  const hasEnded =
    rule.count === undefined
      ? last !== null && last < date
      : ruleDatesOfSeries(series, { start: first, end: date }, timeZone)
          .length >= rule.count;
  return withRule(series, rule, {
    count: hasEnded ? rule.count : undefined,
    until: hasEnded ? rule.until : addDays(date, -1),
    except: rule.except?.filter((skipped) => skipped < date),
    include,
  });
}

/** The first day of a series after its rule moves. */
function moveStart(
  { rule, move }: MovedRule,
  start: NCalendarDate,
): NCalendarDate {
  const step =
    Math.max(1, rule.interval ?? 1) * (rule.frequency === 'yearly' ? 12 : 1);
  // The 31st starts in the next month that has it.
  for (let turn = 0; turn < 48; turn++) {
    const date = move(addMonths(start, turn * step));
    if (date) return date;
  }
  return start;
}

/**
 * Returns what to save when an event changes. Pass the event as it was and as
 * it is now, which can have another title or another rule.
 *
 * For an event that repeats, `scope` says which ones change: only this one,
 * this one and the following ones, or all of them.
 */
export function changeEvent<TData>(
  events: readonly NSchedulerEvent<TData>[],
  {
    previous,
    next,
    scope,
  }: {
    previous: NSchedulerEvent<TData>;
    next: NSchedulerEvent<TData>;
    scope: NSchedulerScope;
  },
  timeZone: string,
): NSchedulerUpdates<TData> {
  if (!isOccurrence(previous)) {
    const origin = next.recurrence && next.occurrenceOf;
    const series = findSeries(events, origin?.id);
    if (!origin || !series) return { save: [next], remove: [] };
    // It leaves its series to have a rule of its own.
    const event = { ...next };
    delete event.occurrenceOf;
    return { save: [event, skipDate(series, origin.date)], remove: [] };
  }
  const { id, date } = previous.occurrenceOf!;
  const series = findSeries(events, id);
  if (!series || scope === 'one') {
    const event = alone({ ...next, id: previous.id });
    return { save: [{ ...event, occurrenceOf: { id, date } }], remove: [] };
  }

  const zone = zoneOfSeries(series, timeZone);
  const first = firstDateOf(series, zone);
  const all = scope === 'all' || date <= startOfSeries(series, zone);
  const changed = changedOf(events, id).filter(
    ({ occurrenceOf }) => all || occurrenceOf!.date >= date,
  );
  const head = all ? [] : [until(series, date, zone)];
  const newId = all ? id : previous.id;

  if (!next.recurrence) {
    return {
      save: [...head, { ...alone(next), id: newId }],
      remove: changed.map((event) => event.id),
    };
  }

  const rule = series.recurrence!;
  const sameRule = next.recurrence === previous.recurrence;
  const newDate = firstDateOf(next, zoneOfSeries(next, timeZone));
  const inRule = (from: NCalendarDate, days: number) =>
    ruleDatesOfSeries(
      series,
      { start: from, end: addDays(from, days) },
      zone,
    ).at(0);
  // To move a day that is not in the rule does not change the others.
  const isOther =
    sameRule && !!rule.include?.includes(date) && !inRule(date, 1);
  const days = isOther ? 0 : daysBetween(date, newDate);
  const moved: MovedRule = isOther
    ? { rule, move: (day) => day }
    : sameRule
      ? moveRule(rule, date, newDate)
      : { rule: next.recurrence, move: (day) => addDays(day, days) };
  const moveOther = (day: NCalendarDate) =>
    isOther && day === date ? newDate : addDays(day, days);
  const include = sameRule
    ? rule.include
        ?.filter((day) => all || day >= date)
        .map(moveOther)
        .sort()
    : next.recurrence.include;
  const last = lastDateOfSeries(series, zone);
  const values = sameRule
    ? {
        count:
          rule.count === undefined || all
            ? rule.count
            : rule.count -
              ruleDatesOfSeries(series, { start: first, end: date }, zone)
                .length,
        // Another time of the day does not lose the last one.
        until:
          last === null
            ? undefined
            : days === 0
              ? last
              : ruleDatesOfSeries(
                  series,
                  { start: first, end: addDays(last, 1) },
                  zone,
                )
                  .slice(-31)
                  .flatMap((day) => moved.move(day) ?? [])
                  .sort()
                  .at(-1),
      }
    : { count: next.recurrence.count, until: next.recurrence.until };
  const except = (rule.except ?? [])
    .filter((day) => all || day > date)
    .flatMap((day) => moved.move(day) ?? []);
  // After a day that is not in the rule, the rule goes on with its next day.
  const following = isOther ? inRule(date, DAYS_TO_NEXT) : newDate;
  const start = all ? moveStart(moved, first) : (following ?? newDate);
  const event = moveEvent(
    { ...next, id: newId },
    { days: daysBetween(newDate, start), minutes: 0 },
    { timeZone: zone, step: 1 },
  );
  const inclusions = new Set(rule.include);
  return {
    save: [
      ...head,
      all || following
        ? withRule(event, moved.rule, { ...values, except, include })
        : onDays(event, include!, zone),
      // The ones that changed alone still take the place of theirs.
      ...changed.flatMap((other) => {
        const { date: old } = other.occurrenceOf!;
        const day = inclusions.has(old) ? moveOther(old) : moved.move(old);
        return day && (!all || day !== other.occurrenceOf!.date)
          ? [{ ...other, occurrenceOf: { id: newId, date: day } }]
          : [];
      }),
    ],
    remove: [],
  };
}

/**
 * Returns what to save and to delete when a person deletes an event. For an
 * event that repeats, `scope` says which ones go away.
 */
export function removeEvent<TData>(
  events: readonly NSchedulerEvent<TData>[],
  { event, scope }: { event: NSchedulerEvent<TData>; scope: NSchedulerScope },
  timeZone: string,
): NSchedulerUpdates<TData> {
  const series = findSeries(events, event.occurrenceOf?.id ?? event.id);
  if (!series) return { save: [], remove: [event.id] };
  const changed = changedOf(events, series.id);
  const date = event.occurrenceOf?.date;
  const zone = zoneOfSeries(series, timeZone);
  const first = startOfSeries(series, zone);
  if (!date || scope === 'all' || (scope === 'following' && date <= first)) {
    return { save: [], remove: [series.id, ...changed.map(({ id }) => id)] };
  }
  if (scope === 'following') {
    return {
      save: [until(series, date, zone)],
      remove: changed
        .filter(({ occurrenceOf }) => occurrenceOf!.date >= date)
        .map(({ id }) => id),
    };
  }
  return {
    save: [skipDate(series, date)],
    remove: changed
      .filter(({ occurrenceOf }) => occurrenceOf!.date === date)
      .map(({ id }) => id),
  };
}

/** Returns a list with some updates: the new events go at the end. */
export function applyUpdates<TData>(
  events: readonly NSchedulerEvent<TData>[],
  { save, remove }: NSchedulerUpdates<TData>,
): NSchedulerEvent<TData>[] {
  const saved = new Map(save.map((event) => [event.id, event]));
  const known = new Set(events.map(({ id }) => id));
  return [
    ...events
      .filter(({ id }) => !remove.includes(id))
      .map((event) => saved.get(event.id) ?? event),
    ...save.filter(({ id }) => !known.has(id)),
  ];
}

/**
 * Returns the updates that undo others. Pass the events as they were before
 * those updates.
 */
export function revertUpdates<TData>(
  events: readonly NSchedulerEvent<TData>[],
  { save, remove }: NSchedulerUpdates<TData>,
): NSchedulerUpdates<TData> {
  const changed = new Set([...save.map(({ id }) => id), ...remove]);
  const known = new Set(events.map(({ id }) => id));
  return {
    save: events.filter(({ id }) => changed.has(id)),
    remove: save.map(({ id }) => id).filter((id) => !known.has(id)),
  };
}
