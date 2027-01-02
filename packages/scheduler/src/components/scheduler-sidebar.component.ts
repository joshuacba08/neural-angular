import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  inject,
} from '@angular/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { N_SCHEDULER_SIDEBAR } from '../tokens.js';
import { NSchedulerResourceFilter } from './resource-filter.component.js';
import { NSchedulerLegend } from './scheduler-legend.component.js';
import { NSchedulerNavigator } from './scheduler-navigator.component.js';

/**
 * A panel at the side with a small month, the categories and the resources.
 * What you put inside it goes first, such as a button to create an event. The
 * toolbar has the button that hides it.
 */
@Component({
  selector: 'n-scheduler-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerLegend, NSchedulerNavigator, NSchedulerResourceFilter],
  providers: [
    {
      provide: N_SCHEDULER_SIDEBAR,
      useExisting: forwardRef(() => NSchedulerSidebar),
    },
  ],
  host: {
    class: 'ns-sidebar',
    'data-slot': 'scheduler-sidebar',
    role: 'group',
    '[attr.aria-label]': 't.sidebar',
    '[attr.data-state]': 'store.sidebarState()',
    '(keydown.escape)': 'store.closeDrawer()',
  },
  template: `
    <ng-content />
    <n-scheduler-navigator />
    @if (store.categories().length > 0) {
      <section>
        <h3 class="ns-sidebar__title" aria-hidden="true">{{ t.categories }}</h3>
        <n-scheduler-legend layout="list" />
      </section>
    }
    @if (store.resources().length > 0) {
      <section role="group" [attr.aria-label]="t.resources">
        <h3 class="ns-sidebar__title" aria-hidden="true">{{ t.resources }}</h3>
        <ns-resource-filter />
      </section>
    }
  `,
})
export class NSchedulerSidebar {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
}
