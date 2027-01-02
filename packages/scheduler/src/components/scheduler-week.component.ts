import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core';

import {
  NSchedulerViewBase,
  provideSchedulerView,
} from './scheduler-view.directive.js';
import { NSchedulerTimeGrid } from './time-grid.component.js';

/** Week view: seven days with their hours, or only the weekdays that you choose. */
@Component({
  selector: 'n-scheduler-week',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerTimeGrid],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerWeek))],
  template: `
    @if (store.view() === name) {
      <ns-time-grid [view]="name" />
    }
  `,
})
export class NSchedulerWeek extends NSchedulerViewBase {
  /** Name of the view. */
  override readonly name = 'week';
}
