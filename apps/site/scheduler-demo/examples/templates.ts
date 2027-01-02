import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NScheduler,
  NSchedulerDetailsTemplate,
  type NSchedulerEvent,
  NSchedulerEventTemplate,
} from '@neuralangular/angular-scheduler';
import { NButton } from '@neuralangular/angular-ui';

interface Lesson {
  teacher: string;
  free: number;
}

@Component({
  selector: 'app-class-calendar',
  imports: [
    NButton,
    NScheduler,
    NSchedulerDetailsTemplate,
    NSchedulerEventTemplate,
  ],
  template: `
    <n-scheduler
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      [views]="['week']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [events]="lessons"
    >
      <ng-template nSchedulerEvent let-event let-time="time">
        <strong>{{ event.title }}</strong>
        <small>{{ time }}</small>
        <span class="teacher">{{ event.data.teacher }}</span>
        <span class="places" [class.places--few]="event.data.free < 3">
          {{ event.data.free }} {{ event.data.free === 1 ? 'place' : 'places' }}
        </span>
      </ng-template>
      <ng-template nSchedulerDetails let-event let-close="close">
        <p>{{ event.data.teacher }} still has places: {{ event.data.free }}.</p>
        <n-button size="sm" (click)="close()">Reserve</n-button>
      </ng-template>
    </n-scheduler>
  `,
  styles: `
    strong,
    small,
    .teacher {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .places {
      align-self: start;
      margin-block-start: 0.25rem;
      padding: 0 0.375rem;
      font-size: 0.6875rem;
      border: 1px solid currentcolor;
      border-radius: 999px;
    }

    .places--few {
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassCalendar {
  protected readonly lessons: readonly NSchedulerEvent<Lesson>[] = [
    lesson('yoga', 'Yoga', 11, 9, 'success', { teacher: 'Ana', free: 8 }),
    lesson('spin', 'Spinning', 12, 10, 'warning', { teacher: 'Leo', free: 2 }),
    lesson('box', 'Boxing', 13, 9, 'danger', { teacher: 'Mia', free: 5 }),
    lesson('dance', 'Dance', 14, 11, 'tertiary', { teacher: 'Omar', free: 1 }),
    lesson('pilates', 'Pilates', 15, 9, 'primary', {
      teacher: 'Ana',
      free: 12,
    }),
  ];
}

function lesson(
  id: string,
  title: string,
  day: number,
  hour: number,
  color: string,
  data: Lesson,
): NSchedulerEvent<Lesson> {
  const start = new Date(Date.UTC(2027, 0, day, hour));
  const end = new Date(start.getTime() + 2 * 3_600_000);
  return { id, title, color, start, end, data };
}
