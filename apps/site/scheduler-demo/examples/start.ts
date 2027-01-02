import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
      date="2027-01-13"
      [views]="['month', 'week', 'agenda']"
      [events]="events()"
      quickCreate
      (eventCreate)="add($event)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Calendar {
  protected readonly events = signal<readonly NSchedulerEvent[]>([
    {
      id: 'review',
      title: 'Design review',
      start: new Date('2027-01-13T09:30:00Z'),
      end: new Date('2027-01-13T11:00:00Z'),
    },
    {
      id: 'conference',
      title: 'Conference',
      color: 'secondary',
      allDay: true,
      start: '2027-01-20',
      end: '2027-01-23',
    },
  ]);

  protected add(event: NSchedulerEvent): void {
    this.events.update((events) => [...events, event]);
  }
}
