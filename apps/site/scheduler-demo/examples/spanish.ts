import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';

/** The app has `provideNSchedulerMessages(N_SCHEDULER_MESSAGES_ES)` in its providers. */
@Component({
  selector: 'app-spanish-calendar',
  imports: [NScheduler],
  template: `
    <n-scheduler
      locale="es"
      hourCycle="h23"
      date="2027-01-13"
      timeZone="Europe/Madrid"
      [firstDayOfWeek]="1"
      [views]="['month', 'week', 'agenda']"
      [events]="events"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpanishCalendar {
  protected readonly events: readonly NSchedulerEvent[] = [
    {
      id: 'reyes',
      title: 'Día de Reyes',
      color: 'danger',
      allDay: true,
      start: '2027-01-06',
      end: '2027-01-07',
    },
    {
      id: 'reunion',
      title: 'Reunión de equipo',
      start: new Date('2027-01-11T08:00:00Z'),
      end: new Date('2027-01-11T09:00:00Z'),
      recurrence: { frequency: 'weekly' },
    },
  ];
}
