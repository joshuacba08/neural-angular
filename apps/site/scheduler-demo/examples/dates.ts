import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';
import { NSelect } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-time-zones',
  imports: [NScheduler, NSelect],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="Time zone"
        [options]="zones"
        [value]="zone()"
        (valueChange)="zone.set($event)"
      />
      <p>
        The call moves to the time of that place. The holiday stays on its day.
      </p>
    </div>
    <n-scheduler
      view="week"
      date="2027-01-13"
      scrollTime="00:00"
      density="compact"
      [slotDuration]="60"
      [views]="['week', 'month']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [timeZone]="zone()"
      [events]="events"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimeZones {
  protected readonly zone = signal('Europe/Madrid');
  protected readonly zones = [
    { value: 'Europe/Madrid', label: 'Madrid' },
    { value: 'America/Lima', label: 'Lima' },
    { value: 'America/New_York', label: 'New York' },
    { value: 'Asia/Tokyo', label: 'Tokyo' },
  ];

  protected readonly events: readonly NSchedulerEvent[] = [
    {
      id: 'call',
      title: 'Call with the team',
      start: new Date('2027-01-13T14:00:00Z'),
      end: new Date('2027-01-13T15:30:00Z'),
    },
    {
      id: 'holiday',
      title: 'Holiday',
      color: 'success',
      allDay: true,
      start: '2027-01-14',
      end: '2027-01-15',
    },
  ];
}
