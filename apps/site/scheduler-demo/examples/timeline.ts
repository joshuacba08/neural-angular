import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  addDays,
  NScheduler,
  type NSchedulerEvent,
  type NSchedulerResource,
  type NSchedulerTimelineOptions,
} from '@neuralangular/angular-scheduler';
import { NSelect } from '@neuralangular/angular-ui';

const PERIODS: Record<string, NSchedulerTimelineOptions> = {
  'One day, by hour': { days: 1, slotDuration: 60 },
  'Two weeks, by half day': { days: 14, slotDuration: 720 },
  'Six weeks, by day': { days: 42, slotDuration: 1440 },
};

@Component({
  selector: 'app-timelines',
  imports: [NScheduler, NSelect],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="Period"
        [options]="periods"
        [value]="period()"
        (valueChange)="period.set($event)"
      />
      <p>There are 500 vans. The page only has the rows in sight.</p>
    </div>
    <n-scheduler
      view="timeline-day"
      date="2027-01-11"
      timeZone="UTC"
      [views]="['timeline-day']"
      [timeline]="timeline()"
      [resources]="vans"
      [events]="trips"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Timelines {
  protected readonly period = signal('Two weeks, by half day');
  protected readonly periods = Object.keys(PERIODS).map((value) => ({
    value,
    label: value,
  }));
  protected readonly timeline = computed(() => PERIODS[this.period()]!);

  protected readonly vans: readonly NSchedulerResource[] = Array.from(
    { length: 500 },
    (_, index) => ({ id: `van-${index}`, title: `Van ${index + 1}` }),
  );

  protected readonly trips: readonly NSchedulerEvent[] = this.vans.flatMap(
    ({ id }, index) =>
      [0, 1, 2, 3, 4].map((trip) => {
        const day = addDays('2027-01-11', trip * 8 + (index % 6));
        const start = new Date(
          `${day}T${String(6 + (index % 5)).padStart(2, '0')}:00Z`,
        );
        return {
          id: `${id}-${trip}`,
          title: ['Delivery', 'Long trip', 'Repair'][(index + trip) % 3]!,
          color: ['primary', 'success', 'warning'][(index + trip) % 3]!,
          start,
          end: new Date(
            start.getTime() + (8 + ((index + trip) % 4) * 20) * 3_600_000,
          ),
          resourceIds: [id],
        };
      }),
  );
}
