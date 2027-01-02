import {
  ChangeDetectionStrategy,
  Component,
  computed,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  applyUpdates,
  formatRecurrence,
  NScheduler,
  type NSchedulerEvent,
  type NSchedulerEventChange,
  type NSchedulerRecurrence,
} from '@neuralangular/angular-scheduler';
import { NSelect } from '@neuralangular/angular-ui';

const RULES: Record<string, NSchedulerRecurrence> = {
  'Monday to Friday': { frequency: 'weekly', weekdays: [1, 2, 3, 4, 5] },
  'Every two weeks, 3 times': { frequency: 'weekly', interval: 2, count: 3 },
  'The last day of each month': { frequency: 'monthly', monthDays: [-1] },
  'The second Tuesday': {
    frequency: 'monthly',
    weekdays: [{ weekday: 2, position: 2 }],
  },
  'Every day, except the 13': { frequency: 'daily', except: ['2027-01-13'] },
};

@Component({
  selector: 'app-repeat-rules',
  imports: [NScheduler, NSelect],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="Repeat"
        [options]="rules"
        [value]="rule()"
        (valueChange)="rule.set($event)"
      />
      <p>Move one of them: the calendar asks which ones change.</p>
    </div>
    <n-scheduler
      editable
      date="2027-01-13"
      timeZone="UTC"
      [views]="['month', 'week', 'agenda']"
      [firstDayOfWeek]="1"
      [events]="events()"
      (eventChange)="save($event)"
    />
    <p class="log" role="status">RRULE:{{ text() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepeatRules {
  protected readonly rule = signal('Monday to Friday');
  protected readonly rules = Object.keys(RULES).map((value) => ({
    value,
    label: value,
  }));
  protected readonly text = computed(() =>
    formatRecurrence(RULES[this.rule()]!),
  );

  /** Another rule starts again with one event. */
  protected readonly events = linkedSignal<readonly NSchedulerEvent[]>(() => [
    {
      id: 'standup',
      title: 'Standup',
      start: new Date('2027-01-04T09:00:00Z'),
      end: new Date('2027-01-04T09:30:00Z'),
      recurrence: RULES[this.rule()],
    },
  ]);

  protected save({ updates }: NSchedulerEventChange): void {
    this.events.update((events) => applyUpdates(events, updates));
  }
}
