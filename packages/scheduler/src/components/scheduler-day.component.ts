import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core';

import {
  NSchedulerViewBase,
  provideSchedulerView,
} from './scheduler-view.directive.js';
import { NSchedulerTimeGrid } from './time-grid.component.js';

/** Day view: the hours of one day, or of as many days as `dayCount` says. */
@Component({
  selector: 'n-scheduler-day',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerTimeGrid],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerDay))],
  template: `
    @if (store.view() === name) {
      <ns-time-grid [view]="name" />
    }
  `,
})
export class NSchedulerDay extends NSchedulerViewBase {
  /** Name of the view. */
  override readonly name = 'day';
}
