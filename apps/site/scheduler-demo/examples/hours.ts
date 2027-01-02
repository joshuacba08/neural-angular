import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
  type NWeekday,
} from '@neuralangular/angular-scheduler';
import { NSelect, NSwitch } from '@neuralangular/angular-ui';

const ALL: readonly NWeekday[] = [0, 1, 2, 3, 4, 5, 6];
const WORK: readonly NWeekday[] = [1, 2, 3, 4, 5];

@Component({
  selector: 'app-days-and-hours',
  imports: [NScheduler, NSelect, NSwitch],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="slotDuration"
        [options]="durations"
        [value]="'' + slot()"
        (valueChange)="slot.set(+$event)"
      />
      <n-switch
        label="weekdays: Monday to Friday"
        [checked]="work()"
        (checkedChange)="work.set($event)"
      />
      <n-switch
        label="timeRange: 7:00 to 20:00"
        [checked]="short()"
        (checkedChange)="short.set($event)"
      />
      <n-switch
        label="hourCycle: h23"
        [checked]="clock()"
        (checkedChange)="clock.set($event)"
      />
    </div>
    <n-scheduler
      weekNumbers
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      scrollTime="07:00"
      [dayCount]="3"
      [firstDayOfWeek]="1"
      [views]="['day', 'week', 'month']"
      [weekdays]="weekdays()"
      [slotDuration]="slot()"
      [timeRange]="timeRange()"
      [hourCycle]="clock() ? 'h23' : 'h12'"
      [businessHours]="[
        { days: [1, 2, 3, 4], start: '09:00', end: '18:00' },
        { days: [5], start: '09:00', end: '14:00' },
      ]"
      [events]="events()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DaysAndHours {
  protected readonly durations = [15, 30, 60].map((value) => ({
    value: `${value}`,
    label: `${value} minutes`,
  }));
  protected readonly slot = signal(30);
  protected readonly work = signal(true);
  protected readonly short = signal(true);
  protected readonly clock = signal(false);
  protected readonly weekdays = computed(() => (this.work() ? WORK : ALL));
  protected readonly timeRange = computed(() =>
    this.short()
      ? { start: '07:00', end: '20:00' }
      : { start: '00:00', end: '24:00' },
  );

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
      start: new Date('2027-01-13T10:00:00Z'),
      end: new Date('2027-01-13T12:00:00Z'),
    },
    {
      id: 'demo',
      title: 'Demo',
      color: 'success',
      start: new Date('2027-01-15T11:00:00Z'),
      end: new Date('2027-01-15T12:30:00Z'),
    },
  ]);
}
