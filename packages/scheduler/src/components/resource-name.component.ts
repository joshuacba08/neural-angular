import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type { NSchedulerResourceRow } from '@neuralangular/angular-scheduler/core';

import type { NSchedulerResourceContext } from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { eventColor } from '../utils/event-color.js';

/** Name of a resource, with the button to hide or show what it has inside. */
@Component({
  selector: 'ns-resource-name',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { class: 'ns-resource' },
  template: `
    @if (row().group && row().id !== null) {
      <button
        type="button"
        class="ns-resource__toggle"
        [attr.aria-expanded]="!row().collapsed"
        [attr.aria-label]="
          row().collapsed ? t.expand(title()) : t.collapse(title())
        "
        [attr.tabindex]="tabbable() ? 0 : -1"
        (click)="store.toggleResource(row().id!)"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="m4 6 4 4.5L12 6" />
        </svg>
      </button>
    }
    @if (context(); as context) {
      @if (store.templates.resource(); as custom) {
        <ng-container
          [ngTemplateOutlet]="custom.template"
          [ngTemplateOutletContext]="context"
        />
      } @else {
        @if (row().resource?.color; as color) {
          <span
            class="ns-resource__color"
            [style.--ns-event]="css(color)"
          ></span>
        }
        <span class="ns-resource__title">{{ title() }}</span>
      }
    } @else {
      <span class="ns-resource__title">{{ title() }}</span>
    }
    @if (row().collapsed && count() > 0) {
      <span class="ns-resource__count">{{ t.eventCount(count()) }}</span>
    }
  `,
})
export class NSchedulerResourceName {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  protected readonly css = eventColor;

  readonly row = input.required<NSchedulerResourceRow>();
  /** Whether Tab reaches its button. */
  readonly tabbable = input(true);

  protected readonly title = computed(
    () =>
      this.row().resource?.title ??
      (this.store.resources().length > 0 ? this.t.noResource : this.t.events),
  );
  protected readonly count = computed(() =>
    this.store.countEvents(this.store.spansIn(this.row().id)),
  );
  protected readonly context = computed(
    (): NSchedulerResourceContext | null => {
      const { resource, group, collapsed } = this.row();
      return (
        resource && {
          $implicit: resource,
          view: this.store.view(),
          group,
          collapsed,
          eventCount: this.count(),
        }
      );
    },
  );
}
