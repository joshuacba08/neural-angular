import {
  contentChild,
  computed,
  Directive,
  type ExistingProvider,
  inject,
  type Type,
} from '@angular/core';
import type { NSchedulerView } from '@neuralangular/angular-scheduler/core';

import {
  NSchedulerCellTemplate,
  NSchedulerCornerTemplate,
  NSchedulerDayHeaderTemplate,
  NSchedulerDayNumberTemplate,
  NSchedulerEmptyTemplate,
  NSchedulerEventTemplate,
  NSchedulerHourTemplate,
  NSchedulerMoreTemplate,
  NSchedulerSummaryTemplate,
  NSchedulerWeekdayTemplate,
} from '../directives/scheduler-templates.directive.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import {
  N_SCHEDULER_VIEW,
  type NSchedulerViewPart,
  type NSchedulerViewTemplates,
} from '../tokens.js';

/** What every view has: its name, and the templates that are only for it. */
@Directive({
  host: {
    class: 'ns-view',
    '[attr.hidden]': "store.view() === name ? null : ''",
  },
})
export abstract class NSchedulerViewBase implements NSchedulerViewPart {
  /** Name of the view. */
  abstract readonly name: NSchedulerView;
  protected readonly store = inject(NSchedulerStore);
  private readonly cell = contentChild(NSchedulerCellTemplate);
  private readonly corner = contentChild(NSchedulerCornerTemplate);
  private readonly dayHeader = contentChild(NSchedulerDayHeaderTemplate);
  private readonly dayNumber = contentChild(NSchedulerDayNumberTemplate);
  private readonly empty = contentChild(NSchedulerEmptyTemplate);
  private readonly event = contentChild(NSchedulerEventTemplate);
  private readonly hour = contentChild(NSchedulerHourTemplate);
  private readonly more = contentChild(NSchedulerMoreTemplate);
  private readonly summary = contentChild(NSchedulerSummaryTemplate);
  private readonly weekday = contentChild(NSchedulerWeekdayTemplate);

  /** @internal Its own templates, or the ones of the scheduler. */
  readonly templates: NSchedulerViewTemplates = {
    cell: computed(() => this.cell() ?? this.store.templates.cell()),
    corner: computed(() => this.corner() ?? this.store.templates.corner()),
    dayHeader: computed(
      () => this.dayHeader() ?? this.store.templates.dayHeader(),
    ),
    dayNumber: computed(
      () => this.dayNumber() ?? this.store.templates.dayNumber(),
    ),
    empty: computed(() => this.empty() ?? this.store.templates.empty()),
    event: computed(() => this.event() ?? this.store.templates.event()),
    hour: computed(() => this.hour() ?? this.store.templates.hour()),
    more: computed(() => this.more() ?? this.store.templates.more()),
    summary: computed(() => this.summary() ?? this.store.templates.summary()),
    weekday: computed(() => this.weekday() ?? this.store.templates.weekday()),
  };
}

/** Lets the scheduler and the parts of a view find it. */
export function provideSchedulerView(
  view: Type<NSchedulerViewBase>,
): ExistingProvider[] {
  return [
    { provide: N_SCHEDULER_VIEW, useExisting: view },
    { provide: NSchedulerViewBase, useExisting: view },
  ];
}
