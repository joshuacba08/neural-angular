import { signal } from '@angular/core';
import {
  applyUpdates,
  eventsToICalendar,
  type NSchedulerAction,
  type NSchedulerCategory,
  type NSchedulerEvent,
  type NSchedulerEventChange,
  type NSchedulerEventMove,
  type NSchedulerRange,
  type NSchedulerUpdates,
  type NSchedulerView,
} from '@neuralangular/angular-scheduler/core';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular';

import { NScheduler } from '../components/scheduler.component.js';
import { NSchedulerAgenda } from '../components/scheduler-agenda.component.js';
import { NSchedulerDay } from '../components/scheduler-day.component.js';
import { NSchedulerMonth } from '../components/scheduler-month.component.js';
import { NSchedulerRoot } from '../components/scheduler-root.component.js';
import { NSchedulerToolbar } from '../components/scheduler-toolbar.component.js';
import { NSchedulerWeek } from '../components/scheduler-week.component.js';
import {
  NSchedulerCellTemplate,
  NSchedulerDayNumberTemplate,
  NSchedulerDetailsTemplate,
  NSchedulerEventTemplate,
  NSchedulerMoreTemplate,
  NSchedulerResourceTemplate,
} from '../directives/scheduler-templates.directive.js';
import { N_SCHEDULER_MESSAGES_ES } from '../i18n/scheduler-messages.es.js';
import { provideNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { BLOCKS, OPENINGS, SERIES } from './availability.js';
import { EVENTS } from './events.js';
import { BOOKINGS, JOBS, MACHINES, RESOURCES } from './resources.js';

const TIMELINES: readonly NSchedulerView[] = [
  'timeline-day',
  'timeline-week',
  'timeline-month',
  'timeline-year',
];
const VIEWS: readonly NSchedulerView[] = [
  'month',
  'week',
  'day',
  'agenda',
  'year',
  ...TIMELINES,
];

const CATEGORIES: readonly NSchedulerCategory[] = [
  { id: 'team', title: 'Team', color: 'primary' },
  { id: 'clients', title: 'Clients', color: 'success' },
  { id: 'releases', title: 'Releases', color: 'warning' },
];
/** The same events, with the color of their category. */
const BY_CATEGORY: readonly NSchedulerEvent[] = EVENTS.map(
  ({ color: _, ...event }) => ({
    ...event,
    categoryIds: [
      /client|interview/i.test(event.title)
        ? 'clients'
        : /release|migration/i.test(event.title)
          ? 'releases'
          : 'team',
    ],
  }),
);
const ACTIONS: readonly NSchedulerAction<readonly NSchedulerEvent[]>[] = [
  { id: 'duplicate', title: 'Duplicate', shortcut: 'D' },
  { id: 'delete', title: 'Delete', shortcut: 'Delete', danger: true },
];

const meta: Meta<NScheduler> = {
  title: 'Scheduler/Scheduler',
  component: NScheduler,
  decorators: [
    moduleMetadata({
      imports: [
        NScheduler,
        NSchedulerAgenda,
        NSchedulerCellTemplate,
        NSchedulerDayNumberTemplate,
        NSchedulerDay,
        NSchedulerDetailsTemplate,
        NSchedulerEventTemplate,
        NSchedulerMonth,
        NSchedulerMoreTemplate,
        NSchedulerResourceTemplate,
        NSchedulerRoot,
        NSchedulerToolbar,
        NSchedulerWeek,
      ],
    }),
  ],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Calendar of events from `@neuralangular/angular-scheduler`. `<n-scheduler>` has every view. With `<n-scheduler-root>` you choose the parts. Import its styles once: `@neuralangular/angular-scheduler/styles`.',
      },
    },
  },
  args: {
    view: 'month',
    date: '2027-01-13',
    events: EVENTS,
    timeZone: 'UTC',
    height: '40rem',
  },
  argTypes: {
    view: { control: 'select', options: VIEWS },
    density: { control: 'inline-radio', options: ['comfortable', 'compact'] },
    hourCycle: { control: 'inline-radio', options: ['h12', 'h23'] },
    selectionMode: {
      control: 'select',
      options: ['none', 'single', 'multiple', 'range'],
    },
    events: { control: false },
    date: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<NScheduler>;

/** Press an event to see its details, or `+2 more` to see the rest of the day. */
export const Month: Story = {};

/** The hours out of the business hours have another background. */
export const Week: Story = {
  args: {
    view: 'week',
    businessHours: [{ days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' }],
  },
};

export const Day: Story = { args: { view: 'day' } };

/** The day view can show several days. */
export const ThreeDays: Story = {
  args: { view: 'day', dayCount: 3, hourCycle: 'h23' },
};

export const Agenda: Story = { args: { view: 'agenda' } };

/** From Monday to Friday, with the numbers of the weeks. */
export const WorkWeek: Story = {
  args: {
    firstDayOfWeek: 1,
    weekdays: [1, 2, 3, 4, 5],
    weekNumbers: true,
  },
};

/** Only the working hours, in slots of 15 minutes. */
export const TimeRange: Story = {
  args: {
    view: 'week',
    timeRange: { start: '08:00', end: '13:00' },
    slotDuration: 15,
  },
};

/** The same events for a person in Tokyo. The all-day events do not move. */
export const TimeZone: Story = {
  args: { view: 'week', timeZone: 'Asia/Tokyo', scrollTime: '16:00' },
};

/** Drag over the days, or use Shift and the arrow keys. */
export const Selection: Story = {
  args: {
    selection: [{ allDay: true, start: '2027-01-19', end: '2027-01-22' }],
  },
};

/** Keeps the changes of the person, as an app does. */
function editable(inputs: string): NonNullable<Story['render']> {
  return (args) => {
    const events = signal<readonly NSchedulerEvent[]>(args.events ?? EVENTS);
    return {
      props: {
        ...args,
        list: events,
        change: ({ updates }: NSchedulerEventChange) =>
          events.update((all) => applyUpdates(all, updates)),
        create: (range: NSchedulerRange) =>
          events.update((all) => [
            ...all,
            { id: crypto.randomUUID(), title: 'New event', ...range },
          ]),
        noWeekend: ({ event }: NSchedulerEventMove) =>
          event.allDay || ![0, 6].includes(event.start.getUTCDay()),
      },
      template: `<n-scheduler ${inputs} [view]="view" [date]="date" [timeZone]="timeZone"
        [events]="list()" (eventChange)="change($event)" (rangeSelect)="create($event)" />`,
    };
  };
}

/**
 * Drag an event to move it, or its sides to change its duration. With the
 * keyboard, press M or R on an event.
 */
export const Editable: Story = {
  args: { view: 'week' },
  render: editable('editable [snapDuration]="15"'),
};

export const EditableMonth: Story = { render: editable('editable') };

/** No overlaps, nothing on the weekend, and only from the 11th to the 29th. */
export const Rules: Story = {
  args: { view: 'week' },
  render: editable(
    'editable [allowOverlap]="false" [canChange]="noWeekend" min="2027-01-11" max="2027-01-29"',
  ),
};

/** Move one, and the scheduler asks which ones change. */
export const Recurrence: Story = {
  args: { view: 'week', events: SERIES, firstDayOfWeek: 1 },
  render: editable('editable [firstDayOfWeek]="1"'),
};

export const RecurrenceMonth: Story = { args: { events: SERIES } };

/** Nobody can select the blocked time, or put an event in it. */
export const BlockedTime: Story = {
  args: { view: 'week', blocks: BLOCKS },
  render: editable('editable [blocks]="blocks"'),
};

/** People press the time that they want. The app keeps how many booked it. */
export const Openings: Story = {
  args: {
    view: 'week',
    events: [],
    openings: OPENINGS,
    blocks: BLOCKS,
    firstDayOfWeek: 1,
    selectionMode: 'none',
  },
};

/** Two meetings at the same time say it with an icon. */
export const Conflicts: Story = {
  args: { view: 'week', showConflicts: true },
};

export const Compact: Story = {
  args: { density: 'compact', maxEventsPerDay: 2, height: '28rem' },
};

/** It grows with its content, and the page scrolls. */
export const AutoHeight: Story = {
  args: { height: 'auto', maxEventsPerDay: 5 },
};

/** With a panel at the side, and a field to create events in their place. */
export const SidebarAndQuickCreate: Story = {
  args: {
    view: 'week',
    sidebar: true,
    quickCreate: true,
    categories: CATEGORIES,
    events: BY_CATEGORY,
  },
};

/** The events with a light background. */
export const SoftEvents: Story = {
  args: { view: 'week', eventStyle: 'soft' },
};

/** The events with only their border. */
export const OutlineEvents: Story = {
  args: { view: 'week', eventStyle: 'outline' },
};

/** The hours of another place next to the ones of the calendar. */
export const SecondTimeZone: Story = {
  args: { view: 'week', secondTimeZone: 'Asia/Tokyo' },
};

export const Empty: Story = { args: { view: 'agenda', events: [] } };

export const Spanish: Story = {
  args: { locale: 'es', firstDayOfWeek: 1, hourCycle: 'h23' },
  decorators: [
    applicationConfig({
      providers: [provideNSchedulerMessages(N_SCHEDULER_MESSAGES_ES)],
    }),
  ],
};

/** On a phone, the seven days fit and the views are in a list. */
export const Phone: Story = {
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 23rem">
      <n-scheduler [view]="view" [date]="date" [events]="events" [timeZone]="timeZone" />
    </div>`,
  }),
};

/** Templates for the events of one view, the numbers of the days and the details. */
export const Templates: Story = {
  render: (args) => ({
    props: args,
    template: `<n-scheduler-root [view]="view" [date]="date" [events]="events" [timeZone]="timeZone">
      <n-scheduler-toolbar />
      <ng-template nSchedulerDetails let-event let-close="close">
        <p>{{ event.data?.place ?? 'No place yet' }}</p>
        <button type="button" class="ns-button" (click)="close()">Done</button>
      </ng-template>
      <n-scheduler-month>
        <ng-template nSchedulerDayNumber let-date let-label="label" let-count="eventCount">
          {{ label }}{{ count > 2 ? ' ★' : '' }}
        </ng-template>
      </n-scheduler-month>
      <n-scheduler-week>
        <ng-template nSchedulerEvent let-event let-time="time">
          <strong>{{ event.title }}</strong>
          <span>{{ event.data?.place ?? time }}</span>
        </ng-template>
      </n-scheduler-week>
    </n-scheduler-root>`,
  }),
};

/** Something behind the events of each day, and another text for the hidden ones. */
export const DayContent: Story = {
  render: (args) => ({
    props: args,
    template: `<n-scheduler editable [maxEventsPerDay]="2" [view]="view" [date]="date" [events]="events" [timeZone]="timeZone">
      <ng-template nSchedulerCell let-date let-today="today">{{ today ? 'Today' : 'Free rooms' }}</ng-template>
      <ng-template nSchedulerMore let-count>+{{ count }}</ng-template>
    </n-scheduler>`,
  }),
};

/** The agenda with the days without events. Press one to write in it. */
export const AgendaEmptyDays: Story = {
  args: { view: 'agenda' },
  render: editable('editable quickCreate agendaEmptyDays'),
};

/** Only the parts that the app needs, with its own buttons in the toolbar. */
export const Parts: Story = {
  args: { view: 'week' },
  render: (args) => ({
    props: args,
    template: `<n-scheduler-root [view]="view" [date]="date" [events]="events" [timeZone]="timeZone">
      <n-scheduler-toolbar>
        <button type="button" class="ns-button">New event</button>
      </n-scheduler-toolbar>
      <n-scheduler-week />
      <n-scheduler-agenda />
    </n-scheduler-root>`,
  }),
};

const resources = {
  views: TIMELINES,
  events: BOOKINGS,
  resources: RESOURCES,
};

/** A row for each resource. Two events at the same time go in two lines. */
export const TimelineDay: Story = {
  args: { ...resources, view: 'timeline-day' },
};

export const TimelineWeek: Story = {
  args: {
    ...resources,
    view: 'timeline-week',
    firstDayOfWeek: 1,
    businessHours: [{ days: [1, 2, 3, 4, 5], start: '08:00', end: '18:00' }],
  },
};

export const TimelineMonth: Story = {
  args: { ...resources, view: 'timeline-month' },
};

/** Two weeks, with a column for each half day. */
export const TimelineTwoWeeks: Story = {
  args: {
    ...resources,
    view: 'timeline-day',
    date: '2027-01-11',
    timeline: { days: 14, slotDuration: 720 },
  },
};

/** A group without its rows shows when its resources are busy, and how many events there are. */
export const CollapsedGroups: Story = {
  args: { ...resources, view: 'timeline-day', collapsedResources: ['north'] },
};

/** Without resources, the timeline has one row. */
export const TimelineWithoutResources: Story = {
  args: { views: TIMELINES, view: 'timeline-week' },
};

/** Drag an event to another room. An event of two rooms only leaves one of them. */
export const EditableTimeline: Story = {
  args: { ...resources, view: 'timeline-day' },
  render: editable(
    'editable [snapDuration]="15" [allowOverlap]="false" [resources]="resources" [views]="views"',
  ),
};

/** A thousand resources. Only the ones in sight are in the page. */
export const ManyResources: Story = {
  args: {
    views: TIMELINES,
    view: 'timeline-week',
    resources: MACHINES,
    events: JOBS,
  },
};

/** A column for each resource, in the day, the week and the month. */
export const ResourceColumns: Story = {
  args: {
    events: BOOKINGS,
    resources: RESOURCES,
    groupBy: 'resource',
    view: 'day',
  },
};

/** The resources inside each day, and only some of them. */
export const ResourcesByDate: Story = {
  args: {
    events: BOOKINGS,
    resources: RESOURCES,
    groupBy: 'date',
    visibleResources: ['atlas', 'borea'],
    view: 'week',
  },
};

export const ResourceTemplate: Story = {
  args: { ...resources, view: 'timeline-day' },
  render: (args) => ({
    props: args,
    template: `<n-scheduler [view]="view" [views]="views" [date]="date" [events]="events" [resources]="resources" [timeZone]="timeZone">
      <ng-template nSchedulerResource let-resource let-group="group" let-count="eventCount">
        <strong>{{ resource.title }}</strong>
        @if (!group) { <small>{{ count }}</small> }
      </ng-template>
    </n-scheduler>`,
  }),
};

/** Press a day to see its events, or the name of a month to open it. */
export const Year: Story = {
  args: { view: 'year', views: ['month', 'year', 'agenda'] },
};

/** A narrow column for each day of the year. */
export const TimelineYear: Story = {
  args: { ...resources, view: 'timeline-year' },
};

/** Each category gives its color, and its button hides its events. */
export const Categories: Story = {
  args: {
    events: BY_CATEGORY,
    categories: CATEGORIES,
    visibleCategories: ['team', 'releases'],
  },
};

/**
 * Press the right button on an event or on an hour. Select several events with
 * Ctrl or Shift and a click. F2 changes the title.
 */
/** Select events with Ctrl and a click, move them together, undo, and search. */
export const FindAndUndo: Story = {
  args: { view: 'week' },
  render: (args) => {
    const events = signal<readonly NSchedulerEvent[]>(EVENTS);
    return {
      props: {
        ...args,
        events,
        save: (updates: NSchedulerUpdates) =>
          events.update((all) => applyUpdates(all, updates)),
      },
      template: `<n-scheduler
        editable eventSelection searchable undoable quickCreate
        [view]="view" [date]="date" [timeZone]="timeZone" [events]="events()"
        (eventCreate)="save({ save: [$event], remove: [] })"
        (eventChange)="save($event.updates)" (undo)="save($event)"
      />`,
    };
  },
};

export const Actions: Story = {
  args: { view: 'week' },
  render: (args) => {
    const events = signal<readonly NSchedulerEvent[]>(BY_CATEGORY);
    const selected = signal<readonly string[]>([EVENTS[3]!.id, EVENTS[4]!.id]);
    let copies = 0;
    return {
      props: {
        ...args,
        events,
        selected,
        categories: CATEGORIES,
        eventActions: ACTIONS,
        rangeActions: [{ id: 'new', title: 'New event' }],
        apply: ({ updates }: NSchedulerEventChange) =>
          events.update((all) => applyUpdates(all, updates)),
        act: (action: string, chosen: readonly NSchedulerEvent[]) => {
          const ids = new Set(chosen.map(({ id }) => id));
          events.update((all) =>
            action === 'delete'
              ? all.filter(({ id }) => !ids.has(id))
              : [
                  ...all,
                  ...chosen.map((event) => ({
                    ...event,
                    id: `copy-${++copies}`,
                  })),
                ],
          );
          selected.set([]);
        },
        create: (range: NSchedulerRange) =>
          events.update((all) => [
            ...all,
            { id: `new-${++copies}`, title: 'New event', ...range },
          ]),
      },
      template: `<n-scheduler [view]="view" [date]="date" [timeZone]="timeZone" height="40rem"
        [events]="events()" [categories]="categories" editable renamable hoverDetails eventSelection
        [selectedEvents]="selected()" (selectedEventsChange)="selected.set($event)"
        [eventActions]="eventActions" [rangeActions]="rangeActions"
        (eventAction)="act($event.action, $event.events)" (rangeAction)="create($event.range)"
        (eventChange)="apply($event)" />`,
    };
  },
};

/** Prints only the calendar, or saves it for other programs. */
export const PrintAndExport: Story = {
  render: (args) => ({
    props: {
      ...args,
      save: () => {
        const file = new Blob(
          [eventsToICalendar(EVENTS, { timeZone: 'UTC' })],
          {
            type: 'text/calendar',
          },
        );
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = 'calendar.ics';
        link.click();
        URL.revokeObjectURL(link.href);
      },
    },
    template: `<n-scheduler-root #scheduler [date]="date" [events]="events" [timeZone]="timeZone" height="40rem">
      <n-scheduler-toolbar>
        <button type="button" class="ns-button ns-button--outline" (click)="save()">Export</button>
        <button type="button" class="ns-button ns-button--outline" (click)="scheduler.print()">Print</button>
      </n-scheduler-toolbar>
      <n-scheduler-month />
      <n-scheduler-week />
    </n-scheduler-root>`,
  }),
};

/** The dates are in the Persian calendar. The weeks and months do not change. */
export const PersianCalendar: Story = { args: { calendar: 'persian' } };

/** The digits of Hindi, in the Indian calendar. */
export const IndianCalendar: Story = {
  args: { locale: 'hi', calendar: 'indian', numberingSystem: 'deva' },
};
