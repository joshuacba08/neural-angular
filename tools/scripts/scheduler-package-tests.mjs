import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';
import { Component } from '@angular/core';
import {
  bootstrapApplication,
  provideClientHydration,
} from '@angular/platform-browser';
import {
  provideServerRendering,
  renderApplication,
} from '@angular/platform-server';

const load = (name) =>
  import(
    pathToFileURL(resolve(`packages/scheduler/dist/fesm2022/${name}.mjs`)).href
  );
const core = await load('neuralangular-angular-scheduler-core');
const scheduler = await load('neuralangular-angular-scheduler');

const {
  addDays,
  addMonths,
  calendarDateToUtc,
  createSchedulerFormatter,
  daysBetween,
  fitsLimits,
  fromZonedTime,
  groupByDay,
  isCalendarDate,
  isoWeekNumber,
  layoutDay,
  layoutRow,
  minutesOf,
  moveEvent,
  resizeEvent,
  shiftDate,
  spanOf,
  startOfWeek,
  toAllDayEvent,
  toCalendarDate,
  toTimedEvent,
  toZonedTime,
  visibleRange,
  weeksOf,
} = core;

// 1. Calendar dates
assert.equal(addDays('2026-12-31', 1), '2027-01-01');
assert.equal(addDays('2028-03-01', -1), '2028-02-29');
assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
assert.equal(addMonths('2027-01-31', -2), '2026-11-30');
assert.equal(daysBetween('2027-01-01', '2028-01-01'), 365);
assert.equal(startOfWeek('2027-01-01', 1), '2026-12-28');
assert.equal(startOfWeek('2027-01-03', 0), '2027-01-03');
assert.equal(isoWeekNumber('2027-01-01'), 53);
assert.equal(isoWeekNumber('2027-01-04'), 1);
assert.equal(isoWeekNumber('2024-12-30'), 1);
assert.ok(isCalendarDate('2028-02-29'));
for (const value of ['2027-02-29', '2027-1-1', '2027-13-01', '', '2027-01-01T00:00']) {
  assert.ok(!isCalendarDate(value), value);
}
assert.throws(() => calendarDateToUtc('01/02/2027'), /YYYY-MM-DD/);
assert.equal(minutesOf('24:00'), 1440);
for (const value of ['24:01', '9:00', '10:60', '']) {
  assert.throws(() => minutesOf(value), /HH:mm/, value);
}

// 2. Time zones
const iso = (date, minutes, zone) => fromZonedTime(date, minutes, zone).toISOString();
assert.equal(iso('2027-01-15', 540, 'America/Lima'), '2027-01-15T14:00:00.000Z');
assert.equal(iso('2027-01-15', 540, 'Asia/Kolkata'), '2027-01-15T03:30:00.000Z');
assert.equal(iso('2027-01-15', 1440, 'UTC'), '2027-01-16T00:00:00.000Z');
assert.equal(toCalendarDate(new Date('2027-01-01T02:00:00Z'), 'America/Lima'), '2026-12-31');
assert.equal(toCalendarDate(new Date('2026-12-31T16:00:00Z'), 'Asia/Tokyo'), '2027-01-01');
// New York skips from 2:00 to 3:00 on March 14, 2027.
assert.equal(iso('2027-03-14', 150, 'America/New_York'), '2027-03-14T07:30:00.000Z');
assert.equal(iso('2027-03-14', 90, 'America/New_York'), '2027-03-14T06:30:00.000Z');
assert.equal(iso('2027-03-14', 240, 'America/New_York'), '2027-03-14T08:00:00.000Z');
// It repeats from 1:00 to 2:00 on November 7. The first one counts.
assert.equal(iso('2027-11-07', 90, 'America/New_York'), '2027-11-07T05:30:00.000Z');
assert.equal(iso('2027-11-07', 120, 'America/New_York'), '2027-11-07T07:00:00.000Z');
// Every hour of a year goes to the clock and back.
for (const zone of ['Europe/Madrid', 'Australia/Lord_Howe', 'America/Sao_Paulo', 'Africa/Casablanca']) {
  for (let day = 0; day < 365; day += 1) {
    const date = addDays('2027-01-01', day);
    const instant = fromZonedTime(date, 720, zone);
    assert.deepEqual(toZonedTime(instant, zone), { date, minutes: 720 }, `${zone} ${date}`);
  }
}
assert.throws(() => toZonedTime(new Date(), 'Nowhere/City'), RangeError);

// 3. Days of each view
const options = { firstDayOfWeek: 0, weekdays: [0, 1, 2, 3, 4, 5, 6], dayCount: 1, agendaDays: 30 };
const month = visibleRange('month', '2027-01-20', options);
assert.deepEqual([month.start, month.end, month.days.length], ['2026-12-27', '2027-02-07', 42]);
// February 2026 starts on Sunday and has four exact weeks.
assert.equal(visibleRange('month', '2026-02-10', options).days.length, 28);
const workWeek = { ...options, firstDayOfWeek: 1, weekdays: [1, 2, 3, 4, 5] };
assert.deepEqual(visibleRange('week', '2027-01-02', workWeek).days, [
  '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01',
]);
assert.ok(weeksOf(visibleRange('month', '2027-01-20', workWeek), 1).every((week) => week.length === 5));
// Saturday has no place, so the day view shows Monday and moves over the weekend.
assert.deepEqual(visibleRange('day', '2027-01-02', workWeek).days, ['2027-01-04']);
assert.equal(shiftDate('day', '2027-01-04', -1, workWeek), '2027-01-01');
assert.equal(shiftDate('day', '2027-01-01', 1, workWeek), '2027-01-04');
const threeDays = { ...options, dayCount: 3 };
assert.deepEqual(visibleRange('day', '2027-01-01', threeDays).days, ['2027-01-01', '2027-01-02', '2027-01-03']);
assert.equal(shiftDate('day', '2027-01-01', 1, threeDays), '2027-01-04');
assert.equal(shiftDate('day', '2027-01-04', -1, threeDays), '2027-01-01');
assert.equal(shiftDate('month', '2027-01-31', 1, options), '2027-02-28');
assert.equal(shiftDate('week', '2027-01-01', -1, options), '2026-12-25');
assert.equal(shiftDate('agenda', '2027-01-01', 1, options), '2027-01-31');

// 4. Events in a time zone
const timed = (id, start, end) => ({ id, title: id, start: new Date(start), end: new Date(end) });
const allDay = (id, start, end) => ({ id, title: id, allDay: true, start, end });
const span = (event, zone = 'UTC') => spanOf(event, zone);
const midnight = span(timed('late', '2027-01-01T22:00Z', '2027-01-02T00:00Z'));
assert.deepEqual([midnight.startDate, midnight.lastDate, midnight.endMinutes], ['2027-01-01', '2027-01-01', 1440]);
assert.equal(span(timed('late', '2027-01-01T22:00Z', '2027-01-02T00:00Z'), 'Asia/Tokyo').startDate, '2027-01-02');
assert.ok(span(timed('long', '2027-01-01T09:00Z', '2027-01-02T09:00Z')).wholeDays);
// An all-day event has the same days everywhere.
for (const zone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
  const holiday = span(allDay('holiday', '2027-01-15', '2027-01-17'), zone);
  assert.deepEqual([holiday.startDate, holiday.lastDate], ['2027-01-15', '2027-01-16']);
}
assert.equal(span(allDay('empty', '2027-01-15', '2027-01-15')).lastDate, '2027-01-15');
const reversed = span(timed('reversed', '2027-01-02T09:00Z', '2027-01-01T09:00Z'));
assert.deepEqual([reversed.startDate, reversed.lastDate], ['2027-01-02', '2027-01-02']);

// 5. Rows of days
const week = visibleRange('week', '2027-01-03', options).days;
const at = (id, day, hour) => timed(id, `${day}T${hour}:00Z`, `${day}T${hour}:30Z`);
const row = (events, lanes = 3) => layoutRow(events.map((event) => span(event)), week, lanes);
const crossing = row([allDay('crossing', '2027-01-01', '2027-01-20')]).segments[0];
assert.deepEqual(
  [crossing.column, crossing.columns, crossing.continuesBefore, crossing.continuesAfter],
  [0, 7, true, true],
);
assert.equal(row([allDay('before', '2027-01-01', '2027-01-03')]).segments.length, 0);
// Three events fit. With four, the last line says how many are hidden.
const day = '2027-01-05';
assert.deepEqual(row([at('a', day, '08'), at('b', day, '09'), at('c', day, '10')]).hidden[2], 0);
const busy = row([at('a', day, '08'), at('b', day, '09'), at('c', day, '10'), at('d', day, '11')]);
assert.deepEqual(busy.segments.map((segment) => segment.span.event.id), ['a', 'b']);
assert.deepEqual([busy.hidden[2], busy.lanes, busy.days[2].length], [2, 3, 4]);
// A bar without a place in one of its days is hidden in all of them.
const barred = row([
  allDay('one', day, '2027-01-08'), allDay('two', day, '2027-01-08'), allDay('bar', day, '2027-01-08'), at('x', '2027-01-07', '09'),
]);
assert.deepEqual(barred.hidden, [0, 0, 1, 1, 2, 0, 0]);
for (const layout of [busy, barred]) {
  layout.days.forEach((all, index) => {
    const shown = layout.segments.filter((s) => index >= s.column && index < s.column + s.columns);
    assert.equal(shown.length + layout.hidden[index], all.length);
  });
}

// 6. Hours of a day
const hours = (events, extra = {}) =>
  layoutDay(events.map((event) => span(event)), '2027-01-05', { start: 0, end: 1440, minimum: 20, ...extra });
const t = (id, from, to) => timed(id, `2027-01-05T${from}Z`, `2027-01-05T${to}Z`);
const byId = (segments) => Object.fromEntries(segments.map((s) => [s.span.event.id, s]));
let placed = byId(hours([t('a', '09:00', '12:00'), t('b', '09:30', '10:30'), t('c', '10:30', '11:00'), t('d', '12:00', '13:00')]));
assert.deepEqual([placed.a.offset, placed.a.size], [0, 0.5]);
assert.deepEqual([placed.b.offset, placed.c.offset], [0.5, 0.5]);
assert.deepEqual([placed.d.offset, placed.d.size], [0, 1]);
placed = byId(hours([t('a', '09:00', '12:00'), t('b', '09:00', '10:00'), t('c', '09:00', '10:00'), t('e', '11:00', '12:00')]));
assert.ok(Math.abs(placed.e.size - 2 / 3) < 1e-9, 'It uses the free space.');
// Nothing overlaps, in many different days.
let seed = 7;
const random = (max) => (seed = (seed * 48271) % 2147483647) % max;
for (let round = 0; round < 200; round++) {
  const events = Array.from({ length: 12 }, (_, index) => {
    const start = random(1400);
    return { id: `${index}`, title: '', start: new Date(Date.UTC(2027, 0, 5, 0, start)), end: new Date(Date.UTC(2027, 0, 5, 0, start + random(240))) };
  });
  const segments = hours(events);
  assert.equal(segments.length, 12);
  for (const a of segments) {
    assert.ok(a.offset + a.size <= 1 + 1e-9 && a.end <= 1440);
    for (const b of segments) {
      if (a === b || a.start >= b.end || b.start >= a.end) continue;
      assert.ok(a.offset + a.size <= b.offset + 1e-9 || b.offset + b.size <= a.offset + 1e-9);
    }
  }
}
const night = hours([timed('night', '2027-01-04T22:00Z', '2027-01-05T02:00Z')])[0];
assert.deepEqual([night.start, night.end, night.continuesBefore], [0, 120, true]);
const office = { start: 480, end: 1080 };
assert.equal(hours([t('early', '05:00', '08:00')], office).length, 0);
assert.equal(hours([t('late', '18:00', '19:00')], office).length, 0);
const cut = hours([t('cut', '07:00', '09:00')], office)[0];
assert.deepEqual([cut.start, cut.end, cut.continuesBefore], [480, 540, true]);

// 7. Agenda
const agenda = groupByDay(
  [at('late', day, '10'), at('early', day, '08'), allDay('trip', '2027-01-04', '2027-01-06')].map((event) => span(event)),
  week,
);
assert.deepEqual(agenda.map(({ date }) => date), ['2027-01-04', '2027-01-05']);
assert.deepEqual(agenda[1].spans.map(({ event }) => event.id), ['trip', 'early', 'late']);

// 8. Texts of the dates
const spaces = (text) => text.replace(/[\u2000-\u200a\u202f\u00a0]/g, ' ');
const english = createSchedulerFormatter({ locale: 'en-US', timeZone: 'America/Lima' });
assert.equal(spaces(english.time(new Date('2027-01-01T14:30Z'))), '9:30 AM');
assert.equal(english.fullDate('2027-01-01'), 'Friday, January 1, 2027');
assert.equal(english.month('2027-01-31'), 'January 2027');
assert.equal(spaces(english.event(allDay('x', '2027-01-15', '2027-01-16'))), 'Jan 15, 2027');
assert.equal(spaces(english.event(allDay('x', '2027-01-15', '2027-01-17'))), 'Jan 15 – 16, 2027');
const day24 = createSchedulerFormatter({ locale: 'en-US', timeZone: 'UTC', hourCycle: 'h23' });
assert.equal(day24.clock(0), '00:00');
assert.equal(createSchedulerFormatter({ locale: 'ja', timeZone: 'UTC' }).dayNumber('2027-01-05'), '5');
// Thai and Persian use another calendar by default. The days must match the grid.
assert.match(createSchedulerFormatter({ locale: 'th', timeZone: 'UTC' }).month('2027-01-05'), /2027/);

// 9. Messages
const { N_SCHEDULER_MESSAGES_EN, N_SCHEDULER_MESSAGES_ES } = scheduler;
assert.deepEqual(Object.keys(N_SCHEDULER_MESSAGES_ES).sort(), Object.keys(N_SCHEDULER_MESSAGES_EN).sort());

// 10. Move and resize
const york = { timeZone: 'America/New_York', step: 30 };
const utc = { timeZone: 'UTC', step: 30 };
const dates = ({ start, end }) => [start, end].map((value) => (typeof value === 'string' ? value : value.toISOString().slice(0, 16)));
const meeting = { ...timed('meeting', '2027-03-12T14:00Z', '2027-03-12T15:00Z'), data: { room: 2 } };
// The clock changes on March 14: 9:00 in New York is another moment.
const afterChange = moveEvent(meeting, { days: 3, minutes: 0 }, york);
assert.deepEqual(dates(afterChange), ['2027-03-15T13:00', '2027-03-15T14:00']);
assert.deepEqual(afterChange.data, { room: 2 });
assert.deepEqual(dates(meeting), ['2027-03-12T14:00', '2027-03-12T15:00'], 'It does not change the event of the app.');
// A short event lasts the same, and a long one ends at the same time of the clock.
const shift = { days: 1, minutes: 0 };
assert.deepEqual(dates(moveEvent(timed('n', '2027-03-13T03:00Z', '2027-03-13T09:00Z'), shift, york)), ['2027-03-14T03:00', '2027-03-14T09:00']);
assert.deepEqual(dates(moveEvent(timed('l', '2027-03-11T14:00Z', '2027-03-13T14:00Z'), shift, york)), ['2027-03-12T14:00', '2027-03-14T13:00']);
// The days do not touch the minutes, and the time goes to the lines.
const odd = timed('odd', '2027-01-05T09:10Z', '2027-01-05T09:55Z');
assert.deepEqual(dates(moveEvent(odd, shift, utc)), ['2027-01-06T09:10', '2027-01-06T09:55']);
assert.deepEqual(dates(moveEvent(odd, { days: 0, minutes: 30 }, utc)), ['2027-01-05T09:30', '2027-01-05T10:15']);
assert.deepEqual(dates(moveEvent(odd, { days: 0, minutes: -900 }, utc)), ['2027-01-05T00:00', '2027-01-05T00:45']);
assert.deepEqual(dates(moveEvent(odd, { days: 0, minutes: 2000 }, utc)), ['2027-01-05T23:30', '2027-01-06T00:15']);
const trip = allDay('trip', '2027-01-05', '2027-01-08');
assert.deepEqual(dates(moveEvent(trip, { days: -5, minutes: 0 }, utc)), ['2026-12-31', '2027-01-03']);
const resize = (event, edge, days, minutes) => dates(resizeEvent(event, edge, { days, minutes }, utc));
assert.deepEqual(resize(trip, 'end', 2, 0), ['2027-01-05', '2027-01-10']);
assert.deepEqual(resize(trip, 'end', -9, 0), ['2027-01-05', '2027-01-06']);
assert.deepEqual(resize(trip, 'start', 9, 0), ['2027-01-07', '2027-01-08']);
assert.deepEqual(resize(odd, 'end', 0, 60), ['2027-01-05T09:10', '2027-01-05T11:00']);
assert.deepEqual(resize(odd, 'end', 0, -300), ['2027-01-05T09:10', '2027-01-05T09:40']);
assert.deepEqual(resize(odd, 'start', 0, 300), ['2027-01-05T09:25', '2027-01-05T09:55']);
assert.deepEqual(resize(timed('late', '2027-01-05T22:00Z', '2027-01-06T00:00Z'), 'end', 0, -60), ['2027-01-05T22:00', '2027-01-05T23:00']);
assert.deepEqual(dates(toAllDayEvent(odd, '2027-01-09')), ['2027-01-09', '2027-01-10']);
const timedTrip = toTimedEvent(trip, '2027-01-09', 540, 60, 'America/Lima');
assert.deepEqual([timedTrip.allDay, ...dates(timedTrip)], [false, '2027-01-09T14:00', '2027-01-09T15:00']);
const fits = (event, limits, others = []) => fitsLimits(event, others, { allowOverlap: true, ...limits }, 'UTC');
assert.ok(fits(trip, { min: '2027-01-05', max: '2027-01-07' }));
assert.ok(!fits(trip, { min: '2027-01-06' }) && !fits(trip, { max: '2027-01-06' }));
const alone = { allowOverlap: false };
const next = timed('next', '2027-01-05T09:55Z', '2027-01-05T11:00Z');
assert.ok(fits(odd, alone, [odd, next, trip]), 'The end is free, and a trip is not a meeting.');
assert.ok(!fits(moveEvent(odd, { days: 0, minutes: 30 }, utc), alone, [odd, next]));

// 11. Resources
const rangeOptions = { firstDayOfWeek: 0, weekdays: [0, 1, 2, 3, 4, 5, 6], dayCount: 1, agendaDays: 30 };
const { layoutTimeline, reassignEvent, resourceRows, sameResources, summarizeTimeline, timelinePosition } = core;
const rooms = [
  { id: 'a', title: 'A', parentId: 'north' },
  { id: 'north', title: 'North' },
  { id: 'floor', title: 'Floor', parentId: 'north' },
  { id: 'b', title: 'B', parentId: 'floor' },
  { id: 'van', title: 'Van', parentId: 'nowhere' },
];
const rowsOf = (options) =>
  resourceRows(rooms, { visible: null, collapsed: [], ...options }).map(({ id, depth, assignable }) => `${id}${depth}${assignable ? '' : '-'}`);
assert.deepEqual(rowsOf({}), ['north0-', 'a1', 'floor1-', 'b2', 'van0']);
assert.deepEqual(rowsOf({ collapsed: ['floor', 'a'] }), ['north0-', 'a1', 'floor1-', 'van0']);
assert.deepEqual(rowsOf({ visible: ['b'] }), ['north0-', 'floor1-', 'b2']);
assert.deepEqual(resourceRows(rooms, { visible: ['b', 'van'], collapsed: ['north'] })[0].members, ['b']);
const loop = [{ id: 'x', title: 'X', parentId: 'y' }, { id: 'y', title: 'Y', parentId: 'x' }];
assert.equal(resourceRows(loop, { visible: null, collapsed: [] }).length, 2, 'A group inside itself does not hide anything.');
const booked = { ...timed('k', '2027-01-05T09:00Z', '2027-01-05T10:00Z'), resourceIds: ['a', 'b'] };
assert.deepEqual(reassignEvent(booked, 'a', 'van').resourceIds, ['van', 'b']);
assert.deepEqual(reassignEvent(booked, 'a', 'b').resourceIds, ['b']);
assert.deepEqual(reassignEvent(booked, 'b', null).resourceIds, ['a']);
assert.deepEqual(reassignEvent(odd, null, 'a').resourceIds, ['a']);
assert.ok(sameResources(booked, { ...booked, resourceIds: ['b', 'a'] }) && !sameResources(booked, odd));
// Two events at the same time only collide in the same resource.
const other = { ...booked, id: 'other', resourceIds: ['van'] };
assert.ok(fits(booked, alone, [other]) && fits(booked, alone, [{ ...odd, resourceIds: [] }]));
assert.ok(!fits(booked, alone, [{ ...other, resourceIds: ['b'] }]));

// 12. Timelines
const axis = { days: ['2027-01-04', '2027-01-05'], slots: [480, 540, 600, 660], slotMinutes: 60 };
const place = (events, on = axis) => {
  const { segments, lanes } = layoutTimeline(events.map((event) => spanOf(event, 'UTC')), on);
  return [lanes, ...segments.map(({ span, start, end, lane, continuesBefore, continuesAfter }) =>
    [span.event.id, start, end, lane, `${continuesBefore ? '<' : ''}${continuesAfter ? '>' : ''}`])];
};
assert.deepEqual(place([timed('a', '2027-01-04T09:00Z', '2027-01-04T10:30Z'), timed('b', '2027-01-04T10:00Z', '2027-01-04T11:00Z'), timed('c', '2027-01-04T10:30Z', '2027-01-04T11:00Z')]),
  [2, ['a', 1, 2.5, 0, ''], ['b', 2, 3, 1, ''], ['c', 2.5, 3, 0, '']]);
assert.deepEqual(place([timed('early', '2027-01-04T05:00Z', '2027-01-04T07:00Z'), timed('over', '2027-01-04T20:00Z', '2027-01-05T06:00Z')]), [0], 'They are out of the hours.');
assert.deepEqual(place([timed('long', '2027-01-03T12:00Z', '2027-01-05T09:00Z'), timed('dot', '2027-01-05T11:55Z', '2027-01-05T12:00Z')]),
  [1, ['long', 0, 5, 0, '<'], ['dot', 7.5, 8, 0, '']]);
const byDay = { days: axis.days, slots: [0], slotMinutes: 1440 };
assert.deepEqual(place([timed('a', '2027-01-04T09:00Z', '2027-01-04T10:00Z'), allDay('t', '2027-01-04', '2027-01-09')], byDay), [2, ['t', 0, 2, 0, '>'], ['a', 0, 1, 1, '']]);
assert.equal(timelinePosition(axis, '2027-01-05', 570), 5.5);
assert.equal(timelinePosition(axis, '2027-01-05', 720), null);
assert.deepEqual(summarizeTimeline([{ start: 2, end: 3 }, { start: 0, end: 1 }, { start: 0.5, end: 2 }]), [{ start: 0, end: 2, count: 2 }, { start: 2, end: 3, count: 1 }]);
assert.equal(core.visibleRange('timeline-month', '2027-02-10', { ...rangeOptions, weekdays: [1, 2, 3, 4, 5] }).days.length, 20);
assert.equal(core.visibleRange('timeline-day', '2027-01-04', { ...rangeOptions, timelineDays: 14 }).days.length, 14);
assert.equal(core.shiftDate('timeline-day', '2027-01-04', 1, { ...rangeOptions, timelineDays: 14 }), '2027-01-18');
// In a timeline the minutes go over midnight.
assert.deepEqual(dates(moveEvent(booked, { days: 1, minutes: -600 }, { ...utc, acrossDays: true })), ['2027-01-05T23:00', '2027-01-06T00:00']);

// 13. Events that repeat. The rules are the examples of RFC 5545.
const NEW_YORK = 'America/New_York';
const series = (start, rule, extra) => {
  const from = fromZonedTime(start, 540, NEW_YORK);
  return { id: 's', title: 'S', start: from, end: new Date(from.getTime() + 3_600_000), recurrence: { ...core.parseRecurrence(rule), ...extra } };
};
const daysOf = (events, period, zone = NEW_YORK) =>
  core.expandEvents([events].flat(), period, zone).map((event) => spanOf(event, zone).startDate).join(' ');
const RFC = [
  ['1997-09-02', 'FREQ=DAILY;COUNT=3', '1997-09-02 1997-09-03 1997-09-04'],
  ['1997-12-20', 'FREQ=DAILY;UNTIL=19971224T000000Z', '1997-12-20 1997-12-21 1997-12-22 1997-12-23'],
  ['1997-09-02', 'FREQ=DAILY;INTERVAL=10;COUNT=3', '1997-09-02 1997-09-12 1997-09-22'],
  ['1997-09-01', 'FREQ=WEEKLY;INTERVAL=2;WKST=SU;UNTIL=19971010T000000Z;BYDAY=MO,WE,FR', '1997-09-01 1997-09-03 1997-09-05 1997-09-15 1997-09-17 1997-09-19 1997-09-29 1997-10-01 1997-10-03'],
  ['1997-08-05', 'FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO', '1997-08-05 1997-08-10 1997-08-19 1997-08-24'],
  ['1997-08-05', 'FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU', '1997-08-05 1997-08-17 1997-08-19 1997-08-31'],
  ['1997-09-05', 'FREQ=MONTHLY;COUNT=4;BYDAY=1FR', '1997-09-05 1997-10-03 1997-11-07 1997-12-05'],
  ['1997-09-07', 'FREQ=MONTHLY;INTERVAL=2;COUNT=6;BYDAY=1SU,-1SU', '1997-09-07 1997-09-28 1997-11-02 1997-11-30 1998-01-04 1998-01-25'],
  ['1997-09-22', 'FREQ=MONTHLY;COUNT=4;BYDAY=-2MO', '1997-09-22 1997-10-20 1997-11-17 1997-12-22'],
  ['1997-09-28', 'FREQ=MONTHLY;COUNT=6;BYMONTHDAY=-3', '1997-09-28 1997-10-29 1997-11-28 1997-12-29 1998-01-29 1998-02-26'],
  ['1997-09-30', 'FREQ=MONTHLY;COUNT=6;BYMONTHDAY=1,-1', '1997-09-30 1997-10-01 1997-10-31 1997-11-01 1997-11-30 1997-12-01'],
  ['2007-01-15', 'FREQ=MONTHLY;BYMONTHDAY=15,30;COUNT=5', '2007-01-15 2007-01-30 2007-02-15 2007-03-15 2007-03-30'],
  ['1997-09-04', 'FREQ=MONTHLY;COUNT=3;BYDAY=TU,WE,TH;BYSETPOS=3', '1997-09-04 1997-10-07 1997-11-06'],
  ['1997-09-29', 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-2;COUNT=5', '1997-09-29 1997-10-30 1997-11-27 1997-12-30 1998-01-29'],
  ['1997-06-10', 'FREQ=YEARLY;COUNT=4;BYMONTH=6,7', '1997-06-10 1997-07-10 1998-06-10 1998-07-10'],
  ['1996-11-05', 'FREQ=YEARLY;INTERVAL=4;BYMONTH=11;BYDAY=TU;BYMONTHDAY=2,3,4,5,6,7,8;COUNT=3', '1996-11-05 2000-11-07 2004-11-02'],
  // A month without the day has no event.
  ['2027-01-31', 'FREQ=MONTHLY;COUNT=4', '2027-01-31 2027-03-31 2027-05-31 2027-07-31'],
  ['2024-02-29', 'FREQ=YEARLY;COUNT=2', '2024-02-29 2028-02-29'],
];
for (const [start, rule, expected] of RFC) {
  assert.equal(daysOf(series(start, rule), { start: '1990-01-01', end: '2040-01-01' }), expected, rule);
  // The same days come out when the view starts later, which skips the first periods.
  const all = expected.split(' ');
  const late = { start: all[2] ?? all[1], end: '2040-01-01' };
  assert.equal(daysOf(series(start, rule), late), all.slice(all[2] ? 2 : 1).join(' '), `late ${rule}`);
  const again = core.formatRecurrence(core.parseRecurrence(rule));
  assert.deepEqual(core.parseRecurrence(again), core.parseRecurrence(rule), again);
}
assert.equal(
  daysOf(series('1997-09-02', 'RRULE:FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13', { except: ['1997-09-02'] }), { start: '1997-01-01', end: '2000-11-01' }),
  '1998-02-13 1998-03-13 1998-11-13 1999-08-13 2000-10-13',
);
assert.equal(daysOf(series('2020-01-01', 'FREQ=DAILY;INTERVAL=3'), { start: '2027-01-04', end: '2027-01-11' }), '2027-01-06 2027-01-09');
assert.deepEqual(core.parseRecurrence('FREQ=WEEKLY;UNTIL=20270301'), { frequency: 'weekly', until: '2027-03-01' });
for (const [rule, error] of [
  ['', /needs FREQ/], ['FREQ=HOURLY', /needs FREQ/], ['FREQ=DAILY;BYHOUR=9', /BYHOUR, which the scheduler does not support/],
  ['FREQ=WEEKLY;BYDAY=1MO', /by month or by year/], ['FREQ=WEEKLY;BYDAY=XX', /wrong BYDAY/], ['FREQ=DAILY;COUNT=0', /wrong COUNT/],
  ['FREQ=DAILY;COUNT=2;UNTIL=20270101', /COUNT and UNTIL/], ['FREQ=YEARLY;BYDAY=MO', /needs BYMONTH/], ['FREQ=MONTHLY;BYMONTHDAY=32', /wrong BYMONTHDAY/],
  ['FREQ=DAILY;UNTIL=2027', /wrong UNTIL/], ['FREQ=DAILY;FREQ=DAILY', /twice/], ['FREQ', /without a value/],
]) assert.throws(() => core.parseRecurrence(rule), error, rule);
// It is 9:00 all year, in the time zone of the rule.
const daily = series('2027-03-12', 'FREQ=DAILY', { timeZone: NEW_YORK });
const clock = core.expandEvents([daily], { start: '2027-03-13', end: '2027-03-15' }, 'UTC');
assert.deepEqual(clock.map(({ start }) => start.toISOString()), ['2027-03-13T14:00:00.000Z', '2027-03-14T13:00:00.000Z']);
assert.deepEqual(clock[0].occurrenceOf, { id: 's', date: '2027-03-13' });
assert.equal(clock[0].id, 's@2027-03-13');
assert.ok(core.isSeries(daily) && !core.isOccurrence(daily) && core.isOccurrence(clock[0]));
// A long one started before the days of the view.
const onCall = { id: 'long', title: 'L', allDay: true, start: '2027-01-01', end: '2027-01-04', recurrence: { frequency: 'weekly' } };
assert.equal(daysOf(onCall, { start: '2027-01-10', end: '2027-01-11' }, 'UTC'), '2027-01-08');
assert.equal(daysOf(onCall, { start: '2027-01-11', end: '2027-01-12' }, 'UTC'), '');

// 14. One occurrence, the following ones or all of them
const MONTH = { start: '2027-01-01', end: '2027-02-15' };
const weekly = {
  id: 'w', title: 'W', start: new Date('2027-01-04T14:00Z'), end: new Date('2027-01-04T15:00Z'),
  recurrence: { frequency: 'weekly', weekdays: [1, 3], count: 8, except: ['2027-01-13'] },
};
const NY = NEW_YORK;
const edited = (list, date, scope, change, zone = NY) => {
  const previous = core.expandEvents(list, MONTH, zone).find(({ occurrenceOf }) => occurrenceOf?.date === date);
  const updates = core.changeEvent(list, { previous, next: change(previous), scope }, zone);
  return [core.applyUpdates(list, updates), updates];
};
const on = (list, zone = NY) => core.expandEvents(list, MONTH, zone).map((event) => `${spanOf(event, zone).startDate.slice(5)}T${spanOf(event, zone).startMinutes / 60}`).sort().join(' ');
const later = (days, minutes) => (event) => moveEvent(event, { days, minutes }, { timeZone: NY, step: 15 });
assert.equal(on([weekly]), '01-04T9 01-06T9 01-11T9 01-18T9 01-20T9 01-25T9 01-27T9');
const [single] = edited([weekly], '2027-01-11', 'one', later(1, 60));
assert.equal(on(single), '01-04T9 01-06T9 01-12T10 01-18T9 01-20T9 01-25T9 01-27T9');
assert.equal(single.length, 2);
assert.deepEqual(single[1].occurrenceOf, { id: 'w', date: '2027-01-11' });
assert.ok(!('recurrence' in single[1]));
const [following, { save }] = edited(single, '2027-01-18', 'following', later(1, 60));
assert.equal(on(following), '01-04T9 01-06T9 01-12T10 01-19T10 01-21T10 01-26T10 01-28T10');
assert.equal(save.length, 2);
assert.equal(save[0].recurrence.until, '2027-01-17');
assert.ok(!('count' in save[0].recurrence));
assert.equal(save[1].recurrence.count, 4);
const [all] = edited(single, '2027-01-20', 'all', later(1, 60));
assert.equal(on(all), '01-05T10 01-07T10 01-12T10 01-19T10 01-21T10 01-26T10 01-28T10');
assert.deepEqual(all[0].recurrence.except, ['2027-01-14']);
assert.equal(all[0].id, 'w');
assert.equal(all[1].occurrenceOf.date, '2027-01-12', 'The one that changed alone still takes the place of its own.');
assert.equal(on(edited([weekly], '2027-01-04', 'following', later(0, 60))[0]), on(edited([weekly], '2027-01-04', 'all', later(0, 60))[0]));
// A title for all of them does not move them, and each one can stop repeating.
const [named] = edited([weekly], '2027-01-20', 'all', (event) => ({ ...event, title: 'New' }));
assert.equal(on(named), on([weekly]));
assert.equal(named[0].title, 'New');
assert.deepEqual(named[0].recurrence, weekly.recurrence);
const [once] = edited([weekly], '2027-01-20', 'following', (event) => ({ ...event, recurrence: undefined }));
assert.equal(on(once), '01-04T9 01-06T9 01-11T9 01-18T9 01-20T9');
const [monthly] = edited([weekly], '2027-01-20', 'following', (event) => ({ ...event, recurrence: { frequency: 'daily', count: 2 } }));
assert.equal(on(monthly), '01-04T9 01-06T9 01-11T9 01-18T9 01-20T9 01-21T9');
// To undo leaves the list as it was: after a change, a new event, a series in two and a removed one.
const sorted = (list) => [...list].sort((a, b) => a.id.localeCompare(b.id));
for (const updates of [
  core.changeEvent(single, { previous: core.occurrencesBetween([weekly], { start: '2027-01-20', end: '2027-01-21' }, NY)[0], next: later(1, 60)(core.occurrencesBetween([weekly], { start: '2027-01-20', end: '2027-01-21' }, NY)[0]), scope: 'following' }, NY),
  core.removeEvent(single, { event: single[1], scope: 'one' }, NY),
  { save: [{ ...weekly, title: 'New' }, { ...weekly, id: 'other' }], remove: [single[1].id] },
]) {
  const changed = core.applyUpdates(single, updates);
  assert.notDeepEqual(sorted(changed), sorted(single));
  assert.deepEqual(sorted(core.applyUpdates(changed, core.revertUpdates(single, updates))), sorted(single));
}
// One that changed alone can have a rule of its own.
const own = core.applyUpdates(single, core.changeEvent(single, { previous: single[1], next: { ...single[1], recurrence: { frequency: 'daily', count: 2 } }, scope: 'one' }, NY));
assert.equal(on(own), '01-04T9 01-06T9 01-12T10 01-13T10 01-18T9 01-20T9 01-25T9 01-27T9');
// The rules by month go to the new day.
const YEAR = { start: '2027-01-01', end: '2027-07-01' };
const monthlyTo = (start, rule, date, days, scope = 'all') => {
  const list = [series(start, rule)];
  const previous = core.expandEvents(list, YEAR, NY).find(({ occurrenceOf }) => occurrenceOf.date === date);
  const result = core.applyUpdates(list, core.changeEvent(list, { previous, next: later(days, 0)(previous), scope }, NY));
  return core.expandEvents(result, YEAR, NY).map((event) => spanOf(event, NY).startDate.slice(5)).sort().join(' ');
};
assert.equal(monthlyTo('2027-01-15', 'FREQ=MONTHLY;COUNT=3', '2027-02-15', 2), '01-17 02-17 03-17');
assert.equal(monthlyTo('2027-01-15', 'FREQ=MONTHLY;BYMONTHDAY=15;COUNT=3', '2027-02-15', 2, 'following'), '01-15 02-17 03-17');
assert.equal(monthlyTo('2027-01-12', 'FREQ=MONTHLY;BYDAY=2TU;COUNT=3', '2027-02-09', 1), '01-13 02-10 03-10');
assert.equal(monthlyTo('2027-01-31', 'FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=3', '2027-02-28', -1), '01-30 02-27 03-30');
assert.equal(monthlyTo('2027-01-30', 'FREQ=MONTHLY;COUNT=3', '2027-03-30', 1), '01-31 03-31 05-31');
assert.equal(monthlyTo('2027-01-15', 'FREQ=MONTHLY;UNTIL=20270315', '2027-02-15', 2), '01-17 02-17 03-17');
// Delete
const without = (list, date, scope) => {
  const event = core.expandEvents(list, MONTH, NY).find(({ occurrenceOf }) => occurrenceOf?.date === date);
  return on(core.applyUpdates(list, core.removeEvent(list, { event, scope }, NY)));
};
assert.equal(without(single, '2027-01-18', 'one'), '01-04T9 01-06T9 01-12T10 01-20T9 01-25T9 01-27T9');
assert.equal(without(single, '2027-01-11', 'one'), '01-04T9 01-06T9 01-18T9 01-20T9 01-25T9 01-27T9', 'The day of the one that changed does not come back.');
assert.equal(without(single, '2027-01-11', 'following'), '01-04T9 01-06T9');
assert.equal(without(single, '2027-01-18', 'all'), '');
assert.deepEqual(core.removeEvent([booked], { event: booked, scope: 'one' }, 'UTC'), { save: [], remove: ['k'] });
assert.deepEqual(core.changeEvent([booked], { previous: booked, next: other, scope: 'all' }, 'UTC'), { save: [other], remove: [] });

// 15. Blocked time, openings and conflicts
const lunch = { id: 'lunch', start: new Date('2027-01-05T12:00Z'), end: new Date('2027-01-05T13:00Z') };
const closed = { id: 'closed', allDay: true, start: '2027-01-08', end: '2027-01-10' };
const isBlocked = (event, blocks = [lunch, closed]) => core.isBlocked(event, blocks, 'UTC');
assert.ok(isBlocked(timed('a', '2027-01-05T12:30Z', '2027-01-05T14:00Z')));
assert.ok(!isBlocked(timed('a', '2027-01-05T13:00Z', '2027-01-05T14:00Z')));
assert.ok(isBlocked(timed('a', '2027-01-09T13:00Z', '2027-01-09T14:00Z')));
assert.ok(isBlocked(allDay('a', '2027-01-09', '2027-01-12')));
assert.ok(!isBlocked(allDay('a', '2027-01-05', '2027-01-06')), 'A day with some blocked time can have an all-day event.');
assert.deepEqual(core.coveredMinutes([lunch, { ...lunch, start: new Date('2027-01-05T13:00Z'), end: new Date('2027-01-06T01:00Z') }].map((block) => spanOf(block, 'UTC')), '2027-01-05'), [{ start: 720, end: 1440 }]);
const visits = core.splitOpenings({ id: 'v', start: new Date('2027-01-05T09:00Z'), end: new Date('2027-01-05T11:00Z'), capacity: 3 }, { duration: 30, pause: 10 });
assert.deepEqual(visits.map(({ id, start, capacity }) => [id, start.toISOString().slice(11, 16), capacity]), [['v-1', '09:00', 3], ['v-2', '09:40', 3], ['v-3', '10:20', 3]]);
assert.equal(core.openingsLeft(visits[0]), 3);
assert.equal(core.openingsLeft({ ...visits[0], booked: 5 }), 0);
assert.equal(core.openingsLeft({ ...visits[0], booked: { '2027-01-05': 2 }, occurrenceOf: { id: 'v', date: '2027-01-05' } }), 1);
const clash = core.findConflicts([
  { ...timed('a', '2027-01-05T09:00Z', '2027-01-05T12:00Z'), resourceIds: ['x'] },
  { ...timed('b', '2027-01-05T10:00Z', '2027-01-05T11:00Z'), resourceIds: ['x', 'y'] },
  { ...timed('c', '2027-01-05T10:30Z', '2027-01-05T13:00Z'), resourceIds: ['y'] },
  { ...timed('d', '2027-01-05T12:00Z', '2027-01-05T13:00Z'), resourceIds: ['x'] },
]);
assert.deepEqual([...clash].map(([id, events]) => [id, events.map((event) => event.id)]), [['b', ['a', 'c']], ['a', ['b']], ['c', ['b']]]);

// 16. The year and other calendars
const year = (weekdays = [0, 1, 2, 3, 4, 5, 6]) => visibleRange('year', '2028-05-09', { ...options, weekdays });
assert.deepEqual([year().start, year().end, year().days.length], ['2028-01-01', '2029-01-01', 366]);
assert.equal(year([1]).days.length, 52);
assert.equal(core.monthsOf(year().days).length, 12);
assert.equal(shiftDate('timeline-year', '2028-02-29', 1), '2029-02-28');
const textOf = (options) => createSchedulerFormatter({ locale: 'en', timeZone: 'UTC', ...options });
assert.equal(textOf().month('2027-01-05'), 'January 2027');
assert.equal(textOf().monthName('2027-01-05'), 'January');
assert.equal(textOf().year('2027-01-05'), '2027');
assert.equal(textOf().dayLabel('2027-02-01'), '1');
assert.match(textOf({ calendar: 'persian' }).month('2027-01-05'), /Dey.*Bahman/);
assert.match(textOf({ calendar: 'persian' }).dayLabel('2027-01-21'), /Bahman/);
assert.match(textOf({ calendar: 'japanese' }).year('2027-01-05'), /Reiwa/);
assert.match(textOf({ calendar: 'indian' }).fullDate('2027-01-05'), /1948/);
assert.match(textOf({ calendar: 'islamic-umalqura' }).fullDate('2027-01-05'), /1448/);
assert.equal(textOf({ numberingSystem: 'deva' }).dayNumber('2027-01-05'), '५');

// Other days, out of the rule
const extra = { ...weekly, id: 'x', recurrence: { frequency: 'weekly', weekdays: [1, 3], count: 4, include: ['2027-01-30', '2027-01-09', '2027-01-06'] } };
const EXTRA = '01-04T9 01-06T9 01-09T9 01-11T9 01-13T9 01-30T9';
assert.equal(on([extra]), EXTRA, 'A day that is twice happens once, and they do not count.');
assert.equal(on([{ ...extra, recurrence: { ...extra.recurrence, except: ['2027-01-09'] } }]), EXTRA.replace('01-09T9 ', ''));
assert.equal(without([extra], '2027-01-09', 'one'), EXTRA.replace('01-09T9 ', ''));
assert.equal(without([extra], '2027-01-09', 'following'), '01-04T9 01-06T9');
assert.equal(without([extra], '2027-01-11', 'following'), '01-04T9 01-06T9 01-09T9');
assert.equal(on(edited([extra], '2027-01-09', 'one', later(1, 60))[0]), EXTRA.replace('01-09T9', '01-10T10'));
// A day of the rule moves all of them, and another day only itself.
assert.equal(on(edited([extra], '2027-01-11', 'all', later(1, 0))[0]), '01-05T9 01-07T9 01-10T9 01-12T9 01-14T9 01-31T9');
assert.equal(on(edited([extra], '2027-01-09', 'all', later(1, 60))[0]), '01-04T10 01-06T10 01-10T10 01-11T10 01-13T10 01-30T10');
assert.equal(on(edited([extra], '2027-01-11', 'following', later(1, 0))[0]), '01-04T9 01-06T9 01-09T9 01-12T9 01-14T9 01-31T9');
const [fromExtra] = edited([extra], '2027-01-09', 'following', later(0, 60));
assert.equal(on(fromExtra), '01-04T9 01-06T9 01-09T10 01-11T10 01-13T10 01-30T10');
assert.equal(fromExtra[1].recurrence.count, 2);
assert.equal(on(edited(fromExtra, '2027-01-11', 'following', later(0, 60))[0]), '01-04T9 01-06T9 01-09T10 01-11T11 01-13T11 01-30T11');
assert.equal(on(edited([extra], '2027-01-30', 'following', later(-1, 0))[0]), EXTRA.replace('01-30', '01-29'));
// Only some days, without a rule
const someDays = { ...extra, recurrence: { frequency: 'daily', count: 1, include: ['2027-01-09', '2027-01-20'] } };
assert.equal(on([someDays]), '01-04T9 01-09T9 01-20T9');
assert.equal(on(edited([someDays], '2027-01-04', 'all', later(1, 0))[0]), '01-05T9 01-10T9 01-21T9');

// 17. Files
const NOW = new Date('2027-01-02T00:00Z');
const everything = [
  { id: 'a', title: 'Plan; "first", \\ then\nlast', start: new Date('2027-01-05T14:00Z'), end: new Date('2027-01-05T15:30Z'), color: 'danger', resourceIds: ['x|y', 'z'], categoryIds: ['work'], data: { note: 'ñ, "q"' } },
  { id: 'b', title: '=SUM(A1)', allDay: true, start: '2027-01-08', end: '2027-01-11' },
  { ...weekly, recurrence: { ...weekly.recurrence, timeZone: NY, include: ['2027-01-23'] } },
  { id: 'w2', title: 'Moved', start: new Date('2027-01-12T15:00Z'), end: new Date('2027-01-12T16:00Z'), occurrenceOf: { id: 'w', date: '2027-01-11' } },
  { id: 'c', title: "'-5", allDay: true, start: '2027-01-08', end: '2027-01-09', recurrence: { frequency: 'yearly', until: '2030-01-08' } },
];
for (const [write, read] of [[core.eventsToJson, core.eventsFromJson], [core.eventsToCsv, core.eventsFromCsv]]) {
  const back = read(write(everything), { timeZone: NY });
  assert.deepEqual(back.problems, []);
  // The CSV has the complete rule, so some lists come back in another order.
  assert.deepEqual(back.events.map(({ recurrence, ...event }) => event), everything.map(({ recurrence, ...event }) => event));
  assert.deepEqual(back.events.map(({ recurrence }) => recurrence), everything.map(({ recurrence }) => recurrence));
}
const csv = core.eventsToCsv(everything);
assert.ok(csv.includes(",'=SUM(A1),") || csv.includes("'=SUM(A1)"), 'A spreadsheet does not run it.');
const simple = core.eventsFromCsv('\uFEFFTitle;Start;End\r\nCall;2027-01-05 09:00;2027-01-05 10:00\r\nTrip;2027-01-08;\r\nBad;soon;\r\n', { timeZone: NY });
assert.deepEqual(simple.events.map(({ id, title, start }) => [id, title, start]), [['row-1', 'Call', new Date('2027-01-05T14:00Z')], ['row-2', 'Trip', '2027-01-08']]);
assert.deepEqual(simple.problems.map(({ item }) => item), [3]);
assert.deepEqual(core.eventsFromCsv('a,b', { timeZone: NY }).problems.length, 2);
assert.equal(core.eventsFromJson('{', { timeZone: NY }).problems.length, 1);
assert.equal(core.eventsFromJson('[{"id":"a","title":"A","start":"2027-01-05T10:00Z","end":"2027-01-05T09:00Z"}]', { timeZone: NY }).problems.length, 1);

const ics = core.eventsToICalendar(everything, { timeZone: NY, name: 'Team', now: NOW, categories: [{ id: 'work', title: 'Work, all' }], details: ({ id }) => (id === 'a' ? { location: 'Room 1', description: 'x'.repeat(90) } : {}) });
assert.ok(ics.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
assert.ok(!/[^\r]\n/.test(ics));
for (const line of [
  'DTSTART:20270105T140000Z', 'DTSTART;VALUE=DATE:20270108', 'DTEND;VALUE=DATE:20270111',
  'DTSTART;TZID=America/New_York:20270104T090000', 'EXDATE;TZID=America/New_York:20270113T090000', 'RDATE;TZID=America/New_York:20270123T090000',
  'RECURRENCE-ID;TZID=America/New_York:20270111T090000', 'CATEGORIES:Work\\, all', 'X-WR-CALNAME:Team',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'DTSTAMP:20270102T000000Z',
]) assert.ok(ics.includes(`\r\n${line}\r\n`), line);
const imported = core.eventsFromICalendar(ics, { timeZone: 'UTC', categories: [{ id: 'work', title: 'Work, all' }] });
assert.deepEqual(imported.problems, []);
assert.deepEqual(imported.events[0], { id: 'a', title: everything[0].title, start: everything[0].start, end: everything[0].end, categoryIds: ['work'], data: { location: 'Room 1', description: 'x'.repeat(90) } });
assert.equal(on(imported.events.filter(({ id }) => id.startsWith('w'))), on(everything.filter(({ id }) => id.startsWith('w'))));
// Time zones whose change is in different days of the month, and without changes.
const zoneLines = (zone) => core.eventsToICalendar([{ ...weekly, recurrence: { frequency: 'weekly', timeZone: zone } }], { timeZone: zone, now: NOW });
assert.ok(zoneLines('Europe/Madrid').includes('BYMONTH=3;BYDAY=-1SU'));
assert.ok(!zoneLines('America/Lima').includes('DAYLIGHT'));
assert.ok(zoneLines('Asia/Kolkata').includes('TZOFFSETTO:+0530'));
// A file of another program
const foreign = core.eventsFromICalendar(`BEGIN:VCALENDAR
BEGIN:VEVENT
UID:one
SUMMARY:Long ti
 tle
DTSTART;TZID="Europe/Madrid":20270105T090000
DURATION:PT1H30M
RRULE:FREQ=WEEKLY;COUNT=3
EXDATE;TZID=Europe/Madrid:20270112T090000
BEGIN:VALARM
TRIGGER:-PT5M
SUMMARY:No
END:VALARM
END:VEVENT
BEGIN:VEVENT
UID:one
STATUS:CANCELLED
RECURRENCE-ID:20270119T080000Z
DTSTART:20270119T080000Z
END:VEVENT
BEGIN:VEVENT
UID:two
DTSTART;VALUE=DATE:20270108
END:VEVENT
BEGIN:VEVENT
UID:three
DTSTART;TZID=My Office:20270108T100000
DTEND;TZID=My Office:20270108T110000
RRULE:FREQ=HOURLY
END:VEVENT
BEGIN:VEVENT
UID:four
END:VEVENT
END:VCALENDAR`, { timeZone: NY });
const [one, two, three] = foreign.events;
assert.equal(one.title, 'Long title');
assert.equal(one.start.toISOString(), '2027-01-05T08:00:00.000Z');
assert.equal(one.end - one.start, 5_400_000);
assert.deepEqual(one.recurrence, { frequency: 'weekly', count: 3, timeZone: 'Europe/Madrid', except: ['2027-01-12', '2027-01-19'] });
assert.deepEqual([two.allDay, two.end], [true, '2027-01-09']);
assert.equal(three.start.toISOString(), '2027-01-08T15:00:00.000Z');
assert.deepEqual([...new Set(foreign.problems.map(({ item }) => item))], [4, 5]);
assert.equal(core.eventsFromICalendar('hello', { timeZone: NY }).problems.length, 1);
const withDates = core.eventsFromICalendar(`BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
DTSTART;TZID=Europe/Madrid:20270105T090000
RDATE;TZID=Europe/Madrid:20270120T090000,20270109T090000
RDATE:20270125T080000Z
END:VEVENT
BEGIN:VEVENT
UID:b
DTSTART;VALUE=DATE:20270105
RRULE:FREQ=WEEKLY;COUNT=2
RDATE;VALUE=DATE:20270107
END:VEVENT
BEGIN:VEVENT
UID:c
DTSTART:20270105T090000Z
RDATE:20270106T100000Z
END:VEVENT
BEGIN:VEVENT
UID:d
DTSTART:20270105T090000Z
RDATE;VALUE=PERIOD:20270106T090000Z/PT3H
RRULE:FREQ=HOURLY
END:VEVENT
END:VCALENDAR`, { timeZone: NY });
assert.deepEqual(withDates.events.map(({ recurrence }) => recurrence), [
  { frequency: 'daily', count: 1, timeZone: 'Europe/Madrid', include: ['2027-01-09', '2027-01-20', '2027-01-25'] },
  { frequency: 'weekly', count: 2, include: ['2027-01-07'] },
  undefined,
  { frequency: 'daily', count: 1, timeZone: 'UTC', include: ['2027-01-06'] },
]);
assert.deepEqual(withDates.problems.map(({ item }) => item), [3, 4, 4]);
assert.equal(core.eventsFromJson('[{"id":"a","title":"A","start":"2027-01-05T10:00Z","end":"2027-01-05T11:00Z","recurrence":{"frequency":"daily","include":["soon"]}}]', { timeZone: NY }).problems.length, 1);

// 18. Server render, in every view
for (const view of ['month', 'week', 'day', 'agenda', 'timeline-day', 'timeline-week', 'timeline-month', 'year', 'timeline-year']) {
  class App {
    view = view;
    events = [at('Kickoff', day, '09'), allDay('Launch', '2027-01-04', '2027-01-07')];
  }
  Component({
    selector: 'app-root',
    imports: [scheduler.NScheduler],
    template: `<n-scheduler date="2027-01-05" timeZone="UTC" [view]="view" [events]="events" />`,
  })(App);
  const html = await renderApplication(
    (context) =>
      bootstrapApplication(App, { providers: [provideServerRendering(), provideClientHydration()] }, context),
    { document: '<!doctype html><html><body><app-root></app-root></body></html>' },
  );
  // The year only has the colors of each day.
  assert.ok(view === 'year' ? html.includes('ns-year__dot') : html.includes('Kickoff') && html.includes('Launch'), view);
  assert.ok(html.includes(`data-slot="scheduler-${view}"`), view);
  assert.ok(!html.includes('ns-now'), 'The line of the current time is only for the browser.');
  assert.ok(html.includes('n-scheduler-rendered-at'));
}

console.log('Neural Scheduler package tests passed.');
