import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';

/** What a menu to choose one of several does not use. */
const CHOICE = { danger: false, shortcut: '' };

/**
 * Previous, next, today, the title and the views. Put your own buttons inside
 * it, or write another toolbar with `injectNScheduler()`.
 */
@Component({
  selector: 'n-scheduler-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    class: 'ns-toolbar',
    'data-slot': 'scheduler-toolbar',
    role: 'group',
    '[attr.aria-label]': 't.toolbar',
  },
  template: `
    <div class="ns-toolbar__nav">
      @if (store.hasSidebar()) {
        <button
          type="button"
          class="ns-button ns-button--icon"
          [attr.aria-label]="t.sidebar"
          [attr.aria-expanded]="store.sidebarOpen()"
          (click)="store.toggleSidebar()"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
            <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
          </svg>
        </button>
      }
      <button
        type="button"
        class="ns-button ns-button--outline"
        (click)="store.goToToday()"
      >
        {{ t.today }}
      </button>
      <button
        type="button"
        class="ns-button ns-button--icon"
        [attr.aria-label]="t.previous[store.view()]"
        (click)="store.previous()"
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M10 3.5 5.5 8l4.5 4.5" />
        </svg>
      </button>
      <button
        type="button"
        class="ns-button ns-button--icon"
        [attr.aria-label]="t.next[store.view()]"
        (click)="store.next()"
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M6 3.5 10.5 8 6 12.5" />
        </svg>
      </button>
    </div>
    <h2 class="ns-toolbar__title" aria-live="polite">{{ store.title() }}</h2>
    <div class="ns-toolbar__end">
      <ng-content />
      @if (store.searchable()) {
        <button
          #search
          type="button"
          class="ns-button ns-button--icon"
          data-ns-dropdown
          data-ns-search
          aria-haspopup="dialog"
          aria-keyshortcuts="/"
          [attr.aria-label]="t.search"
          [attr.aria-expanded]="store.panel()?.origin === search"
          (click)="store.openSearch(search)"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
            <path
              d="M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM10.3 10.3l3.2 3.2"
            />
          </svg>
        </button>
      }
      @if (store.picksResource()) {
        <button
          #picker
          type="button"
          class="ns-button ns-button--outline ns-dropdown"
          data-ns-dropdown
          aria-haspopup="menu"
          [attr.aria-expanded]="store.panel()?.origin === picker"
          [attr.aria-label]="t.resources + ': ' + resourceName()"
          (click)="store.toggleMenu(picker, t.resources, resourceItems())"
        >
          <span class="ns-dropdown__text">{{ resourceName() }}</span>
          <ng-container [ngTemplateOutlet]="arrow" />
        </button>
      }
      @if (store.resources().length > 0 && !store.hasSidebar()) {
        <button
          #filter
          type="button"
          class="ns-button ns-button--outline ns-dropdown"
          data-ns-dropdown
          aria-haspopup="dialog"
          [attr.aria-expanded]="store.panel()?.origin === filter"
          (click)="store.openResourceFilter(filter)"
        >
          {{ t.resources }}
          @if (store.visibleResources(); as shown) {
            <span class="ns-badge">{{ shown.length }}</span>
          }
          <ng-container [ngTemplateOutlet]="arrow" />
        </button>
      }
      @if (views().length > 1) {
        <div
          class="ns-views"
          [attr.data-many]="asMenu() ? '' : null"
          role="group"
          [attr.aria-label]="t.viewSelector"
        >
          @for (view of views(); track view) {
            <button
              type="button"
              class="ns-button"
              [attr.aria-pressed]="store.view() === view"
              (click)="store.setView(view)"
            >
              {{ t.views[view] }}
            </button>
          }
        </div>
        <button
          #selector
          type="button"
          class="ns-button ns-button--outline ns-dropdown ns-views-menu"
          data-ns-dropdown
          aria-haspopup="menu"
          [attr.aria-expanded]="store.panel()?.origin === selector"
          [attr.aria-label]="t.viewSelector + ': ' + t.views[store.view()]"
          (click)="store.toggleMenu(selector, t.viewSelector, viewItems())"
        >
          <span class="ns-dropdown__text">{{ t.views[store.view()] }}</span>
          <ng-container [ngTemplateOutlet]="arrow" />
        </button>
      }
    </div>
    <ng-template #arrow>
      <svg
        class="ns-dropdown__arrow"
        viewBox="0 0 16 16"
        width="14"
        height="14"
        aria-hidden="true"
      >
        <path d="m4 6 4 4 4-4" />
      </svg>
    </ng-template>
  `,
})
export class NSchedulerToolbar {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  /**
   * How people change the view: with a button for each one (`buttons`), or with
   * a menu. By default, more than five views go in a menu. The buttons also do
   * it where they do not fit.
   */
  readonly viewSelector = input<'auto' | 'buttons' | 'menu'>('auto');
  protected readonly asMenu = computed(
    () =>
      this.viewSelector() === 'menu' ||
      (this.viewSelector() === 'auto' && this.views().length > 5),
  );
  protected readonly views = computed(() => this.store.views());

  protected readonly viewItems = computed(() =>
    this.views().map((view) => ({
      ...CHOICE,
      id: view,
      title: this.t.views[view],
      checked: this.store.view() === view,
      run: () => this.store.setView(view),
    })),
  );

  protected readonly resourceItems = computed(() =>
    this.store.columnRows().map(({ id, resource }) => ({
      ...CHOICE,
      id: id ?? '',
      title: resource?.title ?? this.t.noResource,
      checked: this.store.activeResource() === id,
      run: () => this.store.pickResource(id),
    })),
  );
  protected readonly resourceName = computed(
    () => this.resourceItems().find(({ checked }) => checked)?.title ?? '',
  );
}
