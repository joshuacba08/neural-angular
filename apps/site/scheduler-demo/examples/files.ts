import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  eventsFromCsv,
  eventsToCsv,
  eventsToICalendar,
  eventsToJson,
  NScheduler,
} from '@neuralangular/angular-scheduler';
import { NSelect, NTextarea } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-calendar-files',
  imports: [NScheduler, NSelect, NTextarea],
  template: `
    <div class="files">
      <n-textarea
        label="Read this CSV"
        rows="5"
        [value]="csv()"
        (valueChange)="csv.set($event)"
      />
      <n-select
        size="sm"
        label="Write it as"
        [options]="formats"
        [value]="format()"
        (valueChange)="format.set($event)"
      />
      <pre class="log" tabindex="0" aria-label="Result">{{ output() }}</pre>
      @for (problem of result().problems; track $index) {
        <p class="problem" role="status">
          Event {{ problem.item }}: {{ problem.message }}
        </p>
      }
    </div>
    <n-scheduler
      date="2027-01-13"
      timeZone="UTC"
      [views]="['month', 'agenda']"
      [events]="result().events"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarFiles {
  protected readonly csv = signal(
    [
      'title,start,end',
      'Design review,2027-01-13 09:30,2027-01-13 11:00',
      'Conference,2027-01-20,2027-01-23',
      'Without a date,,',
    ].join('\n'),
  );
  protected readonly result = computed(() =>
    eventsFromCsv(this.csv(), { timeZone: 'UTC' }),
  );

  protected readonly format = signal('iCalendar');
  protected readonly formats = ['iCalendar', 'JSON', 'CSV'].map((value) => ({
    value,
    label: value,
  }));
  protected readonly output = computed(() => {
    const { events } = this.result();
    switch (this.format()) {
      case 'JSON':
        return eventsToJson(events);
      case 'CSV':
        return eventsToCsv(events);
      default:
        return eventsToICalendar(events, { timeZone: 'UTC' });
    }
  });
}
