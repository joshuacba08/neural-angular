import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  applyUpdates,
  NScheduler,
  type NSchedulerEvent,
  type NSchedulerEventChange,
  type NSchedulerResource,
} from '@neuralangular/angular-scheduler';
import { NSelect } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-rooms',
  imports: [NScheduler, NSelect],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="Show the rooms"
        [options]="layouts"
        [value]="layout()"
        (valueChange)="layout.set($event)"
      />
      <p>Drag an event to another room. The workshop uses two.</p>
    </div>
    <n-scheduler
      editable
      date="2027-01-13"
      timeZone="UTC"
      [view]="rows() ? 'timeline-day' : 'day'"
      [views]="rows() ? ['timeline-day'] : ['day']"
      [dayCount]="2"
      [slotDuration]="60"
      [groupBy]="layout() === 'date' ? 'date' : 'resource'"
      [resources]="rooms"
      [events]="events()"
      (eventChange)="save($event)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rooms {
  protected readonly layout = signal('rows');
  protected readonly rows = computed(() => this.layout() === 'rows');
  protected readonly layouts = [
    { value: 'rows', label: 'In rows' },
    { value: 'resource', label: 'In columns, by room' },
    { value: 'date', label: 'In columns, by day' },
  ];

  protected readonly rooms: readonly NSchedulerResource[] = [
    { id: 'north', title: 'North building' },
    { id: 'atlas', title: 'Atlas', parentId: 'north', color: 'primary' },
    { id: 'borea', title: 'Borea', parentId: 'north', color: 'success' },
    { id: 'garden', title: 'Garden', color: 'warning' },
  ];

  protected readonly events = signal<readonly NSchedulerEvent[]>([
    {
      id: 'review',
      title: 'Design review',
      start: new Date('2027-01-13T09:00:00Z'),
      end: new Date('2027-01-13T11:00:00Z'),
      resourceIds: ['atlas'],
    },
    {
      id: 'workshop',
      title: 'Workshop',
      start: new Date('2027-01-13T10:00:00Z'),
      end: new Date('2027-01-13T13:00:00Z'),
      resourceIds: ['borea', 'garden'],
    },
    {
      id: 'lunch',
      title: 'Team lunch',
      start: new Date('2027-01-14T12:00:00Z'),
      end: new Date('2027-01-14T13:30:00Z'),
      resourceIds: ['garden'],
    },
  ]);

  protected save({ updates }: NSchedulerEventChange): void {
    this.events.update((events) => applyUpdates(events, updates));
  }
}
