import { InjectionToken, type Signal } from '@angular/core';
import type { NSchedulerView } from '@neuralangular/angular-scheduler/core';

import type {
  NSchedulerCellTemplate,
  NSchedulerCornerTemplate,
  NSchedulerCreateTemplate,
  NSchedulerDayHeaderTemplate,
  NSchedulerDayNumberTemplate,
  NSchedulerDetailsTemplate,
  NSchedulerEmptyTemplate,
  NSchedulerEventTemplate,
  NSchedulerHourTemplate,
  NSchedulerMoreTemplate,
  NSchedulerResourceTemplate,
  NSchedulerSummaryTemplate,
  NSchedulerWeekdayTemplate,
} from './directives/scheduler-templates.directive.js';

/** A view inside the scheduler. The toolbar offers the ones that it finds. */
export interface NSchedulerViewPart {
  readonly name: NSchedulerView;
}

/** Finds the views that a scheduler has. */
export const N_SCHEDULER_VIEW = new InjectionToken<NSchedulerViewPart>(
  'N_SCHEDULER_VIEW',
);

/** Tells the scheduler that it has a panel at its side. */
export const N_SCHEDULER_SIDEBAR = new InjectionToken<unknown>(
  'N_SCHEDULER_SIDEBAR',
);

/** Templates that each view can have for itself. */
export interface NSchedulerViewTemplates {
  readonly cell: Signal<NSchedulerCellTemplate | undefined>;
  readonly corner: Signal<NSchedulerCornerTemplate | undefined>;
  readonly dayHeader: Signal<NSchedulerDayHeaderTemplate | undefined>;
  readonly dayNumber: Signal<NSchedulerDayNumberTemplate | undefined>;
  readonly empty: Signal<NSchedulerEmptyTemplate | undefined>;
  readonly event: Signal<NSchedulerEventTemplate | undefined>;
  readonly hour: Signal<NSchedulerHourTemplate | undefined>;
  readonly more: Signal<NSchedulerMoreTemplate | undefined>;
  readonly summary: Signal<NSchedulerSummaryTemplate | undefined>;
  readonly weekday: Signal<NSchedulerWeekdayTemplate | undefined>;
}

/** Templates of a scheduler. */
export interface NSchedulerTemplates extends NSchedulerViewTemplates {
  readonly create: Signal<NSchedulerCreateTemplate | undefined>;
  readonly details: Signal<NSchedulerDetailsTemplate | undefined>;
  readonly resource: Signal<NSchedulerResourceTemplate | undefined>;
}
