import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { expect } from '@playwright/test';

/** Pages open at the same time. A page uses more than one processor. */
const WORKERS = Math.min(10, Math.max(4, Math.floor(availableParallelism() / 2)));

/** Application that the tests open. `scheduler-browser-check.mjs` bundles it. */
export const SCHEDULER_TEST_APP = `
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import * as S from '@neuralangular/angular-scheduler';

const options = new URLSearchParams(location.search);
const timed = (id, title, start, end, extra) => ({ id, title, start: new Date(start), end: new Date(end), ...extra });
const EVENTS = [
  timed('standup', 'Standup', '2027-01-05T14:00Z', '2027-01-05T14:30Z'),
  timed('design', 'Design review', '2027-01-05T14:00Z', '2027-01-05T16:00Z', { color: 'secondary' }),
  timed('lunch', 'Lunch', '2027-01-05T17:00Z', '2027-01-05T18:00Z', { color: 'success' }),
  timed('call', 'Client call', '2027-01-05T20:00Z', '2027-01-05T21:00Z', { color: '#f59e0b' }),
  timed('night', 'Night deploy', '2027-01-07T03:00Z', '2027-01-07T07:00Z', { color: 'danger' }),
  { id: 'trip', title: 'Team trip', allDay: true, start: '2027-01-08', end: '2027-01-12', color: 'tertiary' },
  { id: 'holiday', title: 'Holiday', allDay: true, start: '2027-01-01', end: '2027-01-02', color: 'warning' },
];
const RESOURCES = [
  { id: 'north', title: 'North building' },
  { id: 'room-a', title: 'Room A', parentId: 'north', color: 'success' },
  { id: 'room-b', title: 'Room B', parentId: 'north', businessHours: [{ days: [2], start: '10:00', end: '12:00' }] },
  { id: 'van', title: 'Van', color: 'warning' },
];
const BOOKINGS = [
  timed('sync', 'Sync', '2027-01-05T14:00Z', '2027-01-05T15:00Z', { resourceIds: ['room-a'] }),
  timed('demo', 'Demo', '2027-01-05T14:30Z', '2027-01-05T16:00Z', { resourceIds: ['room-a'] }),
  timed('both', 'Workshop', '2027-01-05T16:00Z', '2027-01-05T18:00Z', { resourceIds: ['room-a', 'room-b'] }),
  timed('late', 'Late trip', '2027-01-06T03:00Z', '2027-01-06T04:00Z', { resourceIds: ['van'] }),
  { id: 'repair', title: 'Repair', allDay: true, start: '2027-01-06', end: '2027-01-09', resourceIds: ['van'] },
];
const SERIES = [
  timed('daily', 'Daily', '2027-01-04T14:00Z', '2027-01-04T14:30Z', { recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5], until: '2027-03-31' } }),
  timed('review', 'Review', '2027-01-05T20:00Z', '2027-01-05T21:00Z', { color: 'secondary' }),
];
const BLOCKS = [
  timed('lunch', 'Lunch break', '2027-01-04T17:00Z', '2027-01-04T18:00Z', { recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5] } }),
  { id: 'closed', title: 'Public holiday', allDay: true, start: '2027-01-08', end: '2027-01-09' },
  timed('paint', 'Painting', '2027-01-05T19:00Z', '2027-01-05T22:00Z', { resourceIds: ['north'] }),
];
const OPENINGS = [
  timed('visit', 'Visit', '2027-01-05T15:00Z', '2027-01-05T15:30Z', { capacity: 3, booked: { '2027-01-05': 1, '2027-01-06': 3 }, recurrence: { frequency: 'daily', count: 3 }, resourceIds: options.has('resources') ? ['room-b'] : undefined }),
  timed('free', undefined, '2027-01-05T16:00Z', '2027-01-05T16:30Z'),
];
const CATEGORIES = [
  { id: 'meeting', title: 'Meetings', color: 'success' },
  { id: 'personal', title: 'Personal', color: 'warning' },
];
const KINDS = { standup: ['meeting'], design: ['meeting'], lunch: ['personal'], trip: ['personal', 'unknown'], call: ['unknown'] };
const MANY = Number(options.get('many') ?? 0);
const many = Array.from({ length: MANY }, (_, index) => ({ id: 'r' + index, title: 'Machine ' + index }));
const manyEvents = many.map(({ id }, index) => timed('e' + index, 'Job ' + index, '2027-01-05T' + String(14 + (index % 6)) + ':00Z', '2027-01-05T' + String(15 + (index % 6)) + ':00Z', { resourceIds: [id] }));
window.S = S;
if (options.has('rtl')) document.documentElement.dir = 'rtl';
class Demo {
  view = signal(options.get('view') ?? 'month');
  date = signal('2027-01-05');
  selection = signal([]);
  events = signal(options.has('empty') ? [] : options.has('categories') ? EVENTS.map(({ color, ...event }) => ({ ...event, categoryIds: KINDS[event.id] })) : options.has('series') ? SERIES : MANY ? manyEvents : options.has('resources') ? [...BOOKINGS, ...(options.has('loose') ? EVENTS.slice(0, 1) : [])] : EVENTS);
  resources = signal(MANY ? many : options.has('resources') ? RESOURCES : []);
  groupBy = signal(options.get('group') ?? 'none');
  visibleResources = signal(null);
  collapsed = signal([]);
  timeline = signal({ ...(options.has('tdays') ? { days: Number(options.get('tdays')) } : {}), ...(options.has('tslot') ? { slotDuration: Number(options.get('tslot')) } : {}) });
  views = signal(options.has('years') ? ['month', 'year', 'timeline-year'] : options.has('timelines') ? ['week', 'timeline-day', 'timeline-week', 'timeline-month'] : ['month', 'week', 'day', 'agenda']);
  timeZone = signal(options.get('zone') ?? 'America/Lima');
  mode = signal(options.get('mode') ?? 'range');
  density = signal(options.get('density') ?? 'comfortable');
  height = signal(options.get('height') ?? '640px');
  weekdays = signal(options.has('workweek') ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]);
  weekNumbers = signal(options.has('numbers'));
  details = signal(!options.has('nodetails'));
  hourCycle = signal(options.get('clock') ?? undefined);
  businessHours = signal(options.has('business') ? [{ days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' }] : []);
  editable = signal(options.has('edit') ? (options.get('edit') || true) : false);
  snap = signal(options.has('snap') ? Number(options.get('snap')) : undefined);
  min = signal(options.get('min') ?? undefined);
  max = signal(options.get('max') ?? undefined);
  overlap = signal(!options.has('nooverlap'));
  canChange = signal(options.has('rule') ? ({ event }) => event.title !== 'Lunch' : undefined);
  blocks = signal(options.has('blocks') ? BLOCKS : []);
  openings = signal(options.has('openings') ? OPENINGS : []);
  conflicts = signal(options.has('conflicts'));
  scope = signal(options.get('scope') ?? 'ask');
  categories = signal(options.has('categories') ? CATEGORIES : []);
  visibleCategories = signal(null);
  eventSelection = signal(options.has('select'));
  selectedEvents = signal([]);
  eventActions = signal(options.has('actions') ? [
    { id: 'copy', title: 'Copy', shortcut: 'c' },
    { id: 'delete', title: 'Delete', danger: true, shortcut: 'Delete', enabled: (events) => events.every(({ id }) => id !== 'lunch') },
  ] : []);
  rangeActions = signal(options.has('actions') ? [{ id: 'new', title: 'New event' }] : []);
  renamable = signal(options.has('rename'));
  hover = signal(options.has('hover'));
  quick = signal(options.has('quick'));
  eventStyle = signal(options.get('style') ?? 'solid');
  dimPast = signal(options.has('dim'));
  second = signal(options.get('second') ?? undefined);
  undoable = signal(options.has('undo'));
  searchable = signal(options.has('search'));
  emptyDays = signal(options.has('emptydays'));
  duration = signal(Number(options.get('duration') ?? 60));
  undone = [];
  restore(updates) { this.undone.push(updates); this.events.update((all) => S.applyUpdates(all, updates)); }
  created = [];
  create(event) { this.created.push(event); this.events.update((all) => [...all, event]); }
  calendar = signal(options.get('calendar') ?? 'gregory');
  digits = signal(options.get('digits') ?? undefined);
  acted = [];
  act({ action, events }) {
    this.acted.push([action, events.map(({ id }) => id)]);
    if (action !== 'delete') return;
    for (const event of events) this.events.update((all) => S.applyUpdates(all, S.removeEvent(all, { event, scope: 'one' }, this.timeZone())));
    this.selectedEvents.set([]);
  }
  booked = [];
  changes = [];
  change(change) {
    this.changes.push(change);
    const apply = () => this.events.update((all) => S.applyUpdates(all, change.updates));
    const save = options.get('save');
    if (save === 'later') setTimeout(apply, 150);
    else if (save !== 'never') apply();
  }
  selected = [];
  activated = [];
  ranges = [];
  constructor() { window.demo = this; }
}
const INPUTS = \`[(view)]="view" [(date)]="date" [(selection)]="selection" [events]="events()" [timeZone]="timeZone()"
  [selectionMode]="mode()" [density]="density()" [height]="height()" [weekdays]="weekdays()" [weekNumbers]="weekNumbers()"
  [details]="details()" [hourCycle]="hourCycle()" [businessHours]="businessHours()"
  [editable]="editable()" [snapDuration]="snap()" [min]="min()" [max]="max()" [allowOverlap]="overlap()" [canChange]="canChange()" (eventChange)="change($event)"
  [resources]="resources()" [groupBy]="groupBy()" [(visibleResources)]="visibleResources" [(collapsedResources)]="collapsed" [timeline]="timeline()"
  [blocks]="blocks()" [openings]="openings()" [showConflicts]="conflicts()" [recurrenceScope]="scope()" (openingActivate)="booked.push($event.opening)"
  [categories]="categories()" [(visibleCategories)]="visibleCategories" [eventSelection]="eventSelection()" [(selectedEvents)]="selectedEvents"
  [eventActions]="eventActions()" (eventAction)="act($event)" [rangeActions]="rangeActions()" (rangeAction)="acted.push([$event.action, $event.range.start, $event.title])"
  [undoable]="undoable()" (undo)="restore($event)" [searchable]="searchable()" [createDuration]="duration()" [agendaEmptyDays]="emptyDays()"
  [quickCreate]="quick()" (eventCreate)="create($event)" [eventStyle]="eventStyle()" [dimPast]="dimPast()" [secondTimeZone]="second()"
  [renamable]="renamable()" [hoverDetails]="hover()" [calendar]="calendar()" [numberingSystem]="digits()"
  (rangeSelect)="selected.push($event)" (eventActivate)="activated.push($event.event.id)"
  (visibleRangeChange)="ranges.push($event)"\`;
const TEMPLATES = {
  full: '<n-scheduler [views]="views()" ' + INPUTS + ' />',
  resource: '<n-scheduler ' + INPUTS + '><ng-template nSchedulerResource let-resource let-count="eventCount"><i class="custom-resource">{{ resource.title }} ({{ count }})</i></ng-template></n-scheduler>',
  parts: '<n-scheduler-root ' + INPUTS + '><n-scheduler-toolbar><button>New event</button></n-scheduler-toolbar>' +
    '<ng-template nSchedulerEvent let-event><b class="shared">{{ event.title }}!</b></ng-template>' +
    '<n-scheduler-month /><n-scheduler-week><ng-template nSchedulerEvent let-event><i class="week-only">{{ event.title }}?</i></ng-template></n-scheduler-week></n-scheduler-root>',
  side: '<n-scheduler sidebar [views]="views()" ' + INPUTS + ' />',
  menu: '<n-scheduler-root ' + INPUTS + '><n-scheduler-toolbar viewSelector="menu" /><n-scheduler-month /><n-scheduler-week /></n-scheduler-root>',
  custom: '<n-scheduler [views]="views()" ' + INPUTS + '>' +
    '<ng-template nSchedulerCell let-date let-minutes="minutes" let-closed="closed"><i class="t-cell">{{ date.slice(8) }}/{{ minutes ?? "day" }}{{ closed ? "c" : "" }}</i></ng-template>' +
    '<ng-template nSchedulerCorner let-view let-label="label"><i class="t-corner">{{ view }} {{ label }}</i></ng-template>' +
    '<ng-template nSchedulerDayNumber let-label="label" let-count="eventCount"><i class="t-number">{{ label }}:{{ count }}</i></ng-template>' +
    '<ng-template nSchedulerWeekday let-weekday let-name="name"><i class="t-weekday">{{ weekday }} {{ name }}</i></ng-template>' +
    '<ng-template nSchedulerHour let-minutes let-label="label"><i class="t-hour">{{ minutes / 60 }}h {{ label }}</i></ng-template>' +
    '<ng-template nSchedulerMore let-count let-date="date"><i class="t-more">{{ count }} on {{ date }}</i></ng-template>' +
    '<ng-template nSchedulerSummary let-count let-resource="resource"><i class="t-summary">{{ resource.title }} {{ count }}</i></ng-template>' +
    '<ng-template nSchedulerEmpty let-date let-label="label"><i class="t-empty">{{ date ?? "none" }} {{ label }}</i></ng-template>' +
    '<ng-template nSchedulerCreate let-range let-when="when" let-save="save" let-close="close"><input class="t-create" #name [attr.aria-label]="when">@let kind = "meeting";<button (click)="save(name.value, kind)">Book</button><button (click)="close()">Never</button></ng-template></n-scheduler>',
  details: '<n-scheduler ' + INPUTS + '><ng-template nSchedulerDetails let-event let-close="close"><button class="custom" (click)="close()">Close {{ event.title }}</button></ng-template></n-scheduler>',
};
Component({
  selector: 'test-app',
  imports: [S.NScheduler, S.NSchedulerRoot, S.NSchedulerToolbar, S.NSchedulerMonth, S.NSchedulerWeek, S.NSchedulerCellTemplate, S.NSchedulerCornerTemplate, S.NSchedulerCreateTemplate, S.NSchedulerDayHeaderTemplate, S.NSchedulerDayNumberTemplate, S.NSchedulerDetailsTemplate, S.NSchedulerEmptyTemplate, S.NSchedulerEventTemplate, S.NSchedulerHourTemplate, S.NSchedulerMoreTemplate, S.NSchedulerResourceTemplate, S.NSchedulerSummaryTemplate, S.NSchedulerWeekdayTemplate],
  template: '<button>Before</button>' + TEMPLATES[options.get('app') ?? 'full'] + '<button>After</button>',
})(Demo);
bootstrapApplication(Demo, { providers: [
  ...(options.has('es') ? [S.provideNSchedulerMessages(S.N_SCHEDULER_MESSAGES_ES)] : []),
] });
`;

const cell = (page, date, minutes) =>
  page.locator(`.ns-cell[data-ns-cell="${date}"]${minutes === undefined ? ':not([data-ns-minutes])' : `[data-ns-minutes="${minutes}"]`}`);
const event = (page, id) => page.locator(`.ns-event[data-event-id="${id}"]`);
const demo = (page, key) => page.evaluate((name) => {
  const value = window.demo[name];
  return typeof value === 'function' ? value() : value;
}, key);
const set = (page, key, value) => page.evaluate(([name, next]) => window.demo[name].set(next), [key, value]);
const button = (page, name) => page.getByRole('button', { name, exact: true });

/** Chooses in one of the menus of the toolbar. */
async function choose(page, menu, option) {
  const trigger = page.getByRole('button', { name: new RegExp(`^${menu}: `) });
  await trigger.click();
  await page.getByRole('menuitemradio', { name: option, exact: true }).click();
  await expect(trigger).toHaveAccessibleName(`${menu}: ${option}`);
  await expect(trigger).toBeFocused();
}

/** Drags with the mouse from one place to another. */
async function drag(page, from, to, position = { x: 8, y: 4 }) {
  await from.hover({ position });
  await page.mouse.down();
  await to.hover({ position, force: true });
  await page.mouse.up();
}

/** The last change, with the dates as text. */
const lastChange = (page) => page.evaluate(() => {
  const change = window.demo.changes.at(-1);
  if (!change) return null;
  const text = (value) => (typeof value === 'string' ? value : value.toISOString().slice(5, 16));
  return [change.event.id, change.reason, text(change.event.start), text(change.event.end)];
});
/** Moves the mouse from one point to another with the button down. */
async function pull(page, from, by, { release = true } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + by.x / 2, from.y + by.y / 2);
  await page.mouse.move(from.x + by.x, from.y + by.y);
  if (!release) return;
  await page.mouse.up();
  // Without Zone.js, Angular renders the change after the event.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
}
const center = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width, height: box.height };
};

const slot = (page, resource, minutes) => page.locator(`.ns-cell[data-ns-resource="${resource}"][data-ns-minutes="${minutes}"]`);
const column = (page, date, resource, minutes) =>
  page.locator(`.ns-cell[data-ns-cell="${date}"][data-ns-resource="${resource}"]${minutes === undefined ? '' : `[data-ns-minutes="${minutes}"]`}`);
const resourcesOf = (page, id) => page.evaluate((name) => window.demo.events().find((event) => event.id === name).resourceIds, id);

/** Page that the server renders and the browser hydrates. */
export const HYDRATION_TEMPLATE = `<n-scheduler view="week" date="2027-01-05" hourCycle="h23" [events]="events" />`;
export const HYDRATION_EVENTS = [{ id: 'call', title: 'Call', start: new Date('2027-01-05T02:00Z'), end: new Date('2027-01-05T03:00Z') }];
export const HYDRATION_APP = `
import '@angular/compiler';
import { Component } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { NScheduler } from '@neuralangular/angular-scheduler';
class App { events = [{ id: 'call', title: 'Call', start: new Date('2027-01-05T02:00Z'), end: new Date('2027-01-05T03:00Z') }]; }
Component({ selector: 'app-root', imports: [NScheduler], template: ${JSON.stringify(HYDRATION_TEMPLATE)} })(App);
bootstrapApplication(App, { providers: [provideClientHydration()] });
`;

const luminance = (color) => {
  const [r, g, b] = color.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const noon = (page, id) => page.evaluate((name) => {
  const { start, end } = window.demo.events().find((event) => event.id === name);
  return [start, end].map((value) => (typeof value === 'string' ? value : value.toISOString().slice(5, 16)));
}, id);

/** Tests that send a touch or emulate colors as only Chromium can. */
const ONLY_CHROMIUM = /^touch: |^forced colors/;

const TESTS = {
  'agenda: shows the days without events, and creates from them': async (open) => {
    let page = await open({ view: 'agenda' });
    const days = page.locator('.ns-agenda__day');
    const withEvents = await days.count();
    await expect(page.locator('.ns-agenda__free')).toHaveCount(0);
    page = await open({ view: 'agenda', emptydays: '' });
    await expect(page.locator('.ns-agenda__day')).toHaveCount(30);
    await expect(page.locator('.ns-agenda__free')).toHaveCount(30 - withEvents);
    await expect(page.locator('.ns-agenda__free').first()).toHaveText('No events');
    await expect(page.locator('.ns-agenda__add')).toHaveCount(0);
    page = await open({ view: 'agenda', emptydays: '', quick: '', max: '2027-01-15' });
    const add = page.getByRole('button', { name: 'No events. Create one on Wednesday, January 13, 2027' });
    await add.click();
    await page.getByRole('textbox', { name: 'Title' }).fill('Planning');
    await page.keyboard.press('Enter');
    await expect(add).toHaveCount(0);
    const created = (await demo(page, 'created'))[0];
    assert.deepEqual([created.title, created.allDay, created.start, created.end], ['Planning', true, '2027-01-13', '2027-01-14']);
    await expect(page.locator('.ns-event').filter({ hasText: 'Planning' })).toBeFocused();
    // After the last day there is nothing to press.
    await expect(page.locator('.ns-agenda__day').last().getByRole('button')).toHaveCount(0);
  },
  'hidden events: one of the list moves with the mouse, and Escape leaves it': async (open) => {
    const page = await open({ edit: '', undo: '' });
    const more = cell(page, '2027-01-05').locator('.ns-more');
    await more.click();
    const dialog = page.getByRole('dialog');
    const item = dialog.locator('[data-event-id="call"]');
    const to = await center(cell(page, '2027-01-20'));
    const from = await center(item);
    await pull(page, from, { x: to.x - from.x, y: to.y - from.y }, { release: false });
    await expect(page.locator('.ns-panel')).toHaveCSS('opacity', '0');
    await expect(cell(page, '2027-01-20').locator('[data-preview]')).toHaveText(/Client call/);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-preview]')).toHaveCount(0);
    await expect(dialog).toHaveCount(0);
    await page.mouse.up();
    assert.equal((await demo(page, 'changes')).length, 0);
    await more.click();
    await pull(page, await center(item), { x: to.x - from.x, y: to.y - from.y });
    await expect(dialog).toHaveCount(0);
    assert.deepEqual(await lastChange(page), ['call', 'move', '01-20T20:00', '01-20T21:00']);
    await expect(page.locator('.ns-undo')).toBeVisible();
  },
  'hidden events: one of the list moves with the keyboard': async (open) => {
    const page = await open({ edit: '' });
    await cell(page, '2027-01-05').locator('.ns-more').focus();
    await page.keyboard.press('Enter');
    const item = page.getByRole('dialog').locator('[data-event-id="lunch"]');
    await expect(item).toHaveAttribute('aria-keyshortcuts', /M/);
    await item.focus();
    await page.keyboard.press('m');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('status').first()).toContainText('Moving Lunch');
    await expect(cell(page, '2027-01-05').locator('.ns-more')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['lunch', 'move', '01-13T17:00', '01-13T18:00']);
    await expect(page.locator('.ns-grid :focus')).toHaveCount(1);
  },
  'hidden events: they stay when the calendar is only to read': async (open) => {
    const page = await open({});
    await cell(page, '2027-01-05').locator('.ns-more').click();
    const item = page.getByRole('dialog').locator('[data-event-id="call"]');
    await expect(item).not.toHaveAttribute('data-editable');
    await pull(page, await center(item), { x: 200, y: 200 });
    assert.equal((await demo(page, 'changes')).length, 0);
  },
  'touch: an event of the list of hidden events goes to another day': async (_open, { browser, openIn }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    try {
      const page = await openIn(context)({ edit: '' });
      const client = await context.newCDPSession(page);
      const touch = (type, x, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await cell(page, '2027-01-05').locator('.ns-more').tap();
      const from = await center(page.getByRole('dialog').locator('[data-event-id="call"]'));
      const to = await center(cell(page, '2027-01-21'));
      await touch('touchStart', from.x, from.y);
      await expect(page.locator('.ns-panel')).toHaveCSS('opacity', '0');
      for (let step = 1; step <= 4; step += 1) {
        await touch('touchMove', from.x + ((to.x - from.x) * step) / 4, from.y + ((to.y - from.y) * step) / 4);
      }
      await expect(cell(page, '2027-01-21').locator('[data-preview]')).toHaveCount(1);
      await touch('touchEnd');
      await expect.poll(() => lastChange(page)).toEqual(['call', 'move', '01-21T20:00', '01-21T21:00']);
      assert.deepEqual(context.errors, []);
    } finally {
      await context.close();
    }
  },
  'print: the page, its margin and a title, only while it prints': async (open) => {
    const page = await open({ view: 'week' });
    const print = (options) => page.evaluate((value) => {
      window.printed = false;
      window.print = () => { window.printed = true; };
      document.title = 'App';
      S.NScheduler.prototype.print.call(ng.getComponent(document.querySelector('n-scheduler')), value);
    }, options);
    await print({ size: 'a4', orientation: 'landscape', margin: '10mm', title: 'Week of the team' });
    await page.waitForFunction(() => window.printed);
    const rules = () => page.evaluate(() => [document.title, ...document.adoptedStyleSheets.flatMap((sheet) => [...sheet.cssRules].map(({ cssText }) => cssText))]);
    const [title, rule] = await rules();
    assert.equal(title, 'Week of the team');
    assert.match(rule, /@page/);
    assert.match(rule, /size: a4 landscape/i);
    assert.match(rule, /margin: 10mm/);
    await expect(page.getByRole('heading', { name: 'Week of the team', level: 1 })).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    assert.deepEqual(await rules(), ['App']);
    await expect(page.locator('.ns-print-title')).toHaveCount(0);
  },
  'templates: cells, numbers, days of the week, hidden events and corners': async (open) => {
    let page = await open({ app: 'custom', numbers: '', business: '' });
    await expect(cell(page, '2027-01-05').locator('.t-cell')).toHaveText('05/day');
    await expect(cell(page, '2027-01-09').locator('.t-cell')).toHaveText('09/dayc');
    await expect(cell(page, '2027-01-05').locator('.t-number')).toHaveText('5:4');
    await expect(page.locator('.t-weekday').first()).toHaveText('0 Sunday');
    await expect(page.locator('.t-corner')).toContainText('month');
    await expect(cell(page, '2027-01-05').locator('.t-more')).toHaveText(/^\d on 2027-01-05$/);
    // The content does not stop the mouse.
    const place = await cell(page, '2027-01-20').locator('.ns-cell__content').evaluate((element) => getComputedStyle(element).pointerEvents);
    assert.equal(place, 'none');
    page = await open({ app: 'custom', view: 'week' });
    await expect(cell(page, '2027-01-05', 540).locator('.t-cell')).toHaveText('05/540');
    await expect(page.locator('.t-hour').filter({ hasText: '9h 9 AM' })).toHaveCount(1);
    await expect(page.locator('.t-corner')).toContainText('week');
    page = await open({ app: 'custom', view: 'timeline-day', timelines: '', resources: '' });
    await expect(slot(page, 'room-a', 540).locator('.t-cell')).toHaveText('05/540');
    await expect(page.locator('.t-corner')).toHaveText('timeline-day Resources');
    await page.locator('.ns-resource__toggle').first().click();
    await expect(page.locator('.t-summary').first()).toHaveText(/^North building \d$/);
  },
  'templates: the agenda without events, and the form of a new event': async (open) => {
    let page = await open({ app: 'custom', view: 'agenda', empty: '' });
    await expect(page.locator('.t-empty')).toHaveText('none No events in these days.');
    page = await open({ app: 'custom', view: 'agenda', emptydays: '', quick: '', categories: '' });
    const free = page.locator('.ns-agenda__add').filter({ hasText: '2027-01-20 No events' });
    await free.click();
    const dialog = page.getByRole('dialog', { name: 'New event' });
    await expect(dialog.locator('.ns-create')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Never' }).click();
    await expect(dialog).toHaveCount(0);
    await free.click();
    await dialog.getByRole('textbox').fill('Workshop');
    await dialog.getByRole('button', { name: 'Book' }).click();
    const [created] = await demo(page, 'created');
    assert.deepEqual([created.title, created.categoryIds, created.start], ['Workshop', ['meeting'], '2027-01-20']);
  },
  'details: other days of an event that repeats': async (open) => {
    const page = await open({ series: '' });
    await page.evaluate(() => window.demo.events.update((all) => all.map((event) => event.id === 'daily'
      ? { ...event, recurrence: { frequency: 'weekly', weekdays: [1], count: 2, include: ['2027-01-09', '2027-01-16'] } } : event)));
    await event(page, 'daily@2027-01-09').click();
    await expect(page.getByRole('dialog')).toContainText('Every week on Monday, 2 times, also on Jan 9 and Jan 16');
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.demo.events.update((all) => all.map((event) => event.id === 'daily'
      ? { ...event, recurrence: { frequency: 'daily', count: 1, include: ['2027-01-09'] } } : event)));
    await event(page, 'daily@2027-01-09').click();
    await expect(page.getByRole('dialog')).toContainText('2 times');
  },
  'several events: the selected ones move together, and undo takes them back': async (open) => {
    const page = await open({ view: 'week', edit: '', select: '', undo: '' });
    for (const id of ['lunch', 'call', 'trip']) await event(page, id).first().click({ modifiers: ['Control'] });
    const from = await center(event(page, 'lunch'));
    const day = await center(cell(page, '2027-01-06', 720));
    await pull(page, from, { x: day.width, y: day.height * 2 }, { release: false });
    await expect(page.locator('[data-preview]:not([data-variant="bar"])')).toHaveCount(2);
    await expect(page.locator('.ns-event[data-dragging]').filter({ hasText: /Lunch|call|trip/ })).toHaveCount(3);
    await page.mouse.up();
    await expect(page.locator('.ns-undo')).toContainText('3 events');
    assert.deepEqual(await noon(page, 'lunch'), ['01-06T18:00', '01-06T19:00']);
    assert.deepEqual(await noon(page, 'call'), ['01-06T21:00', '01-06T22:00']);
    assert.deepEqual(await noon(page, 'trip'), ['2027-01-09', '2027-01-13']);
    assert.deepEqual(await noon(page, 'design'), ['01-05T14:00', '01-05T16:00']);
    const [change] = await demo(page, 'changes');
    assert.deepEqual([change.event.id, change.changes.length, change.updates.save.length], ['lunch', 3, 3]);
    assert.equal((await demo(page, 'selectedEvents')).length, 3);
    await page.locator('.ns-undo').getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.ns-undo')).toHaveCount(0);
    assert.deepEqual(await noon(page, 'lunch'), ['01-05T17:00', '01-05T18:00']);
    assert.deepEqual(await noon(page, 'trip'), ['2027-01-08', '2027-01-12']);
  },
  'several events: with the keyboard, and not where one cannot be': async (open) => {
    const page = await open({ view: 'week', edit: '', select: '', max: '2027-01-08' });
    await event(page, 'lunch').click({ modifiers: ['Control'] });
    await event(page, 'night').first().click({ modifiers: ['Control'] });
    await event(page, 'lunch').focus();
    await page.keyboard.press('m');
    await expect(page.getByRole('status').first()).toContainText('Moving 2 events');
    for (let step = 0; step < 3; step += 1) await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-preview][data-not-allowed]').first()).toBeVisible();
    await page.keyboard.press('Enter');
    assert.equal((await demo(page, 'changes')).length, 0);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    assert.deepEqual(await noon(page, 'lunch'), ['01-06T17:00', '01-06T18:00']);
    assert.deepEqual(await noon(page, 'night'), ['01-08T03:00', '01-08T07:00']);
  },
  'several events: no overlap between the others, and each one of a series alone': async (open) => {
    let page = await open({ view: 'week', edit: '', select: '', nooverlap: '' });
    await event(page, 'lunch').click({ modifiers: ['Control'] });
    await event(page, 'call').click({ modifiers: ['Control'] });
    const from = await center(event(page, 'lunch'));
    const { height } = await center(cell(page, '2027-01-05', 720));
    // Lunch goes where the call was, and the call three hours later.
    await pull(page, from, { x: 0, y: height * 6 });
    assert.deepEqual(await noon(page, 'call'), ['01-05T23:00', '01-06T00:00']);
    page = await open({ view: 'week', edit: '', select: '', series: '' });
    await event(page, 'daily@2027-01-05').click({ modifiers: ['Control'] });
    await event(page, 'daily@2027-01-06').click({ modifiers: ['Control'] });
    await pull(page, await center(event(page, 'daily@2027-01-05')), { x: 0, y: height * 2 });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const { updates, scope } = (await demo(page, 'changes'))[0];
    assert.deepEqual([scope, updates.save.map(({ occurrenceOf }) => occurrenceOf.date)], ['one', ['2027-01-05', '2027-01-06']]);
    await expect(event(page, 'daily@2027-01-07')).toHaveCount(1);
  },
  'several events: they go to another resource of a timeline together': async (open) => {
    const page = await open({ view: 'timeline-day', timelines: '', resources: '', edit: '', select: '' });
    await event(page, 'sync').click({ modifiers: ['Control'] });
    await event(page, 'demo').click({ modifiers: ['Control'] });
    await event(page, 'sync').focus();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-preview]')).toHaveCount(2);
    await page.keyboard.press('Enter');
    assert.deepEqual([await resourcesOf(page, 'sync'), await resourcesOf(page, 'demo')], [['room-b'], ['room-b']]);
  },
  'undo: with Control and Z, and after a new event, a series and the app': async (open) => {
    const page = await open({ view: 'week', edit: '', undo: '', quick: '', series: '', scope: 'all', rename: '' });
    const before = JSON.stringify(await demo(page, 'events'));
    await event(page, 'daily@2027-01-05').focus();
    for (const key of ['m', 'ArrowDown', 'Enter']) await page.keyboard.press(key);
    await expect(page.locator('.ns-undo')).toContainText('Daily');
    await page.keyboard.press('Control+z');
    await expect(page.locator('.ns-undo')).toHaveCount(0);
    assert.equal(JSON.stringify(await demo(page, 'events')), before);
    await expect(page.getByRole('status').first()).toHaveText('Undone');
    await page.keyboard.press('Control+z');
    assert.equal((await demo(page, 'undone')).length, 1);
    await cell(page, '2027-01-06', 600).click();
    await page.getByRole('textbox', { name: 'Title' }).fill('Coffee');
    await page.keyboard.press('Enter');
    await expect(page.locator('.ns-undo')).toContainText('Coffee');
    await page.locator('.ns-undo').getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.ns-event', { hasText: 'Coffee' })).toHaveCount(0);
    assert.equal(JSON.stringify(await demo(page, 'events')), before);
    await expect(page.locator('.ns-cell[tabindex="0"]')).toBeFocused();
  },
  'undo: the message goes away, but not under the mouse': async (open) => {
    const page = await open({ view: 'week', edit: '', undo: '' });
    await page.clock.install();
    const move = async () => {
      await event(page, 'lunch').focus();
      for (const key of ['m', 'ArrowDown', 'Enter']) await page.keyboard.press(key);
      await expect(page.locator('.ns-undo')).toBeVisible();
    };
    await move();
    await page.locator('.ns-undo').hover();
    await page.clock.runFor(20_000);
    await expect(page.locator('.ns-undo')).toBeVisible();
    await page.mouse.move(600, 300);
    await page.clock.runFor(11_000);
    await expect(page.locator('.ns-undo')).toHaveCount(0);
    await move();
    await page.locator('.ns-undo').getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('.ns-undo')).toHaveCount(0);
    assert.equal((await demo(page, 'undone')).length, 0);
  },
  'search: finds events without accents and goes to them': async (open) => {
    const page = await open({ view: 'week', search: '', categories: '' });
    await page.evaluate(() => window.demo.events.update((all) => [...all,
      { id: 'far', title: 'Revisión anual', start: new Date('2027-06-10T15:00Z'), end: new Date('2027-06-10T16:00Z'), categoryIds: ['personal'] },
      { id: 'weekly', title: 'Revisión semanal', start: new Date('2026-01-06T15:00Z'), end: new Date('2026-01-06T16:00Z'), recurrence: { frequency: 'weekly' } }]));
    await cell(page, '2027-01-05', 600).focus();
    await page.keyboard.press('/');
    const field = page.getByRole('searchbox', { name: 'Search' });
    await expect(field).toBeFocused();
    await page.keyboard.type('REVISION');
    const panel = page.getByRole('dialog', { name: 'Search' });
    await expect(panel.getByRole('status')).toHaveText('2 events');
    await expect(panel.locator('.ns-search__result')).toHaveCount(2);
    await field.fill('revision pers');
    await expect(panel.locator('.ns-search__title')).toHaveText(['Revisión anual']);
    await page.keyboard.press('ArrowDown');
    await expect(panel.locator('.ns-search__result')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(panel).toHaveCount(0);
    await expect(event(page, 'far')).toBeFocused();
    assert.equal(await demo(page, 'date'), '2027-06-10');
    await button(page, 'Search').click();
    await field.fill('nothing like this');
    await expect(panel.getByRole('status')).toHaveText('No events found');
    await page.keyboard.press('Escape');
    await expect(button(page, 'Search')).toBeFocused();
  },
  'search: reaches an event of a long timeline and one of a series': async (open) => {
    let page = await open({ view: 'timeline-day', timelines: '', many: '400', search: '' });
    await button(page, 'Search').click();
    await page.getByRole('searchbox').fill('Job 350');
    await page.keyboard.press('Enter');
    await expect(event(page, 'e350')).toBeFocused();
    await expect(event(page, 'e350')).toBeInViewport();
    page = await open({ view: 'month', series: '', search: '' });
    await button(page, 'Search').click();
    await page.getByRole('searchbox').fill('daily');
    await page.keyboard.press('Enter');
    await expect(page.locator('.ns-event:focus')).toHaveAttribute('data-event-id', /^daily@/);
  },
  'keyboard: the letters change the view and the days': async (open) => {
    const page = await open({ view: 'month', quick: '' });
    await cell(page, '2027-01-13').focus();
    for (const [key, view] of [['d', 'day'], ['w', 'week'], ['a', 'agenda'], ['m', 'month']]) {
      await page.keyboard.press(key);
      await expect.poll(() => demo(page, 'view')).toBe(view);
      assert.equal(await demo(page, 'date'), '2027-01-13');
      await expect(page.locator(view === 'agenda' ? '.ns-agenda' : '.ns-cell[tabindex="0"]')).toBeFocused();
    }
    await page.keyboard.press('y');
    assert.equal(await demo(page, 'view'), 'month');
    for (const [key, title] of [['j', 'February 2027'], ['n', 'March 2027'], ['k', 'February 2027'], ['p', 'January 2027']]) {
      await page.keyboard.press(key);
      await expect(page.getByRole('heading', { level: 2 })).toHaveText(title);
    }
    await page.keyboard.press('c');
    await expect(page.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await page.keyboard.type('dwm');
    await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('dwm');
    assert.equal(await demo(page, 'view'), 'month');
  },
  'keyboard: on an event, its own keys go first': async (open) => {
    const page = await open({ view: 'week', edit: '' });
    await event(page, 'lunch').focus();
    await page.keyboard.press('m');
    assert.equal(await demo(page, 'view'), 'week');
    await expect(page.locator('[data-preview]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await page.keyboard.press('d');
    await expect.poll(() => demo(page, 'view')).toBe('day');
    const other = await open({ view: 'week', timelines: '' });
    await cell(other, '2027-01-05', 600).focus();
    await other.keyboard.press('w');
    await expect.poll(() => demo(other, 'view')).toBe('timeline-week');
    await other.keyboard.press('w');
    await expect.poll(() => demo(other, 'view')).toBe('week');
  },
  'links: the number of a day opens it, and the one of a week opens the week': async (open) => {
    const page = await open({ view: 'month', numbers: '', quick: '' });
    await cell(page, '2027-01-14').locator('.ns-day__number').click();
    assert.deepEqual([await demo(page, 'view'), await demo(page, 'date')], ['day', '2027-01-14']);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await button(page, 'Month').click();
    await page.locator('.ns-month__week').nth(3).locator('.ns-gutter button').click();
    assert.deepEqual([await demo(page, 'view'), await demo(page, 'date')], ['week', '2027-01-17']);
    await page.locator('.ns-time__days button').nth(2).click();
    assert.deepEqual([await demo(page, 'view'), await demo(page, 'date')], ['day', '2027-01-19']);
    const parts = await open({ app: 'parts' });
    await expect(cell(parts, '2027-01-14').locator('button.ns-day__number')).toHaveCount(0);
  },
  'new event: shows itself while a person draws it, and lasts an hour': async (open) => {
    const page = await open({ view: 'week', quick: '' });
    const from = await center(cell(page, '2027-01-06', 600));
    await pull(page, from, { x: 0, y: from.height * 3 }, { release: false });
    await expect(page.locator('[data-preview]')).toContainText('10:00 AM – 12:00 PM');
    await page.mouse.up();
    await expect(page.getByRole('dialog', { name: 'New event' })).toBeVisible();
    await expect(page.locator('[data-preview]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-preview]')).toHaveCount(0);
    await cell(page, '2027-01-06', 600).click();
    await expect(page.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await page.keyboard.press('Enter');
    assert.deepEqual((await demo(page, 'created')).map(({ start, end }) => (end - start) / 60_000), [60]);
    const late = await open({ view: 'week', quick: '', duration: '120' });
    await cell(late, '2027-01-05', 1410).click();
    await expect(late.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await late.keyboard.press('Enter');
    assert.deepEqual((await demo(late, 'created')).map(({ start, end }) => (end - start) / 60_000), [30]);
    const blocked = await open({ view: 'week', quick: '', blocks: '' });
    await cell(blocked, '2027-01-06', 690).click();
    await expect(blocked.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await blocked.keyboard.press('Enter');
    assert.deepEqual((await demo(blocked, 'created')).map(({ start, end }) => (end - start) / 60_000), [30]);
  },
  'touch: a swipe changes the month, and a vertical one does not': async (_open, { browser, openIn }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    try {
      const page = await openIn(context)({ view: 'month', quick: '' });
      const client = await context.newCDPSession(page);
      const swipe = async (x, y) => {
        const from = await center(cell(page, '2027-01-13'));
        const at = (part) => [{ x: 195 + x * part, y: from.y + y * part }];
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
        for (const part of [0.3, 0.6, 1]) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(part) });
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      const title = page.getByRole('heading', { level: 2 });
      await swipe(20, -150);
      await expect(title).toHaveText('January 2027');
      await swipe(-120, 10);
      await expect(title).toHaveText('February 2027');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    } finally {
      await context.close();
    }
  },
  'new event: a click on an hour opens the field of the title': async (open) => {
    const page = await open({ view: 'week', quick: '', categories: '', actions: '' });
    await cell(page, '2027-01-06', 600).click();
    const panel = page.getByRole('dialog', { name: 'New event' });
    const title = panel.getByRole('textbox', { name: 'Title' });
    await expect(title).toBeFocused();
    await expect(cell(page, '2027-01-06', 600)).toHaveAttribute('data-selected', '');
    await page.keyboard.type('Coffee');
    await panel.getByRole('button', { name: 'Personal' }).click();
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(panel).toHaveCount(0);
    const [event] = await demo(page, 'created');
    assert.deepEqual([event.title, event.categoryIds, event.allDay, new Date(event.start).toISOString()], ['Coffee', ['personal'], false, '2027-01-06T15:00:00.000Z']);
    assert.ok(event.id);
    await expect(page.locator('.ns-event', { hasText: 'Coffee' })).toHaveCount(1);
    assert.deepEqual(await demo(page, 'selection'), []);
    await expect(cell(page, '2027-01-06', 600)).toBeFocused();
  },
  'new event: with the keyboard, over several days': async (open) => {
    const page = await open({ view: 'month', quick: '' });
    await cell(page, '2027-01-12').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await page.keyboard.press('Enter');
    const [event] = await demo(page, 'created');
    assert.deepEqual([event.title, event.start, event.end], ['No title', '2027-01-12', '2027-01-14']);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    assert.deepEqual(await demo(page, 'selection'), []);
    assert.equal((await demo(page, 'created')).length, 1);
  },
  'new event: the form of the app gets the title': async (open) => {
    const page = await open({ view: 'week', quick: '', actions: '' });
    await cell(page, '2027-01-06', 600).click();
    await expect(page.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await page.keyboard.type('Visit');
    await page.getByRole('dialog').getByRole('button', { name: 'New event' }).click();
    const [action, , title] = (await demo(page, 'acted')).at(-1);
    assert.deepEqual([action, title], ['new', 'Visit']);
    assert.deepEqual(await demo(page, 'created'), []);
  },
  'side panel: the small month changes the date': async (open) => {
    const page = await open({ app: 'side', view: 'week', categories: '', resources: '' });
    const month = page.getByRole('group', { name: 'Choose a date' });
    await expect(month.locator('[data-shown]')).toHaveCount(7);
    await month.getByRole('button', { name: 'Friday, January 15, 2027' }).click();
    assert.equal(await demo(page, 'date'), '2027-01-15');
    await expect(cell(page, '2027-01-15', 600)).toHaveCount(1);
    await expect(month.getByRole('button', { name: 'Friday, January 15, 2027' })).toBeFocused();
    for (const [key, name] of [['ArrowDown', 'Friday, January 22, 2027'], ['Home', 'Sunday, January 17, 2027'], ['PageDown', 'Wednesday, February 17, 2027'], ['ArrowLeft', 'Tuesday, February 16, 2027']]) {
      await page.keyboard.press(key);
      await expect(month.getByRole('button', { name })).toBeFocused();
    }
    await page.keyboard.press('Enter');
    assert.equal(await demo(page, 'date'), '2027-02-16');
    await month.getByRole('button', { name: 'Previous month' }).click();
    await expect(month.locator('.ns-navigator__title')).toHaveText('January 2027');
    assert.equal(await demo(page, 'date'), '2027-02-16');
    const panel = page.getByRole('group', { name: 'Side panel' });
    await panel.getByRole('group', { name: 'Categories' }).getByRole('button', { name: 'Meetings' }).click();
    assert.deepEqual(await demo(page, 'visibleCategories'), ['personal']);
    await panel.getByRole('checkbox', { name: 'Van' }).click();
    assert.ok(!(await demo(page, 'visibleResources')).includes('van'));
  },
  'side panel: hides, and goes over the view on a phone': async (open) => {
    const page = await open({ app: 'side', view: 'week' });
    const toggle = button(page, 'Side panel');
    const panel = page.getByRole('group', { name: 'Side panel' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const before = await page.locator('.ns-time').boundingBox();
    await toggle.click();
    await expect(panel).toBeHidden();
    const after = await page.locator('.ns-time').boundingBox();
    assert.ok(after.width > before.width + 200);
    await toggle.click();
    await expect(panel).toBeVisible();
    await toggle.click();
    await page.setViewportSize({ width: 390, height: 740 });
    await toggle.click();
    await expect(panel).toBeVisible();
    const [grid, drawer] = await Promise.all([page.locator('.ns-time').boundingBox(), panel.boundingBox()]);
    assert.ok(grid.width > 340 && drawer.x - grid.x < 2, 'It does not push the view.');
    await panel.getByRole('button', { name: 'Thursday, January 14, 2027' }).click();
    await expect(panel).toBeHidden();
  },
  'look: the text of each style has enough contrast': async (open) => {
    for (const style of ['solid', 'soft', 'outline']) {
      for (const theme of ['dark', 'light']) {
        const page = await open({ view: 'week', style });
        // The background changes with a transition, and a slow machine measures it before the end.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.evaluate((name) => { document.documentElement.dataset.nTheme = name; }, theme);
        await page.evaluate(() => window.demo.events.update((all) => all.map((event, index) => ({ ...event, color: ['#fde047', '#7c3aed', '#111827', '#e11d48', '#f8fafc', '#808080'][index % 6] }))));
        await page.waitForTimeout(200);
        const colors = await page.evaluate(() => {
          const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
          const rgb = (color) => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = color; paint.fillRect(0, 0, 1, 1); return [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => value / 255); };
          return [...document.querySelectorAll('.ns-slot > .ns-event')].map((element) => [rgb(getComputedStyle(element).color), rgb(getComputedStyle(element).backgroundColor)]);
        });
        assert.ok(colors.length > 2);
        for (const [text, back] of colors) {
          const [high, low] = [luminance(text), luminance(back)].sort((a, b) => b - a);
          assert.ok((high + 0.05) / (low + 0.05) >= 4.5, `${style} ${theme}: ${text} on ${back}`);
        }
      }
    }
  },
  'look: a second time zone, and the views in a menu': async (open) => {
    const page = await open({ view: 'week', second: 'Asia/Tokyo' });
    await expect(page.locator('.ns-gutter__zone')).toHaveText(['GMT+9', 'GMT-5']);
    // Nine in the morning in Lima is eleven at night in Tokyo.
    const nine = page.locator('.ns-slot-row').filter({ has: page.locator('[data-ns-minutes="540"]') }).locator('.ns-gutter');
    await expect(nine.locator('.ns-gutter__second')).toHaveText(/^11\sPM$/);
    const other = await open({ app: 'menu', view: 'week' });
    await choose(other, 'View', 'Month');
    assert.equal(await demo(other, 'view'), 'month');
  },
  'keyboard: T goes to today': async (open) => {
    const page = await open({ view: 'month' });
    await cell(page, '2027-01-12').focus();
    await button(page, 'Next month').click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('February 2027');
    await page.locator('.ns-cell[tabindex="0"]').focus();
    await page.keyboard.press('t');
    await expect(page.locator('.ns-cell[data-today]')).toBeFocused();
  },
  'year: shows twelve months and opens a day': async (open) => {
    const page = await open({ view: 'year', years: '' });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('2027');
    await expect(page.locator('.ns-year__month')).toHaveCount(12);
    await expect(page.locator('.ns-year .ns-cell')).toHaveCount(365);
    await expect(cell(page, '2027-01-05')).toHaveAccessibleName(/January 5, 2027, 4 events/);
    // The first of January is a Friday, and the week starts on Sunday.
    const [friday, head] = await Promise.all([cell(page, '2027-01-01'), page.locator('.ns-year__month').first().locator('.ns-year__weekday').nth(5)].map((item) => item.boundingBox()));
    assert.ok(Math.abs(friday.x - head.x) < 2);
    await cell(page, '2027-01-05').locator('button').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('.ns-event')).toHaveCount(4);
    await dialog.locator('.ns-event').first().click();
    await expect(page.getByRole('dialog')).toContainText(/Standup|Design review/);
    await page.keyboard.press('Escape');
    await button(page, 'Next year').click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('2028');
    await button(page, 'February').click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('February 2028');
    assert.equal(await demo(page, 'view'), 'month');
  },
  'year: goes over the days with the keyboard': async (open) => {
    const page = await open({ view: 'year', years: '' });
    await cell(page, '2027-01-31').focus();
    for (const [key, date] of [['ArrowRight', '2027-02-01'], ['ArrowDown', '2027-02-08'], ['Home', '2027-02-07'], ['End', '2027-02-13'], ['ArrowUp', '2027-02-06']]) {
      await page.keyboard.press(key);
      await expect(cell(page, date)).toBeFocused();
    }
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Enter');
    const [range] = await demo(page, 'selection');
    assert.deepEqual([range.start, range.end], ['2027-02-06', '2027-02-09']);
  },
  'timeline of the year: has the months over its days': async (open) => {
    const page = await open({ view: 'timeline-year', years: '', resources: '' });
    await expect(page.getByRole('columnheader', { name: 'January', exact: true })).toHaveAttribute('aria-colspan', '31');
    await expect(event(page, 'repair')).toHaveCount(1);
    const columns = await page.locator('.ns-timeline__head [role="columnheader"]').count();
    assert.ok(columns < 200, 'Only the days near the view are in the page.');
    const [day, repair] = await Promise.all([page.locator('[data-ns-cell="2027-01-06"][data-ns-resource="van"]'), event(page, 'repair')].map((item) => item.boundingBox()));
    assert.ok(Math.abs(day.x - repair.x) < 3 && repair.width > day.width * 2.5 && repair.width < day.width * 3.2);
  },
  'categories: give colors and hide their events': async (open) => {
    const page = await open({ view: 'week', categories: '' });
    const legend = page.getByRole('group', { name: 'Categories' });
    await expect(event(page, 'standup')).toHaveAccessibleName(/Meetings/);
    assert.match(await event(page, 'standup').evaluate((element) => element.style.getPropertyValue('--ns-event')), /success/);
    await legend.getByRole('button', { name: 'Meetings' }).click();
    await expect(event(page, 'standup')).toHaveCount(0);
    await expect(event(page, 'call')).toHaveCount(1);
    await expect(legend.getByRole('button', { name: 'Meetings' })).toHaveAttribute('aria-pressed', 'false');
    assert.deepEqual(await demo(page, 'visibleCategories'), ['personal']);
    await legend.getByRole('button', { name: 'Meetings' }).click();
    await expect(event(page, 'standup')).toHaveCount(1);
    assert.equal(await demo(page, 'visibleCategories'), null);
    await event(page, 'lunch').click();
    await expect(page.getByRole('dialog')).toContainText('Personal');
  },
  'menu: has the actions of an event, with mouse and keyboard': async (open) => {
    const page = await open({ view: 'week', actions: '', rename: '', select: '' });
    await event(page, 'call').click({ button: 'right' });
    const menu = page.getByRole('menu', { name: 'Actions of Client call' });
    await expect(menu.locator('kbd')).toHaveText(['F2', 'X', 'C', 'Delete']);
    await expect(menu.getByRole('menuitem')).toHaveText([/Rename/, /Select/, /Copy/, /Delete/]);
    await expect(menu.getByRole('menuitem').first()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
    await page.keyboard.press('c');
    await expect(menu.getByRole('menuitem', { name: 'Copy' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveCount(0);
    await expect(event(page, 'call')).toBeFocused();
    assert.deepEqual(await demo(page, 'acted'), [['copy', ['call']]]);
    await event(page, 'lunch').click({ button: 'right' });
    await expect(page.getByRole('menuitem')).toHaveText([/Rename/, /Select/, /Copy/]);
    await page.keyboard.press('Escape');
    await expect(event(page, 'lunch')).toBeFocused();
    await page.keyboard.press('Delete');
    await event(page, 'call').focus();
    await page.keyboard.press('Delete');
    await expect(event(page, 'call')).toHaveCount(0);
    assert.deepEqual((await demo(page, 'acted')).at(-1), ['delete', ['call']]);
  },
  'menu: has the same actions in the details and over the time': async (open) => {
    const page = await open({ view: 'week', actions: '' });
    await event(page, 'design').click();
    await page.getByRole('dialog').getByRole('button', { name: 'Copy' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    assert.deepEqual(await demo(page, 'acted'), [['copy', ['design']]]);
    await cell(page, '2027-01-06', 600).click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'New event' }).click();
    const [action, start] = (await demo(page, 'acted')).at(-1);
    assert.deepEqual([action, new Date(start).toISOString()], ['new', '2027-01-06T15:00:00.000Z']);
    assert.equal((await demo(page, 'selection')).length, 1);
  },
  'menu: goes to another event with the right button': async (open) => {
    const page = await open({ view: 'week', actions: '' });
    await event(page, 'design').click({ button: 'right' });
    await expect(page.getByRole('menu')).toHaveAccessibleName('Actions of Design review');
    const call = await center(event(page, 'call'));
    await page.mouse.click(call.x, call.y + 10, { button: 'right' });
    await expect(page.getByRole('menu')).toHaveAccessibleName('Actions of Client call');
    const menu = await page.getByRole('menu').boundingBox();
    assert.ok(Math.abs(menu.x - call.x) < 3, 'It opens under the pointer.');
  },
  'menu: leaves the one of the browser without actions': async (open) => {
    const page = await open({ view: 'week' });
    await page.evaluate(() => document.addEventListener('contextmenu', (menu) => { window.prevented = menu.defaultPrevented; }));
    await event(page, 'call').click({ button: 'right' });
    assert.equal(await page.evaluate(() => window.prevented), false);
    await expect(page.getByRole('menu')).toHaveCount(0);
  },
  'selected events: with mouse, keyboard and their actions': async (open) => {
    const page = await open({ view: 'week', select: '', actions: '' });
    await event(page, 'standup').click({ modifiers: ['Control'] });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await event(page, 'call').focus();
    await page.keyboard.press('x');
    await expect(event(page, 'call')).toHaveAccessibleName(/Selected/);
    const bar = page.getByRole('group', { name: '2 events selected' });
    await expect(bar).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('2 events selected');
    await event(page, 'call').click({ button: 'right' });
    await expect(page.getByRole('menuitem')).toHaveText([/Clear selection/, /Copy/, /Delete/]);
    await page.getByRole('menuitem', { name: 'Copy' }).click();
    assert.deepEqual((await demo(page, 'acted')).at(-1), ['copy', ['standup', 'call']]);
    await bar.getByRole('button', { name: 'Delete' }).click();
    await expect(event(page, 'standup')).toHaveCount(0);
    await expect(bar).toHaveCount(0);
    await cell(page, '2027-01-06', 600).focus();
    await page.keyboard.press('Control+a');
    assert.equal((await demo(page, 'selectedEvents')).length, 4);
    await page.keyboard.press('Escape');
    assert.deepEqual(await demo(page, 'selectedEvents'), []);
    // A click alone opens the details and leaves the selection.
    await event(page, 'design').click({ modifiers: ['Shift'] });
    await event(page, 'lunch').click();
    await expect(page.getByRole('dialog')).toContainText('Lunch');
    assert.deepEqual(await demo(page, 'selectedEvents'), []);
  },
  'selected events: one that repeats stays when the week changes': async (open) => {
    const page = await open({ view: 'week', series: '', select: '', actions: '' });
    await event(page, 'daily@2027-01-06').click({ modifiers: ['Control'] });
    await button(page, 'Next week').click();
    await page.getByRole('group', { name: '1 event selected' }).getByRole('button', { name: 'Delete' }).click();
    await button(page, 'Previous week').click();
    await expect(event(page, 'daily@2027-01-06')).toHaveCount(0);
    await expect(event(page, 'daily@2027-01-07')).toHaveCount(1);
  },
  'rename: writes the title over the event': async (open) => {
    const page = await open({ view: 'week', rename: '' });
    await event(page, 'call').focus();
    await page.keyboard.press('F2');
    const field = page.getByRole('textbox', { name: 'Title' });
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('Client call');
    await page.keyboard.type('Call with Ana');
    await page.keyboard.press('Enter');
    await expect(event(page, 'call')).toContainText('Call with Ana');
    await expect(event(page, 'call')).toBeFocused();
    const [change] = await page.evaluate(() => window.demo.changes.map(({ reason, event }) => [reason, event.title]));
    assert.deepEqual(change, ['rename', 'Call with Ana']);
    await page.keyboard.press('F2');
    await expect(field).toBeFocused();
    await page.keyboard.type('Nothing');
    await page.keyboard.press('Escape');
    await expect(field).toHaveCount(0);
    await expect(event(page, 'call')).toBeFocused();
    await expect(event(page, 'call')).toContainText('Call with Ana');
    await page.keyboard.press('F2');
    await expect(field).toBeFocused();
    await page.keyboard.type('Outside');
    await page.getByRole('heading', { level: 2 }).click();
    await expect(event(page, 'call')).toContainText('Outside');
  },
  'rename: asks for the events of a series': async (open) => {
    const page = await open({ view: 'week', rename: '', series: '' });
    await event(page, 'daily@2027-01-06').focus();
    await page.keyboard.press('F2');
    await expect(page.getByRole('textbox', { name: 'Title' })).toBeFocused();
    await page.keyboard.type('Morning');
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: /following/ }).click();
    await expect(event(page, 'daily@2027-01-05')).toContainText('Daily');
    await expect(page.locator('.ns-event', { hasText: 'Morning' })).toHaveCount(3);
  },
  'details over the mouse: wait, stay and go': async (open) => {
    const page = await open({ view: 'week', hover: '' });
    const card = page.locator('.ns-hover');
    await page.evaluate(() => {
      const call = document.querySelector('[data-event-id="call"]');
      call.addEventListener('pointerenter', () => { window.entered = performance.now(); }, { once: true });
      new MutationObserver((_, observer) => {
        if (!document.querySelector('.ns-hover')) return;
        window.waited = performance.now() - window.entered;
        observer.disconnect();
      }).observe(document.body, { childList: true, subtree: true });
    });
    await event(page, 'call').hover();
    await expect(card).toContainText('Client call');
    assert.ok((await page.evaluate(() => window.waited)) > 300, 'It waits before it shows.');
    await card.hover();
    await page.waitForTimeout(350);
    await expect(card).toHaveCount(1);
    await page.mouse.move(5, 5);
    await expect(card).toHaveCount(0);
    await event(page, 'lunch').hover();
    await expect(card).toContainText('Lunch');
    await page.keyboard.press('Escape');
    await expect(card).toHaveCount(0);
    await event(page, 'lunch').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(card).toHaveCount(0);
  },
  'print: leaves only the scheduler, with everything': async (open) => {
    const page = await open({ view: 'timeline-day', many: 200, height: '400px' });
    await page.evaluate(() => {
      window.print = () => { window.printed = true; };
      S.NScheduler.prototype.print.call(ng.getComponent(document.querySelector('n-scheduler')));
    });
    await page.waitForFunction(() => window.printed);
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('rowheader')).toHaveCount(200);
    await expect(page.getByText('Before')).toBeHidden();
    const size = await page.evaluate(() => {
      const grid = document.querySelector('.ns-timeline');
      return { height: document.documentElement.scrollHeight, theme: document.querySelector('.ns-scheduler').dataset.nTheme, over: grid.scrollWidth - grid.clientWidth };
    });
    assert.ok(size.height > 200 * 30, 'The page has the whole height.');
    assert.equal(size.theme, 'light');
    assert.ok(size.over <= 1, 'It fits in the width of the paper.');
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(page.getByText('Before')).toBeVisible();
    await expect(page.locator('[data-ns-print]')).toHaveCount(0);
    await expect(page.locator('[data-n-theme]')).toHaveCount(0);
  },
  'calendars: change the dates and the digits': async (open) => {
    let page = await open({ view: 'month', calendar: 'persian' });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(/Dey.*Bahman.*1405/);
    await expect(cell(page, '2027-01-21')).toContainText('Bahman');
    await expect(cell(page, '2027-01-05')).toHaveAccessibleName(/Dey 15, 1405/);
    page = await open({ view: 'month', digits: 'arab' });
    await expect(cell(page, '2027-01-05')).toContainText('٥');
  },
  'timeline: puts the events in the rows of their resources': async (open) => {
    const page = await open({ view: 'timeline-day', resources: '', loose: '' });
    await expect(page.getByRole('rowheader')).toHaveText([/North building/, /Room A/, /Room B/, /Van/, /No resource/]);
    await expect(event(page, 'both')).toHaveCount(2);
    await expect(event(page, 'both').first()).toHaveAccessibleName(/Workshop.*Room A, Room B/);
    const [sync, demoBox, nine, ten] = await Promise.all(
      [event(page, 'sync'), event(page, 'demo'), slot(page, 'room-a', 540), slot(page, 'room-a', 600)].map((item) => item.boundingBox()),
    );
    assert.ok(Math.abs(sync.x - nine.x) < 3 && Math.abs(sync.x + sync.width - ten.x) < 3, 'It takes its hours.');
    assert.ok(demoBox.y >= sync.y + sync.height, 'Events at the same time have their own line.');
    // The title of the event is at its start.
    const title = await event(page, 'sync').locator('.ns-event__title').boundingBox();
    assert.ok(title.x - sync.x < 14);
    // The calendar opens at 8:00, after the names.
    const [gutter, eight] = await Promise.all([page.locator('.ns-timeline__row .ns-gutter').first().boundingBox(), slot(page, 'room-a', 480).boundingBox()]);
    assert.ok(Math.abs(gutter.x + gutter.width - eight.x) < 3);
    await expect(slot(page, 'room-b', 540)).toHaveAttribute('data-closed', '');
    await expect(slot(page, 'room-b', 600)).not.toHaveAttribute('data-closed', '');
  },
  'timeline: without resources, and the other periods': async (open) => {
    let page = await open({ view: 'timeline-week', timelines: '' });
    await expect(page.getByRole('rowheader')).toHaveCount(1);
    await expect(event(page, 'trip')).toHaveCount(1);
    await button(page, 'Month timeline').click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('January 2027');
    await expect(event(page, 'trip')).toBeVisible();
    await button(page, 'Next month').click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('February 2027');
    page = await open({ view: 'timeline-day', resources: '', tdays: 14, tslot: 1440 });
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(/Jan 5 – 18, 2027/);
    await expect(page.locator('.ns-timeline__head [role="columnheader"]')).toHaveCount(15);
  },
  'timeline: a group hides its resources and sums them up': async (open) => {
    const page = await open({ view: 'timeline-day', resources: '' });
    await button(page, 'Collapse North building').click();
    await expect(page.getByRole('rowheader')).toHaveCount(2);
    assert.deepEqual(await demo(page, 'collapsed'), ['north']);
    await expect(page.locator('.ns-resource__count')).toHaveText('3 events');
    await expect(page.locator('.ns-summary')).toHaveText(['2', '1']);
    await button(page, 'Expand North building').click();
    await expect(page.getByRole('rowheader')).toHaveCount(4);
  },
  'timeline: moves and selects with the keyboard': async (open) => {
    const page = await open({ view: 'timeline-day', resources: '' });
    await slot(page, 'room-a', 480).focus();
    await page.keyboard.press('ArrowDown');
    await expect(slot(page, 'room-b', 480)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Enter');
    const [range] = await demo(page, 'selected');
    assert.deepEqual(range.resourceIds, ['room-b']);
    assert.equal(range.end - range.start, 3_600_000);
    await expect(slot(page, 'room-b', 540)).toHaveAttribute('aria-selected', 'true');
    await expect(slot(page, 'room-a', 540)).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('status')).toContainText('Room B');
    // The end of the day is out of sight, and the next one is another day.
    await page.keyboard.press('End');
    await expect(slot(page, 'room-b', 1410)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-ns-cell="2027-01-06"][data-ns-resource="room-b"][data-ns-minutes="0"]')).toBeFocused();
    // A group does not take events.
    await expect(page.locator('[data-ns-resource="north"]').first()).toHaveAttribute('aria-disabled', 'true');
  },
  'timeline: drags to another time and resource': async (open) => {
    const page = await open({ view: 'timeline-day', resources: '', edit: '' });
    const from = await center(event(page, 'sync'));
    const van = await center(slot(page, 'van', 540));
    const width = (await slot(page, 'van', 540).boundingBox()).width;
    await pull(page, from, { x: width * 2, y: van.y - from.y });
    assert.deepEqual(await lastChange(page), ['sync', 'move', '01-05T15:00', '01-05T16:00']);
    assert.deepEqual(await resourcesOf(page, 'sync'), ['van']);
    await expect(event(page, 'sync')).toHaveAttribute('data-resource-id', 'van');
    // An event of two resources only leaves the one from which it goes.
    const shared = page.locator('[data-event-id="both"][data-resource-id="room-b"]');
    const start = await center(shared);
    await pull(page, start, { x: 0, y: van.y - start.y });
    assert.deepEqual(await resourcesOf(page, 'both'), ['room-a', 'van']);
    // The right side changes the end.
    const box = await event(page, 'demo').boundingBox();
    await pull(page, { x: box.x + box.width - 2, y: box.y + 8 }, { x: width, y: 0 });
    assert.deepEqual(await lastChange(page), ['demo', 'resize', '01-05T14:30', '01-05T16:30']);
    // The row of a group says no.
    const count = (await demo(page, 'changes')).length;
    const group = await center(page.locator('[data-ns-resource="north"][data-ns-minutes="540"]'));
    const again = await center(event(page, 'demo'));
    await pull(page, again, { x: 0, y: group.y - again.y }, { release: false });
    await expect(page.locator('[data-not-allowed]')).toHaveCount(1);
    await page.mouse.up();
    assert.equal((await demo(page, 'changes')).length, count);
  },
  'timeline: moves to another resource and over midnight with the keyboard': async (open) => {
    const page = await open({ view: 'timeline-week', resources: '', edit: '' });
    await event(page, 'late').focus();
    await page.keyboard.press('m');
    for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('status')).toContainText('Room B');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['late', 'move', '01-06T05:00', '01-06T06:00']);
    assert.deepEqual(await resourcesOf(page, 'late'), ['room-b']);
    await expect(event(page, 'late')).toHaveAccessibleName(/Room B/);
    await expect(event(page, 'late')).toBeFocused();
    await page.keyboard.press('r');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['late', 'resize', '01-06T05:00', '01-06T06:30']);
  },
  'timeline: overlaps count in each resource': async (open) => {
    const page = await open({ view: 'timeline-day', resources: '', edit: '', nooverlap: '' });
    const from = await center(event(page, 'sync'));
    const width = (await slot(page, 'van', 540).boundingBox()).width;
    await pull(page, from, { x: width * 4, y: 0 });
    assert.equal(await lastChange(page), null, 'The room is busy.');
    const van = await center(slot(page, 'van', 540));
    await pull(page, from, { x: width * 4, y: van.y - from.y });
    assert.deepEqual(await resourcesOf(page, 'sync'), ['van']);
  },
  'timeline: renders only what is in sight': async (open) => {
    const page = await open({ view: 'timeline-week', many: 2000, edit: '' });
    const rows = page.locator('.ns-timeline__row');
    assert.ok((await rows.count()) < 40);
    await expect(page.getByRole('grid')).toHaveAttribute('aria-rowcount', '2002');
    await page.locator('.ns-timeline').evaluate((grid) => (grid.scrollTop = grid.scrollHeight));
    await expect(event(page, 'e1999')).toBeVisible();
    assert.ok((await rows.count()) < 40);
    // The keyboard reaches a row that was not there.
    await page.locator('[data-ns-cell][tabindex="0"]').focus();
    for (let step = 0; step < 30; step++) await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-ns-resource="r30"]:focus')).toBeInViewport();
    // The event with the focus stays while people scroll.
    await event(page, 'e30').focus();
    await page.locator('.ns-timeline').evaluate((grid) => (grid.scrollTop = 30000));
    await expect(event(page, 'e900')).toBeVisible();
    await expect(event(page, 'e30')).toBeFocused();
  },
  'timeline: scrolls while an event goes to a far resource': async (open) => {
    const page = await open({ view: 'timeline-day', many: 60, edit: '' });
    const grid = await page.locator('.ns-timeline').boundingBox();
    const from = await center(event(page, 'e6'));
    await pull(page, from, { x: 0, y: grid.y + grid.height - 6 - from.y }, { release: false });
    await expect(page.locator('[data-preview][data-view]')).toHaveCount(1);
    await expect.poll(() => page.locator('.ns-timeline').evaluate((item) => item.scrollHeight - item.clientHeight - item.scrollTop)).toBeLessThan(1);
    await page.mouse.up();
    await expect.poll(() => resourcesOf(page, 'e6')).toEqual(['r59']);
  },
  'timeline: from right to left': async (open) => {
    const page = await open({ view: 'timeline-day', resources: '', edit: '', rtl: '' });
    await slot(page, 'room-a', 540).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(slot(page, 'room-a', 570)).toBeFocused();
    const width = (await slot(page, 'room-a', 540).boundingBox()).width;
    await pull(page, await center(event(page, 'sync')), { x: -width, y: 0 });
    assert.deepEqual(await lastChange(page), ['sync', 'move', '01-05T14:30', '01-05T15:30']);
  },
  'resources: columns by resource and by date': async (open) => {
    const page = await open({ view: 'week', resources: '', group: 'resource', edit: '' });
    await expect(page.locator('.ns-head-cell--resource')).toHaveText([/North building/, '', 'Room A', 'Room B', 'Van']);
    await expect(page.locator('.ns-time__days .ns-head-cell')).toHaveCount(21);
    // A whole-day event is one bar in its resource.
    await expect(event(page, 'repair')).toHaveCount(1);
    await expect(column(page, '2027-01-06', 'van', 540)).toHaveAccessibleName(/^Van, Wednesday/);
    await set(page, 'groupBy', 'date');
    await expect(page.locator('.ns-time__days .ns-head-cell')).toHaveCount(7);
    await expect(event(page, 'repair')).toHaveCount(3);
    await set(page, 'view', 'day');
    await expect(page.locator('.ns-time__days .ns-head-cell')).toHaveCount(1);
    const from = await center(event(page, 'sync'));
    const to = await center(column(page, '2027-01-05', 'room-b', 540));
    await pull(page, from, { x: to.x - from.x, y: 0 });
    assert.deepEqual(await resourcesOf(page, 'sync'), ['room-b']);
    assert.deepEqual(await lastChange(page), ['sync', 'move', '01-05T14:00', '01-05T15:00']);
    await event(page, 'sync').focus();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.deepEqual(await resourcesOf(page, 'sync'), ['van']);
    await button(page, 'Collapse North building').click();
    await expect(page.locator('.ns-head-cell--resource')).toHaveCount(2);
  },
  'resources: in the month, each one has its events': async (open) => {
    const page = await open({ resources: '', group: 'resource', nodetails: '' });
    await expect(page.locator('.ns-month__week').first().getByRole('gridcell')).toHaveCount(21);
    await expect(column(page, '2027-01-05', 'room-a').locator('.ns-event')).toHaveCount(3);
    await expect(column(page, '2027-01-05', 'room-b').locator('.ns-event')).toHaveCount(1);
    await column(page, '2027-01-09', 'room-a').focus();
    await page.keyboard.press('ArrowRight');
    await expect(column(page, '2027-01-03', 'room-b')).toBeFocused();
    await page.keyboard.press('Enter');
    assert.deepEqual((await demo(page, 'selected'))[0].resourceIds, ['room-b']);
  },
  'resources: people choose which ones they see': async (open) => {
    const page = await open({ view: 'timeline-day', resources: '' });
    await button(page, 'Resources').click();
    const list = page.getByRole('dialog', { name: 'Resources' });
    await list.getByLabel('North building').uncheck();
    assert.deepEqual(await demo(page, 'visibleResources'), ['van']);
    await expect(page.locator('.ns-timeline__row')).toHaveCount(1);
    await expect(list.getByLabel('Van')).toBeDisabled();
    await list.getByLabel('Room B').check();
    await expect.poll(() => list.getByLabel('North building').evaluate((box) => box.indeterminate)).toBe(true);
    await expect(page.locator('.ns-timeline__row')).toHaveCount(3);
    await list.getByRole('button', { name: 'Show all' }).click();
    assert.equal(await demo(page, 'visibleResources'), null);
  },
  'resources: a phone shows one at a time': async (open) => {
    const page = await open({ view: 'day', resources: '', group: 'resource' });
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(page.locator('.ns-time__days .ns-head-cell')).toHaveCount(1);
    await expect(event(page, 'sync')).toBeVisible();
    // It still opens at 8:00.
    const hour = column(page, '2027-01-05', 'room-a', 480);
    await expect.poll(async () => (await hour.boundingBox()).y - (await page.locator('.ns-time__head').evaluate((head) => head.getBoundingClientRect().bottom))).toBeLessThan(12);
    await expect(hour).toBeInViewport();
    await choose(page, 'Resources', 'Room B');
    await expect(event(page, 'sync')).toHaveCount(0);
    await expect(event(page, 'both')).toBeVisible();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  },
  'resources: a template, and the names in the details': async (open) => {
    const page = await open({ app: 'resource', view: 'day', resources: '', group: 'resource' });
    await expect(page.locator('.custom-resource').filter({ hasText: 'Room A' })).toHaveText('Room A (3)');
    await event(page, 'both').first().click();
    await expect(page.getByRole('dialog', { name: 'Workshop' })).toContainText('Room A, Room B');
  },
  'hydration: the browser keeps the page of the server and then uses its zone': async (_open, { browser, hydration }) => {
    const context = await browser.newContext({ timezoneId: 'Asia/Tokyo' });
    try {
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => /NG0?\d+|error/i.test(message.text()) && problems.push(message.text()));
      await page.route('http://scheduler.test/**', (route) => route.fulfill({ contentType: 'text/html', body: hydration.html }));
      await page.goto('http://scheduler.test/');
      await expect(event(page, 'call')).toHaveAccessibleName(/02:00/);
      await page.evaluate(() => (document.querySelector('.ns-time').fromServer = true));
      await page.addScriptTag({ content: hydration.script });
      await expect(event(page, 'call')).toHaveAccessibleName(/11:00/);
      assert.ok(await page.evaluate(() => document.querySelector('.ns-time').fromServer), 'Angular made the page again.');
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  },
  'month: shows the weeks, the bars and the hidden events': async (open) => {
    const page = await open();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('January 2027');
    await expect(page.locator('.ns-month__week')).toHaveCount(6);
    await expect(cell(page, '2026-12-31')).toHaveAttribute('data-outside', '');
    // The trip crosses two weeks, so it has two bars.
    await expect(event(page, 'trip')).toHaveCount(2);
    await expect(event(page, 'trip').first()).toHaveAttribute('data-continues-after', '');
    await expect(event(page, 'trip').last()).toHaveAttribute('data-continues-before', '');
    const bar = await event(page, 'trip').last().boundingBox();
    const end = await cell(page, '2027-01-11').boundingBox();
    assert.ok(Math.abs(bar.x + bar.width - (end.x + end.width)) < 5, 'The bar ends with its last day.');
    await expect(button(page, 'Show 2 more on Tuesday, January 5, 2027')).toHaveText('+2 more');
  },
  'month: changes with the toolbar and the models': async (open) => {
    const page = await open();
    await button(page, 'Next month').click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('February 2027');
    assert.equal(await demo(page, 'date'), '2027-02-05');
    await set(page, 'date', '2025-07-14');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('July 2025');
    await button(page, 'Today').click();
    await expect(page.locator('.ns-day[data-today]')).toHaveAttribute('aria-current', 'date');
    await button(page, 'Week').click();
    assert.equal(await demo(page, 'view'), 'week');
    await expect(button(page, 'Week')).toHaveAttribute('aria-pressed', 'true');
  },
  'month: work week and numbers of the weeks': async (open) => {
    const page = await open({ workweek: '', numbers: '' });
    await expect(page.getByRole('columnheader')).toHaveCount(6);
    await expect(page.getByRole('rowheader').first()).toHaveAccessibleName('Week 53');
    // The arrows jump over the weekend.
    await cell(page, '2027-01-08').focus();
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, '2027-01-11')).toBeFocused();
  },
  'the list of hidden events opens, and then the details': async (open) => {
    const page = await open();
    const more = button(page, 'Show 2 more on Tuesday, January 5, 2027');
    await more.click();
    const list = page.getByRole('dialog', { name: 'Tuesday, January 5, 2027' });
    await expect(list.getByRole('listitem')).toHaveCount(4);
    await list.locator('[data-event-id="lunch"]').click();
    const details = page.getByRole('dialog', { name: 'Lunch' });
    await expect(details).toContainText('Jan 5, 2027');
    await expect(list).toHaveCount(0);
    await expect(details.getByRole('button', { name: 'Close' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(details).toHaveCount(0);
    await expect(more).toBeFocused();
    assert.deepEqual(await demo(page, 'activated'), ['lunch']);
  },
  'details: a template, a click outside, and none': async (open) => {
    let page = await open({ app: 'details' });
    await event(page, 'holiday').click();
    await page.locator('.custom').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await event(page, 'holiday').click();
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await page.getByRole('heading', { level: 2 }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    page = await open({ nodetails: '' });
    await event(page, 'holiday').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    assert.deepEqual(await demo(page, 'activated'), ['holiday']);
  },
  'week: puts the events in their hours and next to each other': async (open) => {
    const page = await open({ view: 'week' });
    const [standup, design, nine, eleven] = await Promise.all(
      [event(page, 'standup'), event(page, 'design'), cell(page, '2027-01-05', 540), cell(page, '2027-01-05', 660)].map((item) => item.boundingBox()),
    );
    assert.ok(Math.abs(design.y - nine.y) < 3 && Math.abs(design.y + design.height - eleven.y) < 4);
    assert.ok(design.x + design.width <= standup.x + 1, 'They do not cover each other.');
    assert.ok(Math.abs(standup.width - design.width) < 2);
    await expect(event(page, 'trip')).toHaveAttribute('data-variant', 'bar');
    // It goes over midnight: one part in each day.
    await expect(event(page, 'night')).toHaveCount(2);
    // It opens at 8:00, below the header, with space for the text of the hour.
    const eight = await cell(page, '2027-01-05', 480).boundingBox();
    const head = await page.locator('.ns-time__head').boundingBox();
    assert.ok(Math.abs(eight.y - (head.y + head.height) - 10) < 2);
  },
  'week: another time zone moves the events, but not the all-day ones': async (open) => {
    const page = await open({ view: 'week' });
    await expect(event(page, 'standup')).toHaveAccessibleName(/9:00/);
    await set(page, 'timeZone', 'Asia/Tokyo');
    await expect(event(page, 'standup')).toHaveAccessibleName(/11:00 – 11:30\sPM/);
    await expect(event(page, 'trip')).toHaveAccessibleName(/Jan 8/);
    await expect(page.locator('.ns-gutter__zone')).toHaveText('GMT+9');
    await set(page, 'hourCycle', 'h23');
    await expect(event(page, 'standup')).toHaveAccessibleName(/23:00/);
  },
  'week: closed hours and the current time': async (open) => {
    const page = await open({ view: 'week', business: '' });
    await expect(cell(page, '2027-01-05', 510)).toHaveAttribute('data-closed', '');
    await expect(cell(page, '2027-01-05', 540)).not.toHaveAttribute('data-closed');
    await expect(cell(page, '2027-01-03', 720)).toHaveAttribute('data-closed', '');
    await expect(page.locator('.ns-now')).toHaveCount(0);
    await button(page, 'Today').click();
    await expect(page.locator('.ns-slot[data-today] .ns-now')).toHaveCount(1);
  },
  'agenda: groups by day, and says when there is nothing': async (open) => {
    const page = await open({ view: 'agenda' });
    await expect(page.locator('.ns-agenda__day')).toHaveCount(7);
    await expect(page.getByRole('heading', { name: 'Tuesday, January 5, 2027' })).toBeVisible();
    await set(page, 'events', []);
    await expect(page.getByText('No events in these days.')).toBeVisible();
  },
  'keyboard: one tab stop, arrows, events and pages': async (open) => {
    const page = await open();
    await button(page, 'Agenda').focus();
    await page.keyboard.press('Tab');
    await expect(cell(page, '2027-01-05')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(event(page, 'design')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(cell(page, '2027-01-05')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(cell(page, '2027-01-12')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cell(page, '2027-01-10')).toBeFocused();
    await page.keyboard.press('End');
    await expect(cell(page, '2027-01-16')).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(cell(page, '2027-02-16')).toBeFocused();
    await page.keyboard.press('PageUp');
    await expect(cell(page, '2027-01-16')).toBeFocused();
    // Up from the first week goes to the month before.
    for (let step = 0; step < 4; step += 1) await page.keyboard.press('ArrowUp');
    await expect(cell(page, '2026-12-19')).toBeFocused();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('December 2026');
  },
  'series: shows each time, and says when it repeats': async (open) => {
    const page = await open({ series: '', view: 'week' });
    await expect(page.locator('.ns-event')).toHaveCount(6);
    await expect(event(page, 'daily@2027-01-06')).toHaveAccessibleName(/^Daily, Jan 6, 2027.*, Repeats$/);
    await event(page, 'daily@2027-01-06').click();
    await expect(page.getByRole('dialog')).toContainText('Every week on Monday, Tuesday, Wednesday, Thursday, and Friday, until Mar 31, 2027');
    await page.keyboard.press('Escape');
    await button(page, 'Next week').click();
    await expect(event(page, 'daily@2027-01-15')).toBeVisible();
    await expect(event(page, 'review')).toHaveCount(0);
  },
  'series: a person moves one, the following ones or all of them': async (open) => {
    const starts = (page) => page.locator('.ns-event[data-event-id*="daily"]').evaluateAll((all) =>
      all.map((one) => one.closest('[data-ns-cell]').dataset.nsCell.slice(-2) + ' ' + one.closest('[data-ns-cell]').dataset.nsMinutes / 60));
    for (const [choice, expected] of [
      ['Only this one', ['04 9', '05 9', '06 10', '07 9', '08 9']],
      ['This one and the following ones', ['04 9', '05 9', '06 10', '07 10', '08 10']],
      ['All of them', ['04 10', '05 10', '06 10', '07 10', '08 10']],
    ]) {
      const page = await open({ series: '', view: 'week', edit: '' });
      await event(page, 'daily@2027-01-06').focus();
      await page.keyboard.press('m');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog', { name: 'Which events of Daily change?' })).toContainText('10:00');
      await expect(button(page, 'Only this one')).toBeFocused();
      assert.equal((await demo(page, 'changes')).length, 0);
      await button(page, choice).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect.poll(async () => (await starts(page)).sort()).toEqual(expected);
      await expect(page.locator('[data-preview]')).toHaveCount(0);
      await expect(cell(page, '2027-01-06', 600)).toBeFocused();
    }
  },
  'series: closing the question leaves the event in its place': async (open) => {
    const page = await open({ series: '', view: 'week', edit: '' });
    const from = await center(event(page, 'daily@2027-01-06'));
    const to = await center(cell(page, '2027-01-07', 600));
    await pull(page, from, { x: to.x - from.x, y: to.y - from.y });
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('[data-preview]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('[data-preview], [data-dragging]')).toHaveCount(0);
    assert.equal((await demo(page, 'changes')).length, 0);
    await expect(event(page, 'daily@2027-01-06')).toBeVisible();
    // The app can answer the question, and an event that does not repeat has none.
    await set(page, 'scope', 'one');
    await pull(page, from, { x: to.x - from.x, y: to.y - from.y });
    assert.equal(await page.evaluate(() => window.demo.changes.at(-1).scope), 'one');
    assert.equal((await demo(page, 'events')).length, 3);
  },
  'series: the keyboard takes one to another month': async (open) => {
    const page = await open({ series: '', edit: '' });
    await event(page, 'daily@2027-01-29').focus();
    await page.keyboard.press('m');
    for (let week = 0; week < 2; week++) await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('February 2027');
    await expect(page.locator('[data-preview]')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await button(page, 'Only this one').click();
    await expect.poll(() => lastChange(page)).toEqual(['daily@2027-01-29', 'move', '02-12T14:00', '02-12T14:30']);
    await expect(event(page, 'daily@2027-01-29')).toBeVisible();
  },
  'blocked time: nobody selects it or puts an event in it': async (open) => {
    const page = await open({ blocks: '', view: 'week', edit: '' });
    const noon = cell(page, '2027-01-04', 720);
    await expect(noon).toHaveAttribute('aria-disabled', 'true');
    await expect(noon).toHaveAccessibleName(/Blocked, Lunch break$/);
    await expect(noon.locator('.ns-block')).toHaveText('Lunch break');
    await noon.click({ force: true });
    assert.equal((await demo(page, 'selected')).length, 0);
    // A selection stops before it.
    await drag(page, cell(page, '2027-01-04', 660), cell(page, '2027-01-04', 810));
    assert.deepEqual(await page.evaluate(() => window.demo.selected.map(({ start, end }) => [start.toISOString(), end.toISOString()])), [['2027-01-04T16:00:00.000Z', '2027-01-04T16:30:00.000Z']]);
    const from = await center(event(page, 'call'));
    const to = await center(cell(page, '2027-01-08', 900));
    await pull(page, from, { x: to.x - from.x, y: to.y - from.y }, { release: false });
    await expect(page.locator('[data-preview]')).toHaveAttribute('data-not-allowed', '');
    await page.mouse.up();
    assert.equal(await lastChange(page), null);
    await button(page, 'Month').click();
    await expect(cell(page, '2027-01-08')).toHaveAttribute('aria-disabled', 'true');
    await expect(cell(page, '2027-01-08').locator('.ns-day__blocked')).toHaveText('Public holiday');
    await expect(cell(page, '2027-01-04')).not.toHaveAttribute('aria-disabled', 'true');
  },
  'blocked time: a group blocks its resources': async (open) => {
    const page = await open({ blocks: '', resources: '', timelines: '', view: 'timeline-day' });
    const place = (resource, minutes) => page.locator(`.ns-cell[data-ns-resource="${resource}"][data-ns-minutes="${minutes}"]`);
    await expect(place('room-a', 840)).toHaveAttribute('data-blocked', '');
    await expect(place('room-b', 840)).toHaveAccessibleName(/Blocked, Painting$/);
    await expect(place('van', 840)).not.toHaveAttribute('data-blocked', '');
    await expect(place('van', 720)).toHaveAttribute('data-blocked', '');
    await expect(page.locator('.ns-track > .ns-block', { hasText: 'Painting' })).toHaveCount(3);
  },
  'openings: say how many places are left, and people press them': async (open) => {
    const page = await open({ openings: '', view: 'week' });
    const visit = page.getByRole('button', { name: /^Visit, Jan 5/ });
    await expect(visit).toContainText('2 left');
    await expect(visit).toHaveAccessibleName(/2 left$/);
    await visit.click();
    const [booked] = await demo(page, 'booked');
    assert.deepEqual([booked.id, booked.occurrenceOf], ['visit@2027-01-05', { id: 'visit', date: '2027-01-05' }]);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const full = page.getByRole('button', { name: /^Visit, Jan 6/ });
    await expect(full).toHaveAttribute('aria-disabled', 'true');
    await expect(full).toContainText('Full');
    await full.click({ force: true });
    await page.getByRole('button', { name: /^Available, Jan 5/ }).press('Enter');
    assert.deepEqual((await demo(page, 'booked')).map(({ id }) => id), ['visit@2027-01-05', 'free']);
    assert.equal(await page.evaluate(() => window.demo.activated.length), 0);
    await button(page, 'Agenda').click();
    await expect(page.getByRole('button', { name: /^Visit/ })).toHaveCount(3);
  },
  'conflicts: marks the events at the same time': async (open) => {
    const page = await open({ conflicts: '', view: 'week' });
    await expect(page.locator('.ns-event[data-conflict]')).toHaveCount(2);
    await expect(event(page, 'design')).toHaveAccessibleName(/At the same time as Standup$/);
    await event(page, 'design').click();
    await expect(page.getByRole('dialog')).toContainText('At the same time as Standup');
    await page.keyboard.press('Escape');
    await set(page, 'conflicts', false);
    await expect(page.locator('.ns-event[data-conflict]')).toHaveCount(0);
  },
  'keyboard: selects a range and clears it': async (open) => {
    const page = await open();
    await cell(page, '2027-01-12').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await expect(page.getByRole('status')).toHaveText(/Jan 12 – 14, 2027/);
    assert.deepEqual(await demo(page, 'selection'), []);
    await page.keyboard.press('Enter');
    const range = { allDay: true, start: '2027-01-12', end: '2027-01-15' };
    assert.deepEqual(await demo(page, 'selection'), [range]);
    assert.deepEqual(await demo(page, 'selected'), [range]);
    await expect(page.getByRole('gridcell', { selected: true })).toHaveCount(3);
    await page.keyboard.press('Escape');
    assert.deepEqual(await demo(page, 'selection'), []);
  },
  'keyboard: moves in the hours and into the all-day row': async (open) => {
    const page = await open({ view: 'week' });
    await cell(page, '2027-01-04', 30).focus();
    await page.keyboard.press('ArrowUp');
    await expect(cell(page, '2027-01-04', 0)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(cell(page, '2027-01-04')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(cell(page, '2027-01-04')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(cell(page, '2027-01-04', 0)).toBeFocused();
    // The focus is never under the header.
    const box = await cell(page, '2027-01-04', 0).boundingBox();
    const head = await page.locator('.ns-time__head').boundingBox();
    assert.ok(box.y >= head.y + head.height - 1);
  },
  'keyboard: right to left': async (open) => {
    const page = await open();
    await page.evaluate(() => (document.documentElement.dir = 'rtl'));
    await cell(page, '2027-01-12').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, '2027-01-13')).toBeFocused();
    const [first, last] = await Promise.all([cell(page, '2027-01-10').boundingBox(), cell(page, '2027-01-16').boundingBox()]);
    assert.ok(first.x > last.x);
    const bar = await event(page, 'trip').last().boundingBox();
    assert.ok(Math.abs(bar.x + bar.width - (first.x + first.width)) < 5);
  },
  'mouse: drags over days, hours and events': async (open) => {
    const page = await open();
    await drag(page, cell(page, '2027-01-14'), cell(page, '2027-01-12'), { x: 8, y: 50 });
    assert.deepEqual(await demo(page, 'selected'), [{ allDay: true, start: '2027-01-12', end: '2027-01-15' }]);
    await set(page, 'view', 'week');
    await drag(page, cell(page, '2027-01-04', 540), cell(page, '2027-01-04', 630));
    const [, range] = await page.evaluate(() => JSON.parse(JSON.stringify(window.demo.selected)));
    assert.deepEqual(range, { allDay: false, start: '2027-01-04T14:00:00.000Z', end: '2027-01-04T16:00:00.000Z' });
    // An event does not start or finish a selection by itself.
    await event(page, 'lunch').click();
    assert.equal((await demo(page, 'selected')).length, 2);
  },
  'mouse: letting go out of the calendar keeps what was chosen': async (open) => {
    const page = await open();
    await cell(page, '2027-01-12').hover();
    await page.mouse.down();
    await cell(page, '2027-01-13').hover();
    await page.mouse.move(5, 895);
    await page.mouse.up();
    assert.deepEqual(await demo(page, 'selection'), [{ allDay: true, start: '2027-01-12', end: '2027-01-14' }]);
    await cell(page, '2027-01-20').click();
    assert.equal((await demo(page, 'selected')).length, 2);
  },
  'selection: one, several and none': async (open) => {
    let page = await open({ mode: 'single' });
    await drag(page, cell(page, '2027-01-12'), cell(page, '2027-01-14'), { x: 8, y: 50 });
    assert.deepEqual(await demo(page, 'selection'), [{ allDay: true, start: '2027-01-14', end: '2027-01-15' }]);
    page = await open({ mode: 'multiple' });
    for (const day of ['12', '14', '20', '14']) await cell(page, `2027-01-${day}`).click();
    assert.deepEqual((await demo(page, 'selection')).map(({ start }) => start), ['2027-01-12', '2027-01-20']);
    page = await open({ mode: 'none' });
    await cell(page, '2027-01-12').click();
    assert.deepEqual(await demo(page, 'selection'), []);
    await expect(cell(page, '2027-01-12')).not.toHaveAttribute('aria-selected');
  },
  'move: the mouse takes an event to another day of the month': async (open) => {
    const page = await open({ edit: '' });
    const day = await center(cell(page, '2027-01-12'));
    await pull(page, await center(event(page, 'design')), { x: day.width, y: day.height }, { release: false });
    await expect(page.locator('[data-preview]')).toHaveCount(1);
    await expect(event(page, 'design')).toHaveAttribute('data-dragging', '');
    await page.mouse.up();
    assert.deepEqual(await lastChange(page), ['design', 'move', '01-13T14:00', '01-13T16:00']);
    await expect(cell(page, '2027-01-13').locator('.ns-event')).toHaveCount(1);
    await expect(page.locator('[data-preview]')).toHaveCount(0);
    // The drag does not open the details or select days.
    await expect(page.getByRole('dialog')).toHaveCount(0);
    assert.deepEqual(await demo(page, 'selected'), []);
    await event(page, 'design').click();
    await expect(page.getByRole('dialog', { name: 'Design review' })).toBeVisible();
  },
  'move: a bar goes with the day under the mouse, and resizes by its sides': async (open) => {
    const page = await open({ edit: '' });
    const day = await center(cell(page, '2027-01-12'));
    // The second part of the trip: from Sunday 10 to Monday 11.
    const bar = await event(page, 'trip').last().boundingBox();
    const y = bar.y + bar.height / 2;
    await pull(page, { x: bar.x + bar.width - 30, y }, { x: day.width, y: 0 });
    assert.deepEqual(await lastChange(page), ['trip', 'move', '2027-01-09', '2027-01-13']);
    const moved = await event(page, 'trip').last().boundingBox();
    await pull(page, { x: moved.x + moved.width - 3, y }, { x: 2 * day.width, y: 0 });
    assert.deepEqual(await lastChange(page), ['trip', 'resize', '2027-01-09', '2027-01-15']);
  },
  'move: hours, steps and the all-day row': async (open) => {
    const page = await open({ view: 'week', edit: '', snap: 15 });
    const slot = await center(cell(page, '2027-01-05', 540));
    await pull(page, await center(event(page, 'lunch')), { x: slot.width, y: slot.height * 1.5 });
    assert.deepEqual(await lastChange(page), ['lunch', 'move', '01-06T17:45', '01-06T18:45']);
    const call = await center(event(page, 'call'));
    await pull(page, { x: call.x, y: call.y + call.height / 2 - 3 }, { x: 0, y: slot.height });
    assert.deepEqual(await lastChange(page), ['call', 'resize', '01-05T20:00', '01-05T21:30']);
    const design = await center(event(page, 'design'));
    await pull(page, { x: design.x, y: design.y - design.height / 2 + 3 }, { x: 0, y: slot.height / 2 });
    assert.deepEqual(await lastChange(page), ['design', 'resize', '01-05T14:15', '01-05T16:00']);
    // To the all-day row, and back to the hours.
    const from = await center(event(page, 'standup'));
    const row = await center(cell(page, '2027-01-04'));
    await pull(page, from, { x: row.x - from.x, y: row.y - from.y });
    assert.deepEqual(await lastChange(page), ['standup', 'move', '2027-01-04', '2027-01-05']);
    const bar = await center(event(page, 'standup'));
    const ten = await center(cell(page, '2027-01-04', 600));
    await pull(page, bar, { x: ten.x - bar.x, y: ten.y - bar.y - 5 });
    assert.deepEqual(await lastChange(page), ['standup', 'move', '01-04T15:00', '01-04T16:00']);
  },
  'move: the calendar scrolls near its border': async (open) => {
    const page = await open({ view: 'week', edit: '' });
    const grid = page.locator('.ns-time');
    const before = await grid.evaluate((element) => element.scrollTop);
    const box = await grid.boundingBox();
    const from = await center(event(page, 'design'));
    await pull(page, from, { x: 0, y: box.y + box.height - 6 - from.y }, { release: false });
    await expect.poll(() => grid.evaluate((element) => element.scrollTop)).toBeGreaterThan(before + 60);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(page.locator('[data-preview]')).toHaveCount(0);
    assert.equal(await lastChange(page), null);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  },
  'move: rules, limits and overlaps': async (open) => {
    let page = await open({ view: 'week', edit: '', rule: '' });
    let slot = await center(cell(page, '2027-01-05', 540));
    await pull(page, await center(event(page, 'lunch')), { x: 0, y: slot.height }, { release: false });
    await expect(page.locator('[data-preview][data-not-allowed]')).toHaveCount(1);
    await page.mouse.up();
    assert.equal(await lastChange(page), null);
    page = await open({ view: 'week', edit: '', nooverlap: '' });
    await pull(page, await center(event(page, 'lunch')), { x: 0, y: -3 * slot.height });
    assert.equal(await lastChange(page), null);
    await pull(page, await center(event(page, 'lunch')), { x: 0, y: -2 * slot.height });
    assert.deepEqual(await lastChange(page), ['lunch', 'move', '01-05T16:00', '01-05T17:00']);
    page = await open({ edit: '', min: '2027-01-05', max: '2027-01-12' });
    const day = await center(cell(page, '2027-01-12'));
    await pull(page, await center(event(page, 'design')), { x: -day.width, y: 0 });
    assert.equal(await lastChange(page), null);
    await cell(page, '2027-01-13').click({ force: true });
    assert.deepEqual(await demo(page, 'selection'), []);
    await expect(cell(page, '2027-01-13')).toHaveAttribute('aria-disabled', 'true');
  },
  'move: only what is editable': async (open) => {
    let page = await open();
    const day = await center(cell(page, '2027-01-12'));
    await pull(page, await center(event(page, 'design')), { x: day.width, y: 0 });
    await event(page, 'design').focus();
    await page.keyboard.press('m');
    assert.equal(await page.locator('[data-preview]').count(), 0);
    assert.equal(await lastChange(page), null);
    page = await open({ edit: 'move' });
    await expect(event(page, 'trip').first()).toHaveAttribute('aria-keyshortcuts', 'M');
    await expect(page.locator('.ns-event__edge')).toHaveCount(0);
    await page.evaluate(() => window.demo.events.update((all) => all.map((item) => (item.id === 'trip' ? { ...item, editable: false } : item))));
    await expect(event(page, 'trip').first()).not.toHaveAttribute('data-editable');
  },
  'move: without saving, the event goes back': async (open) => {
    const page = await open({ edit: '', save: 'never' });
    await event(page, 'design').focus();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['design', 'move', '01-06T14:00', '01-06T16:00']);
    await expect(cell(page, '2027-01-05').locator('[data-event-id="design"]')).toBeFocused();
  },
  'keyboard: moves an event to another month and keeps the focus': async (open) => {
    for (const save of ['now', 'later']) {
      const page = await open({ edit: '', save });
      await expect(page.locator('.ns-month')).toHaveAttribute('aria-description', /press M to move/);
      await event(page, 'design').focus();
      await page.keyboard.press('m');
      await expect(page.getByRole('status')).toHaveText(/^Moving Design review/);
      for (let step = 0; step < 5; step += 1) await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('heading', { level: 2 })).toHaveText('February 2027');
      await expect(page.getByRole('status')).toHaveText(/Feb 9, 2027/);
      await page.keyboard.press('ArrowLeft');
      await expect(page.locator('[data-preview]')).toBeFocused();
      await page.keyboard.press('Enter');
      assert.deepEqual(await lastChange(page), ['design', 'move', '02-08T14:00', '02-08T16:00']);
      await expect(cell(page, '2027-02-08').locator('[data-event-id="design"]')).toBeVisible();
      if (save === 'now') await expect(event(page, 'design')).toBeFocused();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
  },
  'keyboard: hours, the all-day row and the duration': async (open) => {
    const page = await open({ view: 'week', edit: '' });
    await event(page, 'lunch').focus();
    await page.keyboard.press('r');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['lunch', 'resize', '01-05T17:30', '01-05T18:30']);
    await expect(event(page, 'lunch')).toHaveAccessibleName(/12:30 – 1:30/);
    await expect(event(page, 'lunch')).toBeFocused();
    await page.keyboard.press('m');
    for (let step = 0; step < 26; step += 1) await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['lunch', 'move', '2027-01-05', '2027-01-06']);
    await expect(event(page, 'lunch')).toHaveAttribute('data-variant', 'bar');
    await expect(event(page, 'lunch')).toBeFocused();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['lunch', 'move', '01-06T13:00', '01-06T14:00']);
    await expect(event(page, 'lunch')).toBeFocused();
  },
  'keyboard: cancels, and explains what cannot be': async (open) => {
    const page = await open({ edit: '', min: '2027-01-05' });
    await event(page, 'design').focus();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('status')).toHaveText(/Jan 4.*cannot be there/);
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-preview]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('status')).toHaveText('The event did not change');
    await expect(event(page, 'design')).toBeFocused();
    for (let step = 0; step < 2; step += 1) await page.keyboard.press('m');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-preview]')).toHaveCount(0);
    await expect(event(page, 'design')).toBeFocused();
    await page.keyboard.press('m');
    await page.getByRole('heading', { level: 2 }).click();
    await expect(page.locator('[data-preview]')).toHaveCount(0);
    assert.equal(await lastChange(page), null);
  },
  'the app changes the event while a person moves it': async (open) => {
    const page = await open({ edit: '' });
    const patch = (extra) => page.evaluate((changes) => window.demo.events.update((all) => all.map((item) => (item.id === 'trip' ? { ...item, ...changes } : item))), extra);
    await event(page, 'trip').first().focus();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowRight');
    await patch({ title: 'Team week' });
    await expect(event(page, 'trip').first()).toContainText('Team week');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => window.demo.changes[0].event.title), 'Team week');
    await expect(event(page, 'trip').first()).toBeFocused();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowRight');
    await patch({ start: '2027-01-20', end: '2027-01-21' });
    await expect(event(page, 'trip')).toHaveCount(1);
    await expect(page.locator('[data-preview]')).toHaveCount(0);
    await expect(event(page, 'trip')).toBeFocused();
    assert.equal((await demo(page, 'changes')).length, 1);
  },
  'right to left: the keyboard and the sides follow the page': async (open) => {
    const page = await open({ edit: '' });
    await page.evaluate(() => (document.documentElement.dir = 'rtl'));
    const day = await center(cell(page, '2027-01-12'));
    const bar = await event(page, 'trip').last().boundingBox();
    await pull(page, { x: bar.x + 3, y: bar.y + bar.height / 2 }, { x: -day.width, y: 0 });
    assert.deepEqual(await lastChange(page), ['trip', 'resize', '2027-01-08', '2027-01-13']);
    await event(page, 'holiday').focus();
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.deepEqual(await lastChange(page), ['holiday', 'move', '2026-12-31', '2027-01-01']);
  },
  'touch: a long press moves, and a swipe scrolls': async (_open, { browser, openIn }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    try {
      const page = await openIn(context)({ view: 'day', edit: '' });
      const client = await context.newCDPSession(page);
      const touch = (type, x, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      const grid = page.locator('.ns-time');
      const top = () => grid.evaluate((element) => element.scrollTop);
      const from = await center(event(page, 'design'));
      const slot = await center(cell(page, '2027-01-05', 540));
      const before = await top();
      await touch('touchStart', from.x, from.y);
      await page.waitForTimeout(550);
      await expect(page.locator('[data-preview]')).toHaveCount(1);
      for (let step = 1; step <= 4; step += 1) await touch('touchMove', from.x, from.y + (slot.height * step) / 2);
      await touch('touchEnd');
      assert.deepEqual(await lastChange(page), ['design', 'move', '01-05T15:00', '01-05T17:00']);
      assert.equal(await top(), before, 'The calendar does not scroll while the event moves.');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      const again = await center(event(page, 'design'));
      await touch('touchStart', again.x, again.y);
      for (let step = 1; step <= 6; step += 1) await touch('touchMove', again.x, again.y - step * 25);
      await touch('touchEnd');
      await expect.poll(top).toBeGreaterThan(before + 50);
      assert.equal((await demo(page, 'changes')).length, 1);
    } finally {
      await context.close();
    }
  },
  'parts: only their views, their own buttons and templates per view': async (open) => {
    const page = await open({ app: 'parts' });
    await expect(page.locator('.ns-views button')).toHaveText(['Month', 'Week']);
    await expect(button(page, 'New event')).toBeVisible();
    await expect(page.locator('.shared').first()).toHaveText('Holiday!');
    await button(page, 'Week').click();
    await expect(page.locator('.shared')).toHaveCount(0);
    await expect(event(page, 'lunch').locator('.week-only')).toHaveText('Lunch?');
    await expect(event(page, 'lunch')).toHaveAccessibleName(/^Lunch, /);
  },
  'the visible range says what to load': async (open) => {
    const page = await open();
    const read = () => page.evaluate(() => JSON.parse(JSON.stringify(window.demo.ranges.at(-1))));
    let range = await read();
    assert.deepEqual([range.view, range.from, range.to], ['month', '2026-12-27T05:00:00.000Z', '2027-02-07T05:00:00.000Z']);
    await button(page, 'Day').click();
    await expect.poll(async () => (await read()).view).toBe('day');
    range = await read();
    assert.deepEqual([range.start, range.end], ['2027-01-05', '2027-01-06']);
  },
  'phone: the month fits, and touch selects with a tap': async (open) => {
    const page = await open();
    await page.setViewportSize({ width: 375, height: 800 });
    const overflow = await page.locator('.ns-month').evaluate((grid) => grid.scrollWidth - grid.clientWidth);
    assert.ok(overflow <= 0, `The month is ${overflow}px too wide.`);
    await expect(page.locator('.ns-views')).toBeHidden();
    await choose(page, 'View', 'Week');
    assert.equal(await demo(page, 'view'), 'week');
    // It opens on its day, not on the first one.
    await expect(cell(page, '2027-01-05', 540)).toBeInViewport();
    await cell(page, '2027-01-05', 690).dispatchEvent('pointerdown', { pointerType: 'touch', button: 0 });
    assert.equal(await page.locator('[data-selecting]').count(), 0, 'Touch has to scroll.');
    await cell(page, '2027-01-05', 690).dispatchEvent('click');
    assert.equal((await demo(page, 'selected')).length, 1);
  },
  'toolbar: the menu of views starts in the current one, and its button closes it': async (open) => {
    const page = await open();
    await page.setViewportSize({ width: 600, height: 800 });
    const trigger = button(page, 'View: Month');
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('menuitemradio', { name: 'Month', exact: true })).toBeFocused();
    await expect(page.getByRole('menuitemradio', { checked: true })).toHaveText('Month');
    await trigger.click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.press('Enter');
    await expect(page.getByRole('menuitemradio', { name: 'Month', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect.poll(() => demo(page, 'view')).toBe('week');
  },
  'phone: the buttons of the app fit in the toolbar': async (open) => {
    const page = await open({ app: 'parts' });
    await page.getByRole('button', { name: 'New event' }).evaluate((element) => (element.textContent = 'Create a new event in this calendar'));
    await page.setViewportSize({ width: 375, height: 800 });
    const box = await page.getByRole('button', { name: /^View: / }).boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 375, `It ends at ${box.x + box.width}px.`);
  },
  'height: fixed, or as tall as the content': async (open) => {
    const page = await open({ view: 'week' });
    assert.equal((await page.locator('.ns-scheduler').boundingBox()).height, 640);
    await set(page, 'height', 'auto');
    const { overflow, height } = await page.locator('.ns-time').evaluate((grid) => ({
      overflow: grid.scrollHeight - grid.clientHeight,
      height: grid.clientHeight,
    }));
    assert.ok(overflow <= 0 && height > 1100, `${overflow} ${height}`);
  },
  'spanish messages': async (open) => {
    const page = await open({ es: '' });
    await expect(button(page, 'Semana')).toBeVisible();
    await expect(button(page, 'Mes siguiente')).toBeVisible();
  },
  'forced colors keep the events and the selection visible': async (open) => {
    const page = await open();
    await page.emulateMedia({ forcedColors: 'active' });
    await cell(page, '2027-01-12').click();
    await expect(cell(page, '2027-01-12')).toHaveAttribute('data-selected', '');
    const outline = await cell(page, '2027-01-12').evaluate((element) => getComputedStyle(element).outlineStyle);
    assert.equal(outline, 'solid');
    const week = await open({ view: 'week' });
    await week.emulateMedia({ forcedColors: 'active' });
    const border = await event(week, 'call').evaluate((element) => [getComputedStyle(element).borderTopWidth, getComputedStyle(element).borderTopStyle]);
    assert.deepEqual(border, ['1px', 'solid'], 'The events have no color, so they need a border.');
  },
  'themes: the text has enough contrast': async (open) => {
    const page = await open();
    // The colors change at once, not little by little.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const theme of ['dark', 'light']) {
      await page.evaluate((name) => (document.documentElement.dataset.nTheme = name), theme);
      const ratios = await page.evaluate(() => {
        const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const light = (css, under) => {
          context.fillStyle = under ?? '#000';
          context.fillRect(0, 0, 1, 1);
          context.fillStyle = css;
          context.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((channel) => {
            const part = channel / 255;
            return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
        };
        return [...document.querySelectorAll('.ns-event[data-variant="bar"]')].flatMap((bar) => {
          const back = getComputedStyle(bar).backgroundColor;
          return [...bar.querySelectorAll('span')].map((text) => {
            const [a, b] = [light(getComputedStyle(text).color, back), light(back)];
            return Math.max(a, b) / Math.min(a, b);
          });
        });
      });
      assert.ok(ratios.length > 0 && Math.min(...ratios) >= 4.5, `${theme}: ${ratios.map((ratio) => ratio.toFixed(1))}`);
    }
  },
};

export async function runSchedulerBrowserTests({ browser, script, hydration, css, only = '' }) {
  const engine = browser.browserType().name();
  const open = (context) => async (query = {}) => {
    context.errors ??= [];
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => context.errors.push(error.message));
    await page.route('http://scheduler.test/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><style>${css}</style><test-app></test-app></html>`,
      }),
    );
    await page.goto(`http://scheduler.test/?${new URLSearchParams(query)}`);
    await page.addScriptTag({ content: script });
    await page.locator('.ns-scheduler').waitFor();
    return page;
  };

  const pending = Object.entries(TESTS).filter(
    ([name]) => name.includes(only) && (engine === 'chromium' || !ONLY_CHROMIUM.test(name)),
  );
  const failures = [];
  const total = pending.length;
  const worker = async () => {
    for (let next = pending.shift(); next; next = pending.shift()) {
      const [name, test] = next;
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      context.errors = [];
      try {
        await test(open(context), { browser, hydration, openIn: open });
        assert.deepEqual(context.errors, [], 'The page had errors.');
        console.log(`✓ ${name}`);
      } catch (error) {
        failures.push(name);
        console.error(`✗ ${name}\n${error.stack}`);
      }
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, worker));
  if (failures.length > 0) throw new Error(`${failures.length} of ${total} scheduler tests failed.`);
  console.log(`${total} scheduler browser tests passed in ${engine}.`);
}
