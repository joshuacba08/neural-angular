import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import type { NSchedulerView } from '@neuralangular/angular-scheduler/core';

import { NSchedulerStore } from '../store/scheduler.store.js';
import { NSchedulerPanelLayer } from './panel.component.js';
import { NSchedulerAgenda } from './scheduler-agenda.component.js';
import { NSchedulerBase } from './scheduler-base.directive.js';
import { NSchedulerDay } from './scheduler-day.component.js';
import { NSchedulerLegend } from './scheduler-legend.component.js';
import { NSchedulerMonth } from './scheduler-month.component.js';
import { NSchedulerSidebar } from './scheduler-sidebar.component.js';
import { NSchedulerSelection } from './scheduler-selection.component.js';
import {
  NSchedulerTimelineDay,
  NSchedulerTimelineMonth,
  NSchedulerTimelineWeek,
  NSchedulerTimelineYear,
} from './scheduler-timeline.component.js';
import { NSchedulerToolbar } from './scheduler-toolbar.component.js';
import { NSchedulerWeek } from './scheduler-week.component.js';
import { NSchedulerYear } from './scheduler-year.component.js';

/**
 * A complete scheduler with its toolbar and its views. To choose the parts, use
 * `<n-scheduler-root>`.
 */
@Component({
  selector: 'n-scheduler',
  exportAs: 'nScheduler',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NSchedulerAgenda,
    NSchedulerDay,
    NSchedulerLegend,
    NSchedulerMonth,
    NSchedulerPanelLayer,
    NSchedulerSelection,
    NSchedulerSidebar,
    NSchedulerTimelineDay,
    NSchedulerTimelineMonth,
    NSchedulerTimelineWeek,
    NSchedulerTimelineYear,
    NSchedulerToolbar,
    NSchedulerWeek,
    NSchedulerYear,
  ],
  providers: [NSchedulerStore],
  template: `
    <n-scheduler-toolbar />
    @if (sidebar()) {
      <n-scheduler-sidebar />
    } @else if (categories().length > 0) {
      <n-scheduler-legend />
    }
    @switch (view()) {
      @case ('month') {
        <n-scheduler-month />
      }
      @case ('week') {
        <n-scheduler-week />
      }
      @case ('day') {
        <n-scheduler-day />
      }
      @case ('agenda') {
        <n-scheduler-agenda />
      }
      @case ('timeline-day') {
        <n-scheduler-timeline-day />
      }
      @case ('timeline-week') {
        <n-scheduler-timeline-week />
      }
      @case ('timeline-month') {
        <n-scheduler-timeline-month />
      }
      @case ('year') {
        <n-scheduler-year />
      }
      @case ('timeline-year') {
        <n-scheduler-timeline-year />
      }
    }
    <!-- At the end, so the events do not move under the mouse. -->
    <n-scheduler-selection />
    <ns-panel />
  `,
})
export class NScheduler<TData = unknown> extends NSchedulerBase<TData> {
  /** Views that people can choose, in order. Add the year and the timelines that you need. */
  readonly views = input<readonly NSchedulerView[]>([
    'month',
    'week',
    'day',
    'agenda',
  ]);

  /**
   * Shows a panel at the side with a small month, the categories and the
   * resources. People can hide it.
   */
  readonly sidebar = input(false, { transform: booleanAttribute });

  /** @internal */
  protected override readonly hasSidebar = this.sidebar;
  /** @internal */
  protected override readonly viewParts = computed(() =>
    this.views().map((name) => ({ name })),
  );
}
