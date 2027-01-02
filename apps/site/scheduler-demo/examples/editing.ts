import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  applyUpdates,
  NScheduler,
  type NSchedulerEvent,
  type NSchedulerEventChange,
  type NSchedulerEventMove,
} from '@neuralangular/angular-scheduler';
import { NSelect, NSwitch } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-editing-rules',
  imports: [NScheduler, NSelect, NSwitch],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="snapDuration"
        [options]="steps"
        [value]="step()"
        (valueChange)="step.set($event)"
      />
      <n-switch
        label="allowOverlap"
        [checked]="overlap()"
        (checkedChange)="overlap.set($event)"
      />
      <n-switch
        label="Nothing on Friday"
        [checked]="freeFriday()"
        (checkedChange)="freeFriday.set($event)"
      />
    </div>
    <n-scheduler
      editable
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      [views]="['week', 'month']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [snapDuration]="step()"
      [allowOverlap]="overlap()"
      [canChange]="canChange"
      [events]="events()"
      (eventChange)="save($event)"
    />
    <p class="log" role="status">{{ last() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditingRules {
  protected readonly step = signal('15');
  protected readonly steps = ['5', '15', '30', '60'].map((value) => ({
    value,
    label: `${value} minutes`,
  }));
  protected readonly overlap = signal(false);
  protected readonly freeFriday = signal(true);
  protected readonly last = signal('Move an event, or change its duration.');

  protected readonly events = signal<readonly NSchedulerEvent[]>([
    event(
      'planning',
      'Planning',
      '2027-01-11T09:00',
      '2027-01-11T10:30',
      'primary',
    ),
    event(
      'review',
      'Design review',
      '2027-01-12T10:00',
      '2027-01-12T12:00',
      'secondary',
    ),
    event(
      'client',
      'Client visit',
      '2027-01-13T11:00',
      '2027-01-13T12:30',
      'success',
    ),
    event(
      'training',
      'Training',
      '2027-01-14T09:30',
      '2027-01-14T11:30',
      'warning',
    ),
  ]);

  protected readonly canChange = ({ event }: NSchedulerEventMove): boolean => {
    const day = event.allDay ? new Date(event.start) : event.start;
    return !this.freeFriday() || day.getUTCDay() !== 5;
  };

  protected save({ event, reason, updates }: NSchedulerEventChange): void {
    this.events.update((events) => applyUpdates(events, updates));
    const start = event.allDay ? event.start : event.start.toISOString();
    this.last.set(`${reason}: ${event.title} starts at ${start}`);
  }
}

function event(
  id: string,
  title: string,
  start: string,
  end: string,
  color: string,
): NSchedulerEvent {
  return {
    id,
    title,
    color,
    start: new Date(`${start}Z`),
    end: new Date(`${end}Z`),
  };
}
