import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerBlock,
  type NSchedulerOpening,
  splitOpenings,
} from '@neuralangular/angular-scheduler';

@Component({
  selector: 'app-bookings',
  imports: [NScheduler],
  template: `
    <div class="bar">
      <p>Press a visit to book a place. Each one is for 2 people.</p>
    </div>
    <n-scheduler
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      selectionMode="none"
      [views]="['week', 'agenda']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [timeRange]="{ start: '08:00', end: '18:00' }"
      [blocks]="blocks"
      [openings]="openings()"
      (openingActivate)="book($event.opening)"
    />
    <p class="log" role="status">{{ last() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Bookings {
  protected readonly last = signal('No bookings yet.');

  protected readonly blocks: readonly NSchedulerBlock[] = [
    {
      id: 'lunch',
      title: 'Lunch break',
      start: new Date('2027-01-04T13:00:00Z'),
      end: new Date('2027-01-04T14:00:00Z'),
      recurrence: { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5] },
    },
    {
      id: 'holiday',
      title: 'Holiday',
      allDay: true,
      start: '2027-01-15',
      end: '2027-01-16',
    },
  ];

  // Visits of 45 minutes with a pause of 15, on three days
  protected readonly openings = signal<readonly NSchedulerOpening[]>(
    ['2027-01-11', '2027-01-12', '2027-01-14'].flatMap((day, index) =>
      splitOpenings(
        {
          id: `visit-${day}`,
          title: 'Visit',
          start: new Date(`${day}T09:00:00Z`),
          end: new Date(`${day}T13:00:00Z`),
          capacity: 2,
          booked: index,
        },
        { duration: 45, pause: 15 },
      ),
    ),
  );

  protected book({ id, start }: NSchedulerOpening): void {
    this.openings.update((openings) =>
      openings.map((opening) =>
        opening.id === id
          ? { ...opening, booked: Number(opening.booked) + 1 }
          : opening,
      ),
    );
    this.last.set(
      `Booked: ${start instanceof Date ? start.toISOString() : start}`,
    );
  }
}
