import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core';

import {
  NSchedulerViewBase,
  provideSchedulerView,
} from './scheduler-view.directive.js';
import { NSchedulerTimelineGrid } from './timeline-grid.component.js';

const TEMPLATE = `
  @if (store.view() === name) {
    <ns-timeline-grid [view]="name" />
  }
`;

/**
 * Timeline of a day, or of as many days as `timeline.days` says, with a row for
 * each resource.
 */
@Component({
  selector: 'n-scheduler-timeline-day',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerTimelineGrid],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerTimelineDay))],
  template: TEMPLATE,
})
export class NSchedulerTimelineDay extends NSchedulerViewBase {
  override readonly name = 'timeline-day';
}

/** Timeline of a week, with a row for each resource. */
@Component({
  selector: 'n-scheduler-timeline-week',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerTimelineGrid],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerTimelineWeek))],
  template: TEMPLATE,
})
export class NSchedulerTimelineWeek extends NSchedulerViewBase {
  override readonly name = 'timeline-week';
}

/** Timeline of a month, with a column for each day and a row for each resource. */
@Component({
  selector: 'n-scheduler-timeline-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerTimelineGrid],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerTimelineMonth))],
  template: TEMPLATE,
})
export class NSchedulerTimelineMonth extends NSchedulerViewBase {
  override readonly name = 'timeline-month';
}

/** Timeline of a year, with a narrow column for each day and a row for each resource. */
@Component({
  selector: 'n-scheduler-timeline-year',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerTimelineGrid],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerTimelineYear))],
  template: TEMPLATE,
})
export class NSchedulerTimelineYear extends NSchedulerViewBase {
  override readonly name = 'timeline-year';
}
