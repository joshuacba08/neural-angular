import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';
import { NButton, NSelect } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-print-calendar',
  imports: [NButton, NScheduler, NSelect],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="size"
        [options]="sizes"
        [value]="size()"
        (valueChange)="size.set($any($event))"
      />
      <n-select
        size="sm"
        label="orientation"
        [options]="orientations"
        [value]="orientation()"
        (valueChange)="orientation.set($any($event))"
      />
      <n-button size="sm" (click)="print(calendar)">Print</n-button>
    </div>
    <n-scheduler
      #calendar
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      [views]="['week', 'month', 'agenda']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [timeRange]="{ start: '08:00', end: '18:00' }"
      [events]="events"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrintCalendar {
  protected readonly size = signal<'a4' | 'a3' | 'letter'>('a4');
  protected readonly sizes = ['a4', 'a3', 'letter'].map((value) => ({
    value,
    label: value,
  }));
  protected readonly orientation = signal<'landscape' | 'portrait'>(
    'landscape',
  );
  protected readonly orientations = ['landscape', 'portrait'].map((value) => ({
    value,
    label: value,
  }));
  protected readonly events: readonly NSchedulerEvent[] = [
    at(11, 9, 10.5, 'Planning', 'primary'),
    at(12, 10, 12, 'Design review', 'secondary'),
    at(13, 13, 15.5, 'Client visit', 'success'),
    at(14, 11, 12.5, 'Demo', 'success'),
    at(15, 15, 16, 'Retrospective', 'tertiary'),
  ];

  protected print(calendar: NScheduler): void {
    calendar.print({
      size: this.size(),
      orientation: this.orientation(),
      margin: '12mm',
      title: 'Plan of the team',
    });
  }
}

function at(
  day: number,
  from: number,
  to: number,
  title: string,
  color: string,
): NSchedulerEvent {
  const time = (hour: number) => new Date(Date.UTC(2027, 0, day, 0, hour * 60));
  return { id: title, title, color, start: time(from), end: time(to) };
}
