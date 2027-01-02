import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';
import { NSelect } from '@neuralangular/angular-ui';

const CALENDARS = [
  {
    calendar: 'persian',
    label: 'Persian',
    locale: 'fa',
    digits: 'arabext',
    dir: 'rtl',
  },
  {
    calendar: 'islamic-umalqura',
    label: 'Islamic',
    locale: 'ar',
    digits: 'arab',
    dir: 'rtl',
  },
  {
    calendar: 'japanese',
    label: 'Japanese',
    locale: 'ja',
    digits: 'latn',
    dir: 'ltr',
  },
  {
    calendar: 'indian',
    label: 'Indian',
    locale: 'hi',
    digits: 'deva',
    dir: 'ltr',
  },
  {
    calendar: 'buddhist',
    label: 'Buddhist',
    locale: 'th',
    digits: 'thai',
    dir: 'ltr',
  },
] as const;

@Component({
  selector: 'app-other-calendars',
  imports: [NScheduler, NSelect],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="Calendar"
        [options]="options"
        [value]="name()"
        (valueChange)="name.set($event)"
      />
      <p>The dates change. The buttons take their texts from the messages.</p>
    </div>
    <!-- The direction is read at the start, so another calendar starts again. -->
    @for (option of [current()]; track option) {
      <n-scheduler
        date="2027-01-13"
        timeZone="UTC"
        [attr.dir]="option.dir"
        [locale]="option.locale"
        [calendar]="option.calendar"
        [numberingSystem]="option.digits"
        [views]="['month', 'week']"
        [events]="events"
      />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtherCalendars {
  protected readonly name = signal<string>('persian');
  protected readonly options = CALENDARS.map(({ calendar, label }) => ({
    value: calendar,
    label,
  }));
  protected readonly current = computed(
    () => CALENDARS.find(({ calendar }) => calendar === this.name())!,
  );

  protected readonly events: readonly NSchedulerEvent[] = [
    {
      id: 'trip',
      title: 'Trip',
      allDay: true,
      start: '2027-01-12',
      end: '2027-01-15',
    },
    {
      id: 'call',
      title: 'Call',
      color: 'success',
      start: new Date('2027-01-20T09:00:00Z'),
      end: new Date('2027-01-20T10:00:00Z'),
    },
  ];
}
