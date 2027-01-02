import {
  ChangeDetectionStrategy,
  Component,
  signal,
  viewChild,
} from '@angular/core';
import {
  applyUpdates,
  eventsToICalendar,
  type NSchedulerAction,
  NSchedulerAgenda,
  NSchedulerDay,
  type NSchedulerEvent,
  type NSchedulerEventAction,
  NSchedulerMonth,
  type NSchedulerOpening,
  type NSchedulerRange,
  NSchedulerRoot,
  NSchedulerSelection,
  NSchedulerSidebar,
  NSchedulerTimelineDay,
  NSchedulerTimelineMonth,
  NSchedulerTimelineWeek,
  NSchedulerToolbar,
  type NSchedulerUpdates,
  type NSchedulerView,
  NSchedulerWeek,
  NSchedulerYear,
  removeEvent,
  revertUpdates,
} from '@neuralangular/angular-scheduler';
import { NButton, NIcon, NSelect } from '@neuralangular/angular-ui';

import { EventDialog } from './event-dialog';
import {
  BLOCKS,
  CATEGORIES,
  createEvents,
  createOpenings,
  type Details,
  LOCAL_ZONE,
  PEOPLE,
} from './events';

const ZONES = [
  ...new Set([
    LOCAL_ZONE,
    'America/New_York',
    'America/Lima',
    'Europe/Madrid',
    'Asia/Kolkata',
    'Asia/Tokyo',
  ]),
].map((value) => ({ value, label: value.replace('_', ' ') }));

/** Views with which a page can open the demo. */
const VIEWS: readonly NSchedulerView[] = [
  'week',
  'day',
  'agenda',
  'year',
  'timeline-day',
  'timeline-week',
  'timeline-month',
];

@Component({
  selector: 'app-team-calendar',
  imports: [
    EventDialog,
    NButton,
    NIcon,
    NSchedulerAgenda,
    NSchedulerDay,
    NSchedulerMonth,
    NSchedulerRoot,
    NSchedulerSelection,
    NSchedulerSidebar,
    NSchedulerTimelineDay,
    NSchedulerTimelineMonth,
    NSchedulerTimelineWeek,
    NSchedulerToolbar,
    NSchedulerWeek,
    NSchedulerYear,
    NSelect,
  ],
  template: `
    <n-scheduler-root
      #scheduler
      ariaLabel="Product team calendar"
      height="100vh"
      [(view)]="view"
      [events]="events()"
      [blocks]="blocks"
      [openings]="openings()"
      showConflicts
      [categories]="categories"
      [resources]="people"
      [timeZone]="zone()"
      [firstDayOfWeek]="1"
      [snapDuration]="15"
      editable
      renamable
      searchable
      undoable
      hoverDetails
      eventSelection
      [(selectedEvents)]="selected"
      [eventActions]="eventActions"
      [rangeActions]="rangeActions"
      (eventAction)="act($event, scheduler)"
      (undo)="apply($event)"
      (rangeAction)="create($event.range, $event.title)"
      [businessHours]="[
        { days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' },
      ]"
      quickCreate
      dimPast
      [eventStyle]="style()"
      (eventCreate)="add($event)"
      (eventChange)="apply($event.updates)"
      (openingActivate)="book($event.opening)"
    >
      <n-scheduler-toolbar>
        <n-button
          class="wide"
          variant="ghost"
          size="sm"
          iconOnly
          ariaLabel="Export as iCalendar"
          (click)="save()"
        >
          <n-icon name="download" size="sm" />
        </n-button>
        <n-button
          class="wide"
          variant="ghost"
          size="sm"
          iconOnly
          ariaLabel="Print"
          (click)="scheduler.print()"
        >
          <n-icon name="printer" size="sm" />
        </n-button>
      </n-scheduler-toolbar>
      <n-scheduler-sidebar>
        <n-button class="create" fullWidth (click)="createNow()">
          <n-icon name="plus" size="sm" /> New event
        </n-button>
        <div class="settings">
          <n-select
            size="sm"
            label="Events"
            [options]="styles"
            [value]="style()"
            (valueChange)="style.set($any($event))"
          />
          <n-select
            size="sm"
            label="Time zone"
            [options]="zones"
            [value]="zone()"
            (valueChange)="zone.set($event)"
          />
        </div>
      </n-scheduler-sidebar>
      <n-scheduler-month />
      <n-scheduler-week />
      <n-scheduler-day />
      <n-scheduler-agenda />
      <n-scheduler-year />
      <n-scheduler-timeline-day />
      <n-scheduler-timeline-week />
      <n-scheduler-timeline-month />
      <n-scheduler-selection />
    </n-scheduler-root>
    <app-event-dialog
      [zone]="zone()"
      [events]="events()"
      (changed)="apply($event)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamCalendar {
  protected readonly dialog = viewChild.required(EventDialog);
  protected readonly zones = ZONES;
  protected readonly people = PEOPLE;
  protected readonly blocks = BLOCKS;
  protected readonly categories = CATEGORIES;
  protected readonly eventActions: readonly NSchedulerAction<
    readonly NSchedulerEvent<Details>[]
  >[] = [
    {
      id: 'edit',
      title: 'Edit',
      shortcut: 'E',
      enabled: (events) => events.length === 1,
    },
    { id: 'duplicate', title: 'Duplicate' },
    { id: 'delete', title: 'Delete', shortcut: 'Delete', danger: true },
  ];
  protected readonly rangeActions = [{ id: 'new', title: 'Add details' }];
  protected readonly selected = signal<readonly string[]>([]);
  protected readonly openings = signal(createOpenings());
  protected readonly zone = signal(LOCAL_ZONE);
  protected readonly style = signal<'solid' | 'soft' | 'outline'>('solid');
  protected readonly styles = [
    { value: 'solid', label: 'Solid color' },
    { value: 'soft', label: 'Soft color' },
    { value: 'outline', label: 'Only the border' },
  ];
  protected readonly view = signal<NSchedulerView>(
    VIEWS.find(
      (view) => view === new URLSearchParams(location.search).get('view'),
    ) ?? 'month',
  );
  protected readonly events =
    signal<readonly NSchedulerEvent<Details>[]>(createEvents());

  protected create(range: NSchedulerRange, title = ''): void {
    this.dialog().open(
      { id: crypto.randomUUID(), title, ...range },
      { isNew: true },
    );
  }

  /** The next whole hour. */
  protected createNow(): void {
    const start = new Date();
    start.setHours(start.getHours() + 1, 0, 0, 0);
    const end = new Date(start.getTime() + 3_600_000);
    this.create({ allDay: false, start, end });
  }

  protected add(event: NSchedulerEvent): void {
    this.apply({ save: [event as NSchedulerEvent<Details>], remove: [] });
  }

  protected apply(updates: NSchedulerUpdates<Details>): void {
    this.events.update((events) => applyUpdates(events, updates));
  }

  protected act(
    { action, events }: NSchedulerEventAction<Details>,
    scheduler: NSchedulerRoot<Details>,
  ): void {
    if (action === 'edit') {
      this.dialog().open(events[0]!, { isNew: false });
      return;
    }
    const before = this.events();
    const save: NSchedulerEvent<Details>[] = [];
    const remove: string[] = [];
    for (const event of events) {
      // One that repeats is only the one of its day.
      const { recurrence: _, occurrenceOf: __, ...copy } = event;
      const updates =
        action === 'delete'
          ? removeEvent(this.events(), { event, scope: 'one' }, this.zone())
          : { save: [{ ...copy, id: crypto.randomUUID() }], remove: [] };
      this.apply(updates);
      save.push(...updates.save);
      remove.push(...updates.remove);
    }
    this.selected.set([]);
    const what =
      events.length === 1 ? events[0]!.title : `${events.length} events`;
    scheduler.offerUndo(
      `${what} ${action === 'delete' ? 'deleted' : 'duplicated'}`,
      revertUpdates(before, { save, remove }),
    );
  }

  protected save(): void {
    const text = eventsToICalendar(this.events(), {
      timeZone: this.zone(),
      name: 'Product team',
      categories: CATEGORIES,
      details: ({ data }) => ({ location: data?.place }),
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([text], { type: 'text/calendar' }),
    );
    link.download = 'product-team.ics';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  /** Takes one of the places of that day. */
  protected book({ id, occurrenceOf }: NSchedulerOpening): void {
    this.openings.update((openings) =>
      openings.map((opening) => {
        if (opening.id !== (occurrenceOf?.id ?? id) || !occurrenceOf) {
          return opening;
        }
        const booked = typeof opening.booked === 'object' ? opening.booked : {};
        const { date } = occurrenceOf;
        return {
          ...opening,
          booked: { ...booked, [date]: (booked[date] ?? 0) + 1 },
        };
      }),
    );
  }
}
