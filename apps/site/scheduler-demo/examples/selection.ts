import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NScheduler,
  type NSchedulerRange,
  type NSchedulerSelectionMode,
} from '@neuralangular/angular-scheduler';
import { NSelect } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-selection-modes',
  imports: [JsonPipe, NScheduler, NSelect],
  template: `
    <div class="bar">
      <n-select
        size="sm"
        label="selectionMode"
        [options]="modes"
        [value]="mode()"
        (valueChange)="change($any($event))"
      />
      <p>Drag over the days, or press <kbd>Shift</kbd> and the arrow keys.</p>
    </div>
    <n-scheduler
      date="2027-01-13"
      timeZone="UTC"
      [views]="['month', 'week']"
      [selectionMode]="mode()"
      [(selection)]="selection"
    />
    <pre class="log" role="status">{{ selection() | json }}</pre>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectionModes {
  protected readonly mode = signal<NSchedulerSelectionMode>('range');
  protected readonly modes = ['range', 'multiple', 'single', 'none'].map(
    (value) => ({ value, label: value }),
  );
  protected readonly selection = signal<readonly NSchedulerRange[]>([
    { allDay: true, start: '2027-01-12', end: '2027-01-15' },
  ]);

  protected change(mode: NSchedulerSelectionMode): void {
    this.mode.set(mode);
    this.selection.set([]);
  }
}
