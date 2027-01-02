import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
} from '@angular/core';

import { NSchedulerStore } from '../store/scheduler.store.js';
import { N_SCHEDULER_SIDEBAR, N_SCHEDULER_VIEW } from '../tokens.js';
import { NSchedulerPanelLayer } from './panel.component.js';
import { NSchedulerBase } from './scheduler-base.directive.js';

/**
 * A scheduler that you compose: put the toolbar and the views that you need
 * inside it. Your app only downloads those views.
 */
@Component({
  selector: 'n-scheduler-root',
  exportAs: 'nSchedulerRoot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NSchedulerPanelLayer],
  providers: [NSchedulerStore],
  template: `
    <ng-content />
    <ns-panel />
  `,
})
export class NSchedulerRoot<TData = unknown> extends NSchedulerBase<TData> {
  /** @internal */
  protected override readonly viewParts = contentChildren(N_SCHEDULER_VIEW, {
    descendants: true,
  });
  private readonly sidebar = contentChild(N_SCHEDULER_SIDEBAR);
  /** @internal */
  protected override readonly hasSidebar = computed(
    () => this.sidebar() !== undefined,
  );
}
