import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { resourceRows } from '@neuralangular/angular-scheduler/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { eventColor } from '../utils/event-color.js';

/** List to choose which resources the scheduler shows. */
@Component({
  selector: 'ns-resource-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ns-filter' },
  template: `
    @for (option of options(); track option.id) {
      <label class="ns-filter__option" [style.--ns-depth]="option.depth">
        <input
          type="checkbox"
          [checked]="option.checked"
          [indeterminate]="option.partial"
          [disabled]="option.last"
          (change)="toggle(option)"
        />
        @if (option.color) {
          <span
            class="ns-resource__color"
            [style.--ns-event]="option.color"
          ></span>
        }
        {{ option.title }}
      </label>
    }
    <button
      type="button"
      class="ns-button ns-button--outline"
      [disabled]="store.visibleResources() === null"
      (click)="store.setVisibleResources(null)"
    >
      {{ t.showAllResources }}
    </button>
  `,
})
export class NSchedulerResourceFilter {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();

  private readonly all = computed(() =>
    resourceRows(this.store.resources(), { visible: null, collapsed: [] }),
  );
  private readonly shown = computed(
    () =>
      new Set(this.store.visibleResources() ?? this.all().map(({ id }) => id!)),
  );
  protected readonly options = computed(() => {
    const shown = this.shown();
    return this.all().map(({ id, resource, depth, members }) => {
      const count = members.filter((member) => shown.has(member)).length;
      return {
        id,
        depth,
        members,
        title: resource!.title,
        color: resource!.color && eventColor(resource!.color),
        checked: count === members.length,
        partial: count > 0 && count < members.length,
        // There is always something to see.
        last: count === members.length && count === shown.size,
      };
    });
  });

  /** A group goes with everything that it has. */
  protected toggle({
    members,
    checked,
  }: {
    members: readonly string[];
    checked: boolean;
  }): void {
    const shown = new Set(this.shown());
    for (const id of members) {
      if (checked) shown.delete(id);
      else shown.add(id);
    }
    const ids = this.all().flatMap(({ id }) => (shown.has(id!) ? [id!] : []));
    this.store.setVisibleResources(
      ids.length === this.all().length ? null : ids,
    );
  }
}
