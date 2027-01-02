import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  injectNScheduler,
  NSchedulerAgenda,
  type NSchedulerEvent,
  NSchedulerMonth,
  NSchedulerRoot,
} from '@neuralangular/angular-scheduler';
import { NButton } from '@neuralangular/angular-ui';

/** A toolbar of the app. It reads the calendar that it is in. */
@Component({
  selector: 'app-calendar-bar',
  imports: [NButton],
  host: { class: 'bar' },
  template: `
    <n-button size="sm" variant="neutral" (click)="scheduler.previous()"
      >Previous</n-button
    >
    <h2>{{ scheduler.title() }}</h2>
    <n-button size="sm" variant="neutral" (click)="scheduler.next()"
      >Next</n-button
    >
    <n-button
      size="sm"
      (click)="scheduler.setView(month() ? 'agenda' : 'month')"
    >
      {{ month() ? 'See as a list' : 'See the month' }}
    </n-button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarBar {
  protected readonly scheduler = injectNScheduler();
  protected readonly month = () => this.scheduler.view() === 'month';
}

@Component({
  selector: 'app-own-toolbar',
  imports: [CalendarBar, NSchedulerAgenda, NSchedulerMonth, NSchedulerRoot],
  template: `
    <n-scheduler-root date="2027-01-13" timeZone="UTC" [events]="events">
      <app-calendar-bar />
      <n-scheduler-month />
      <n-scheduler-agenda />
    </n-scheduler-root>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OwnToolbar {
  protected readonly events: readonly NSchedulerEvent[] = [
    {
      id: 'planning',
      title: 'Planning',
      start: new Date('2027-01-05T09:00:00Z'),
      end: new Date('2027-01-05T10:30:00Z'),
    },
    {
      id: 'conference',
      title: 'Conference',
      color: 'secondary',
      allDay: true,
      start: '2027-01-13',
      end: '2027-01-16',
    },
  ];
}
