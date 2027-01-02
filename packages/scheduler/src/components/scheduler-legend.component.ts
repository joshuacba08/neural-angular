import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { eventColor } from '../utils/event-color.js';

/** The categories with their colors. Each one hides or shows its events. */
@Component({
  selector: 'n-scheduler-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ns-legend',
    'data-slot': 'scheduler-legend',
    role: 'group',
    '[attr.data-layout]': 'layout()',
    '[attr.aria-label]': 't.categories',
  },
  template: `
    @for (category of store.categories(); track category.id) {
      <button
        type="button"
        class="ns-button ns-legend__item"
        [attr.aria-pressed]="store.isCategoryVisible(category.id)"
        [style.--ns-event]="color(category.color)"
        (click)="store.toggleCategory(category.id)"
      >
        {{ category.title }}
      </button>
    }
  `,
})
export class NSchedulerLegend {
  /** One next to the other, or one in each line. */
  readonly layout = input<'inline' | 'list'>('inline');
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  protected readonly color = eventColor;
}
