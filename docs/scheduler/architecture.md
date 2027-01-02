# Neural Scheduler: architecture

`packages/scheduler` is `@neuralangular/angular-scheduler`. It does not depend on
Angular UI or on any date library. It uses `@angular/cdk` for its panels.

## Layers

| Layer | Where | What it does |
| --- | --- | --- |
| Core | `core/` | Dates, time zones, visible days, layout, resources, moving and resizing, recurrence, availability, texts of the dates, and files. Functions without Angular or DOM, also published as `/core`. |
| Store | `src/store/` | State of one scheduler. The root provides it, so each scheduler has its own. |
| Root | `scheduler-base.directive.ts` | Inputs, models and outputs that `<n-scheduler>` and `<n-scheduler-root>` share. It connects them to the store. |
| Views | `src/components/` | Month, week, day, agenda, year and timelines. Week and day share `ns-time-grid`, and the timelines share `ns-timeline-grid`. The month and the all-day row share `nsDayRow`. |
| Grid | `src/directives/grid.directive.ts` | Keyboard, mouse and touch of every view except the agenda. |
| Editing | `src/directives/editing.directive.ts` | Moves and resizes events. The grid includes it as a host directive. |
| Panel | `panel.component.ts` | Details of an event, hidden events of a day, which events of a series change, the new event of `quickCreate`, search, undo, menus, the field of the title, the details over the mouse, and the live region. |

The store only writes the models of the root: `view`, `date`, `selection`,
`visibleResources`, `collapsedResources`, `visibleCategories` and
`selectedEvents`. It never changes the events. Everything else is `computed`.

## Dates

- An event with time has `Date` values. An all-day event has `YYYY-MM-DD` texts,
  so it cannot move to another day in another time zone.
- `end` is exclusive everywhere, as in iCalendar.
- `spanOf()` is the only place that changes an event into days and minutes of a
  time zone. The layout works with those days and minutes.
- `Temporal` is not in Node 20, which the packages support, so the time zones use
  `Intl.DateTimeFormat`. A time that does not exist moves forward, and a time
  that happens twice is the first one.

## Layout

- `layoutRow()` gives each event of a row of days a line. When a day has more
  events than lines, its last line says how many are hidden.
- `layoutDay()` puts the events of a day in columns. Events that overlap share
  the width, and an event uses the free columns at its side.

Each event is one button inside the cell of its first visible day, and CSS makes
it wider or taller. In this way the order of the page is the order of the days.

## Resources

- `resourceRows()` makes the rows from the list of resources, with the groups
  before what they have inside. Events without a known resource go in a row
  whose id is `null`. Without resources there is one row, so the views have only
  one path.
- A cell is a date, minutes and a resource. The cursor, the selection and the
  place of an edit use the same three values.
- `columnsFor()` gives the columns of the month, week and day views, by resource
  or by date. An all-day event is one bar only when its days are next to each
  other.
- An event of two resources has a button in each one. To move one of them
  changes only that resource, with `reassignEvent()`.

## Timelines

- `layoutTimeline()` gives each event its start and its end in columns, and a
  line in its row. CSS turns the columns into percentages.
- The height of each row comes from the number of lines, so the place of a row
  is known without rendering the ones before it.
- The view renders the rows and columns in sight and some around them. It also
  keeps the cell of the cursor, the event with the focus and the one that
  moves. If not, the browser would lose the focus or the touch.
- Before the browser measures it, and on the server, it renders the first 20
  rows and 48 columns.

## Moving and resizing

- The pointer and the keyboard make a new event with `moveEvent()`,
  `resizeEvent()`, `toAllDayEvent()` or `toTimedEvent()`, and the store keeps it
  as a preview. The original stays in its place, so its button does not leave the
  page in the middle of a touch or while it has the focus.
- Every step counts from the original event. The time does not drift when the
  event goes over a day on which the clock changes.
- `finishEdit()` tells the app. If the app removed the event or changed its time
  in the meantime, the edit stops and nothing old is saved.
- Touch waits 400 ms, so a swipe still scrolls. The `touchmove` listener that
  stops the scroll is always there, because browsers ignore one that comes late.
- When an event goes to another day, Angular makes another button.
  `keepFocus()` gives the focus to the new one.

## Events that repeat

- The app has one event with its `recurrence`. `occurrencesBetween()` makes an
  event for each time in the visible days, with the id `<id>@<date>` and
  `occurrenceOf`. The views do not know that they come from a rule.
- The day in `occurrenceOf` is the one of the rule, in the time zone of the rule.
  It does not change when the event moves, so an event that changed alone always
  finds its place.
- `changeEvent()` and `removeEvent()` return what to save and what to delete. The
  scheduler uses them for its own changes, and the app for its form.
- To move all of them, or the following ones, `moveRule()` changes the days of
  the rule. Each Monday becomes each Tuesday, and the second Tuesday of the month
  becomes the second Wednesday. The days in `except` and the events that changed
  alone move in the same way.
- "This one and the following ones" ends the series the day before and starts
  another one. `count` is divided between both.
- While the scheduler asks which ones change, the edit stays open with
  `waiting: true`. Closing the question cancels it.
- The keyboard can take an occurrence to a month that does not have it on
  screen, so `currentOf()` makes it again from its rule.
- The rules have no library. The tests use the examples of RFC 5545. Rules by
  hour, week number or day of the year throw an error.

## Panel at the side and new events

- The panel tells the root that it is there with `N_SCHEDULER_SIDEBAR`. Until a
  person uses its button, only CSS decides if it shows, with a container query,
  so the page of the server is right at any width.
- In a scheduler without space, it opens over the view and closes when a person
  chooses a date.
- With `quickCreate`, the selection opens a panel. The selection stays as the
  place of the new event, and goes away if the panel closes.
- The text over a solid color is black or white. CSS chooses it from the
  luminance of the color, so it also works with the colors of the app. A browser
  without relative colors shows the `soft` style.

- While a person draws or writes a new event, it is one of `previews()`, as the
  events that move. The app does not have it until `eventCreate`.

## Several events, undo and search

- When the event that a person moves is selected, `edit.others` has the other
  ones. `movingIds` has all of them, and `previews()` has where each one would
  go. `data-lead` marks the one under the pointer, which keeps the focus.
- They move the same days and minutes, and only the first one sets the steps.
  Each rule looks at their new places, so an event can take the place that
  another one leaves. If one cannot move, none does.
- `revertUpdates()` makes the updates that undo others from the events before
  them. The store keeps one offer, and a new one replaces it. The scheduler does
  not apply it: it goes out in `undo`, as any other change.
- The search reads the list of the app and not the visible days. Of a series, it
  finds the next time.

## Keys

The grid and the events handle their keys first and call `preventDefault()`. What
is left arrives at the root, which has the letters for the views, the days, the
search and undo. In this way `M` moves an event and opens the month from a day.
Nothing listens to the keys of the page.

## Blocked time, openings and conflicts

- A cell is blocked only when all its time is. In a timeline with columns of
  four hours, a lunch break does not block the afternoon. The rule for an event
  is exact: it cannot touch any blocked time.
- An opening goes through the layout as an event, next to the real ones, so every
  view has it. `openingOf()` says which ones they are, and `visibleEvents`, the
  counts and the conflicts do not include them.
- The scheduler does not save bookings. It says which opening a person pressed.

## Actions and several events

- `itemsFor()` is the only list of what people can do with an event. The menu,
  the details and the keys use it, so a touch screen has the same as a mouse.
- The menu only replaces the one of the browser when it has something. A long
  press on an event that can move does not open it.
- `selectedEvents` has ids. `eventById()` finds them out of the visible days too,
  and makes the events that repeat from their rules.
- To change a title is an edit with the reason `rename`. It uses the same rules,
  the same question for a series and the same output as to move an event.
- The details over the mouse are `aria-hidden`, because the button of the event
  already says the same and opens them.

## Print

`print()` marks the scheduler and everything around it with `data-ns-print`, and
the styles for paper hide the rest. While `printing()` is true, the timelines
render all their rows and columns, and the month has no limit of events. The
event `afterprint` leaves everything as it was. The size, the orientation and the
margin of the page go in a style sheet with `@page` that only exists while it
prints.

## Files

- The iCalendar functions have no library. A series keeps its time zone with
  `TZID`, and each file describes its time zones with `VTIMEZONE`. The changes of
  the clock come from `Intl`, for 12 years. When they follow a rule, such as the
  last Sunday of March, the file has the rule. If not, it has each change.
- Reading a file never throws and never leaves out an event without saying it in
  `problems`.

## Other calendars

`calendar` and `numberingSystem` only go to `Intl.DateTimeFormat`. The grid, the
rules and the data are Gregorian. The title of a month has the first and the last
day of the page, and the first day of a month of the other calendar has its name.

## Server rendering

The server renders in UTC, or in `timeZone`. It sends the time of the render in
`TransferState`, and the browser uses both for its first render, so hydration
finds the same page. After that, it changes to its own time zone and starts the
clock. The line of the current time only exists in the browser.

## Tests

| Command | What it checks |
| --- | --- |
| `nx run @neural/angular-scheduler:test` | Manifest, core, messages and server render |
| `nx run @neural/angular-scheduler:browser-check` | Views, keyboard, mouse, panels, themes, phone and hydration in Chromium. `scheduler-browser-check.mjs` also takes `--browser=firefox` or `--browser=webkit`, without the tests of touch and forced colors |
| `nx run @neural/angular-scheduler:external-check` | The npm package in another app, with strict templates |
| `nx run @neural/angular-ui:test-a11y` | axe on every story, in dark and light |
