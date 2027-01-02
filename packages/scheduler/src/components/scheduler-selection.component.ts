import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import {
  type NSchedulerItem,
  NSchedulerStore,
} from '../store/scheduler.store.js';

/**
 * How many events are selected, and what people can do with them. It only takes
 * space when there is one.
 */
@Component({
  selector: 'n-scheduler-selection',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (events().length > 0) {
      <div
        class="ns-selection"
        data-slot="scheduler-selection"
        role="group"
        [attr.aria-label]="t.eventsSelected(events().length)"
      >
        <span class="ns-selection__count">{{
          t.eventsSelected(events().length)
        }}</span>
        @for (item of items(); track item.id) {
          <button
            #button
            type="button"
            class="ns-button ns-button--outline"
            [attr.data-danger]="item.danger ? '' : null"
            (click)="run(item, button)"
          >
            {{ item.title }}
          </button>
        }
        <button type="button" class="ns-button" (click)="clear()">
          {{ t.clearSelectedEvents }}
        </button>
      </div>
    }
  `,
})
export class NSchedulerSelection {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  protected readonly events = computed(() => this.store.selectedEvents());
  protected readonly items = computed(() =>
    this.store.actionItems(this.events()),
  );

  protected run(item: NSchedulerItem, button: HTMLElement): void {
    item.run(button);
    // The button goes away with the events.
    if (this.events().length === 0) this.store.focusCell(this.store.cursor());
  }

  protected clear(): void {
    this.store.clearSelectedEvents();
    this.store.focusCell(this.store.cursor());
  }
}
