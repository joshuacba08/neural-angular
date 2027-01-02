# @neuralangular/angular-scheduler

Calendar of events for Angular, with month, week, day, agenda, year and
timeline views, and with rooms, people or machines as resources. People can
create, move, resize, find and undo with the mouse, touch or the keyboard. It is
built with Signals, works with screen readers, and renders on the server.

## Install

```sh
npm install @neuralangular/angular-scheduler @angular/cdk
```

Import the styles once, in the global stylesheet. If the app uses
`@neuralangular/angular-ui`, import its styles first and the scheduler takes its
theme. It also works without it.

```css
@import '@neuralangular/angular-scheduler/styles';
```

It is dark by default. For the light theme, put `data-n-theme="light"` in the
page or in any element around the scheduler.

## First calendar

```ts
import { Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';

@Component({
  selector: 'app-calendar',
  imports: [NScheduler],
  template: `
    <n-scheduler
      ariaLabel="Team calendar"
      [events]="events()"
      sidebar
      quickCreate
      (eventCreate)="add($event)"
    />
  `,
})
export class Calendar {
  readonly events = signal<readonly NSchedulerEvent[]>([
    {
      id: 'review',
      title: 'Design review',
      start: new Date('2027-01-13T09:30:00Z'),
      end: new Date('2027-01-13T11:00:00Z'),
      color: 'secondary',
    },
    {
      id: 'conference',
      title: 'Conference',
      allDay: true,
      start: '2027-01-15',
      end: '2027-01-18',
    },
  ]);

  add(event: NSchedulerEvent): void {
    this.events.update((events) => [...events, event]);
  }
}
```

A click on a day or an hour opens a small panel to write the title. The event
lasts one hour, or the minutes in `createDuration`, and people drag over the
hours to choose others. To open your own form, use `(rangeSelect)` instead of `quickCreate`, or add a `rangeActions`
item, which is also in the panel. `sidebar` shows a small month, the categories
and the resources.

## Look

| Input | What it does |
| --- | --- |
| `eventStyle` | `solid` (default), `soft`, `outline`, or `none` when a template draws the whole event |
| `dimPast` | Gives less color to the events that already ended |
| `secondTimeZone` | Adds the hours of another place in the week and day views |
| `density` | `comfortable` or `compact` |
| `sidebar` | Shows the panel at the side. People can hide it |

## Dates

- An event with time uses `Date`, which is a moment. The scheduler shows it in
  `timeZone`, or in the time zone of the browser.
- An all-day event uses `YYYY-MM-DD`, without a time zone. January 15 is
  January 15 everywhere.
- `end` is never included. The conference above is on the 15, 16 and 17.

When a clock changes for daylight saving time, each event stays at the time that
people see on their clocks. The hours that do not exist move forward.

## Load only what is on screen

`visibleRangeChange` emits at the start and when the view shows other days:

```html
<n-scheduler
  [events]="events()"
  (visibleRangeChange)="load($event.from, $event.to)"
/>
```

## Move and resize

Set `editable`, and apply the `updates` that `eventChange` gives you. The
scheduler never changes your events. If you do not save the change, the event goes back.

```html
<n-scheduler
  editable
  [snapDuration]="15"
  [events]="events()"
  (eventChange)="save($event.updates)"
/>
```

```ts
save(updates: NSchedulerUpdates): void {
  this.events.update((events) => applyUpdates(events, updates));
}
```

| Input | What it does |
| --- | --- |
| `editable` | `true`, `move` or `resize`. An event can have its own `editable` |
| `snapDuration` | Minutes between the times that an event can take |
| `min`, `max` | First and last day for events and selections |
| `allowOverlap` | With `false`, two events cannot be at the same time |
| `canChange` | A function with your own rules |
| `recurrenceScope` | Which events change when one repeats: `ask`, `one`, `following` or `all` |

On a touch screen, people hold an event for a moment and then move it. For
people who cannot drag, also add an action that opens a form.

With `eventSelection`, to drag one of the selected events moves all of them. It
is one `eventChange`, with all the `updates` and each one of the `changes`.

## Find and undo

```html
<n-scheduler
  #calendar
  editable
  searchable
  undoable
  [events]="events()"
  (eventChange)="save($event.updates)"
  (undo)="save($event)"
/>
```

| Input | What it does |
| --- | --- |
| `searchable` | Adds a button to find events by their title, category or resource. It only looks in the `events` that you gave it |
| `undoable` | After people move, resize, rename or create an event, a message has an Undo button for 10 seconds |

For what your app does, such as to delete an event, offer it yourself:

```ts
const before = this.events();
const updates = removeEvent(before, { event, scope: 'one' }, timeZone);
this.save(updates);
calendar.offerUndo('Event deleted', revertUpdates(before, updates));
```

`calendar.showEvent(event)` goes to an event, for a search of your own.

## Resources and timelines

A resource is what an event uses, such as a room or a person. An event can use
several.

```html
<n-scheduler
  view="timeline-day"
  [views]="['day', 'timeline-day', 'timeline-week', 'timeline-year']"
  [resources]="[
    { id: 'north', title: 'North building' },
    { id: 'atlas', title: 'Atlas room', parentId: 'north' },
  ]"
  [events]="[{ id: '1', title: 'Review', start, end, resourceIds: ['atlas'] }]"
/>
```

| Input | What it does |
| --- | --- |
| `groupBy` | `resource` or `date`. Columns of resources in the month, week and day views |
| `visibleResources` | The ids that people see, or `null` for all. It has two-way binding |
| `collapsedResources` | The ids of the groups that are closed. It has two-way binding |
| `timeline` | `days` of the day timeline, and `slotDuration` in minutes. With 1440, a column is a day |

A resource with others inside is a group, and it only takes events with
`assignable: true`. Each resource can have its `color` and its `businessHours`.
The timelines only render the rows and columns in sight, so give them a
`height`.

## Events that repeat

Give an event its `recurrence`. Its `start` and `end` are the ones of the first
time. The scheduler makes one event for each time on screen.

```ts
const events: NSchedulerEvent[] = [
  {
    id: 'standup',
    title: 'Standup',
    start: new Date('2027-01-04T09:00:00Z'),
    end: new Date('2027-01-04T09:15:00Z'),
    recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5] },
  },
];
```

To use the rules of iCalendar, call `parseRecurrence('FREQ=MONTHLY;BYDAY=-1FR')`
and `formatRecurrence(rule)`. A rule that the scheduler cannot repeat, such as
one by hour, throws an error that says why.

`except` has the days on which it does not happen, and `include` more days out of
the rule. For an event on some days without a rule, use
`{ frequency: 'daily', count: 1, include: ['2027-02-03', '2027-02-20'] }`.

When a person moves one of them, the scheduler asks which ones change: only that
one, that one and the following ones, or all of them. `updates` has what to save
and what to delete, so `applyUpdates()` is enough. With your own form, use
`changeEvent()` and `removeEvent()`.

## Blocked time, time to book and conflicts

| Input | What it does |
| --- | --- |
| `blocks` | Time in which there cannot be events, such as lunch breaks and holidays. It can repeat, and be for some resources |
| `openings` | Time that people can book, with its `capacity` and how many `booked` it. `(openingActivate)` says which one a person pressed |
| `showConflicts` | Marks the events at the same time in the same resource |

`splitOpenings()` divides some hours into visits of the same length. Your app
saves who booked, and your server has to check the places again.

## Categories

```html
<n-scheduler
  [categories]="[{ id: 'clients', title: 'Clients', color: 'success' }]"
  [(visibleCategories)]="visible"
  [events]="[{ id: '1', title: 'Demo', start, end, categoryIds: ['clients'] }]"
/>
```

A category gives its color to its events, and the legend hides them or shows
them.

## Actions and several events

```html
<n-scheduler
  renamable
  hoverDetails
  eventSelection
  [(selectedEvents)]="selected"
  [events]="events()"
  [eventActions]="[
    { id: 'delete', title: 'Delete', shortcut: 'Delete', danger: true },
  ]"
  (eventAction)="run($event.action, $event.events)"
/>
```

| Input | What it does |
| --- | --- |
| `eventActions` | What people can do with one event or several. It is in the menu of the right button, in the details and next to the selected events |
| `rangeActions` | The menu of a day or an hour. `(rangeAction)` has the range |
| `eventSelection` | People select events with `Ctrl` or `Shift` and a click, with `X`, or from the menu |
| `renamable` | `F2` or the menu changes the title over the event. It comes in `(eventChange)` |
| `hoverDetails` | Shows the details when the mouse waits on an event |

## Import, export and print

```ts
const text = eventsToICalendar(events, { timeZone: 'Europe/Madrid' });
const { events, problems } = eventsFromICalendar(await file.text(), {
  timeZone: 'Europe/Madrid',
});
```

There are the same functions for CSV (`eventsToCsv`, `eventsFromCsv`) and JSON
(`eventsToJson`, `eventsFromJson`). Reading never throws: `problems` says what is
not right in each event.

`scheduler.print()` prints only the calendar, in light colors and with
everything that its view has. It takes the `size` of the paper, its
`orientation`, its `margin` and a `title`:

```ts
scheduler.print({ size: 'a4', orientation: 'landscape', title: 'January' });
```

## Choose the parts

With `<n-scheduler-root>`, the app only downloads the views that it uses. What
you put inside the toolbar goes next to the views, and what you put inside the
side panel goes first. Without a side panel, `<n-scheduler-legend>` shows the
categories and `<n-scheduler-navigator>` is the small month.

```html
<n-scheduler-root [(view)]="view" [events]="events()">
  <n-scheduler-toolbar viewSelector="menu" />
  <n-scheduler-sidebar>
    <button type="button" (click)="create()">New event</button>
  </n-scheduler-sidebar>
  <n-scheduler-week />
  <n-scheduler-agenda />
  <n-scheduler-selection />
</n-scheduler-root>
```

For your own toolbar, call `injectNScheduler()` in a component inside the root.
It has the state (`title`, `view`, `range`…) and the methods (`next`,
`goToToday`, `setView`…).

## Templates

| Template | What it draws |
| --- | --- |
| `nSchedulerEvent` | The content of each event |
| `nSchedulerCell` | Something in each day and hour, behind the events |
| `nSchedulerDayNumber` | The number of each day of the month and the year |
| `nSchedulerDayHeader` | The header of each day, except in the month and the year |
| `nSchedulerWeekday` | The days of the week over the month and the year |
| `nSchedulerHour` | The hours of the week, the day and the timelines |
| `nSchedulerCorner` | The corner over the hours or the resources |
| `nSchedulerMore` | The text of the button of the hidden events |
| `nSchedulerResource` | The name of each resource |
| `nSchedulerSummary` | The events of a closed group in a timeline |
| `nSchedulerEmpty` | The agenda, or one of its days, without events |
| `nSchedulerDetails` | The body of the details of an event |
| `nSchedulerCreate` | Your form in the panel of `quickCreate` |

A template in the scheduler is for every view. Inside a view, such as
`<n-scheduler-week>`, it is only for that view.

```html
<n-scheduler [events]="events()">
  <ng-template nSchedulerDetails let-event let-close="close">
    <p>{{ event.data.room }}</p>
    <button type="button" (click)="close()">Done</button>
  </ng-template>
</n-scheduler>
```

To open your own panel, use `[details]="false"` and `(eventActivate)`.

## Keyboard

| Key | Action |
| --- | --- |
| Arrow keys | Move to another day, slot or resource |
| `Home`, `End` | First and last day of the week |
| `Page Up`, `Page Down` | Previous and next month, week or day |
| `Shift` and arrow keys | Extend the selection |
| `Enter`, `Space` | Select |
| `D`, `W`, `M`, `Y`, `A` | Day, week, month, year or agenda. Again, the timeline of the same days |
| `J` or `N`, `K` or `P` | Next and previous days |
| `T` | Go to today |
| `C` | New event in the day or hour with the focus, with `quickCreate` |
| `/` | Search, with `searchable` |
| `Ctrl` + `Z` | Undo the last change while its message is there, with `undoable` |
| `Tab` | Go to the events of the day |
| `M` on an event | Move it with the arrow keys. `Enter` saves and `Escape` cancels |
| `M`, and then up or down in a timeline | Move the event to another resource |
| `R` on an event | Change its end with the arrow keys, or its start with `Shift` and the arrow keys |
| `F2` on an event | Change its title, with `renamable` |
| `X` on an event, `Ctrl` + `A` | Select it, or all the ones of the view, with `eventSelection` |
| `Shift` + `F10` | Open the menu of an event, a day or an hour |
| `Escape` | Go back to the day, close the details or clear the selection |

The number of a day opens that day, and a swipe goes to the next or the previous
days.

## Languages

`locale` decides how dates look. The texts are in English. For Spanish:

```ts
import {
  N_SCHEDULER_MESSAGES_ES,
  provideNSchedulerMessages,
} from '@neuralangular/angular-scheduler';

export const appConfig: ApplicationConfig = {
  providers: [provideNSchedulerMessages(N_SCHEDULER_MESSAGES_ES)],
};
```

`calendar` writes the dates in another calendar, such as `persian`, `japanese` or
`indian`, and `numberingSystem` changes the digits. Each page is still a
Gregorian month.

## Server rendering

The server does not know the time zone of the visitor. Without `timeZone`, it
renders in UTC, and the browser changes to its time zone after hydration. Set
`timeZone` if you know it and the page does not change.

## Without Angular

`@neuralangular/angular-scheduler/core` has the dates, the time zones and the
layout as functions, for a server or a test.
