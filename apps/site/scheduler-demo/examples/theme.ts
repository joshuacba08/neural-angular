import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerEvent,
} from '@neuralangular/angular-scheduler';
import { NSelect, NSlider } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-themed-calendar',
  imports: [NScheduler, NSelect, NSlider],
  template: `
    <div class="bar">
      <n-slider
        label="Hour"
        min="16"
        max="40"
        [value]="slot()"
        (valueChange)="slot.set($event)"
      />
      <n-slider
        label="Corners"
        min="0"
        max="16"
        [value]="radius()"
        (valueChange)="radius.set($event)"
      />
      <n-select
        size="sm"
        label="Density"
        [options]="densities"
        [value]="density()"
        (valueChange)="density.set($any($event))"
      />
    </div>
    <n-scheduler
      view="week"
      date="2027-01-13"
      timeZone="UTC"
      [views]="['week', 'month']"
      [weekdays]="[1, 2, 3, 4, 5]"
      [density]="density()"
      [style.--ns-slot-size.px]="slot()"
      [style.--ns-event-radius.px]="radius()"
      [events]="events"
    />
    <pre class="log" role="status">
--ns-slot-size: {{ slot() }}px; --ns-event-radius: {{ radius() }}px;</pre
    >
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemedCalendar {
  protected readonly slot = signal(28);
  protected readonly radius = signal(12);
  protected readonly density = signal<'comfortable' | 'compact'>('comfortable');
  protected readonly densities = ['comfortable', 'compact'].map((value) => ({
    value,
    label: value,
  }));

  protected readonly events: readonly NSchedulerEvent[] = [
    11, 12, 13, 14, 15,
  ].map((day, index) => ({
    id: `event-${day}`,
    title: ['Planning', 'Design review', 'Visit', 'Training', 'Demo'][index]!,
    color: ['primary', 'secondary', 'success', 'warning', '#e11d8f'][index]!,
    start: new Date(Date.UTC(2027, 0, day, 9 + (index % 3))),
    end: new Date(Date.UTC(2027, 0, day, 11 + (index % 3))),
  }));
}
