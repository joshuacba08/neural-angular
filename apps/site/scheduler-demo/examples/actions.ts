import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  applyUpdates,
  NScheduler,
  type NSchedulerAction,
  type NSchedulerEvent,
  type NSchedulerEventAction,
  type NSchedulerRange,
  type NSchedulerUpdates,
  removeEvent,
} from '@neuralangular/angular-scheduler';

@Component({
  selector: 'app-event-actions',
  imports: [NScheduler],
  template: `
    <div class="bar">
      <p>
        Press the right button on an event or on an hour. Select several with
        <kbd>Ctrl</kbd> and a click, and change a title with <kbd>F2</kbd>.
      </p>
    </div>
    <n-scheduler
      editable
      renamable
      hoverDetails
      eventSelection
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      [views]="['week', 'month']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [events]="events()"
      [(selectedEvents)]="selected"
      [eventActions]="eventActions"
      [rangeActions]="[{ id: 'new', title: 'New event' }]"
      (eventAction)="run($event)"
      (rangeAction)="create($event.range)"
      (eventChange)="apply($event.updates)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventActions {
  protected readonly selected = signal<readonly string[]>([]);
  protected readonly events = signal<readonly NSchedulerEvent[]>([
    {
      id: 'planning',
      title: 'Planning',
      start: new Date('2027-01-11T09:00:00Z'),
      end: new Date('2027-01-11T10:30:00Z'),
    },
    {
      id: 'review',
      title: 'Design review',
      color: 'secondary',
      start: new Date('2027-01-12T10:00:00Z'),
      end: new Date('2027-01-12T12:00:00Z'),
    },
    {
      id: 'client',
      title: 'Client visit',
      color: 'success',
      start: new Date('2027-01-14T11:00:00Z'),
      end: new Date('2027-01-14T12:30:00Z'),
    },
  ]);

  protected readonly eventActions: readonly NSchedulerAction<
    readonly NSchedulerEvent[]
  >[] = [
    { id: 'duplicate', title: 'Duplicate', shortcut: 'D' },
    { id: 'delete', title: 'Delete', shortcut: 'Delete', danger: true },
  ];

  protected run({ action, events }: NSchedulerEventAction): void {
    for (const event of events) {
      this.apply(
        action === 'delete'
          ? removeEvent(this.events(), { event, scope: 'one' }, 'UTC')
          : { save: [{ ...event, id: crypto.randomUUID() }], remove: [] },
      );
    }
    this.selected.set([]);
  }

  protected create(range: NSchedulerRange): void {
    this.apply({
      save: [{ id: crypto.randomUUID(), title: 'New event', ...range }],
      remove: [],
    });
  }

  protected apply(updates: NSchedulerUpdates): void {
    this.events.update((events) => applyUpdates(events, updates));
  }
}
