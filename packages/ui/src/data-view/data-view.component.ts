import {
  booleanAttribute,
  Component,
  computed,
  ContentChild,
  inject,
  input,
  LOCALE_ID,
  model,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { matchesQuery } from '../forms/option-groups.js';
import { NIcon } from '../icon/icon.component.js';
import { NPaginator } from '../paginator/paginator.component.js';
import { compareValues } from '../table/compare-values.js';
import { NGridItem, NListItem } from './data-view-item.directive.js';

export interface NDataViewSortOption {
  label: string;
  field: string;
  order?: 'asc' | 'desc';
}

/** Searches the values of an item, and of the objects inside it. */
function matchesItem(value: unknown, query: string, depth = 0): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === 'object' && !(value instanceof Date)) {
    return (
      depth < 5 &&
      Object.values(value).some((inner) => matchesItem(inner, query, depth + 1))
    );
  }
  return matchesQuery(String(value), query);
}

/**
 * Shows a collection as a grid or list, with optional filter, sorting and
 * pagination.
 */
@Component({
  selector: 'n-data-view',
  standalone: true,
  imports: [CommonModule, NIcon, NPaginator],
  template: `
    <div class="n-data-view-shell">
      @if (showToolbar()) {
        <div class="n-dv-toolbar">
          <div class="n-dv-toolbar__left">
            @if (filter()) {
              <div class="n-dv-search">
                <n-icon name="search" size="xs" class="n-dv-search__ico" aria-hidden="true" />
                <input
                  #searchInput
                  type="text"
                  class="n-dv-search__input"
                  [value]="filterQuery()"
                  [placeholder]="filterPlaceholder()"
                  [attr.aria-label]="t.filterItems"
                  (input)="onFilterInput(searchInput.value)"
                />
              </div>
            }

            @if (sortOptions().length > 0) {
              <select
                class="n-dv-sort"
                [attr.aria-label]="t.sortItems"
                (change)="onSortChange($event)"
              >
                <option value="">{{ t.sortBy }}</option>
                @for (opt of sortOptions(); track opt.label; let idx = $index) {
                  <option [value]="idx">{{ opt.label }}</option>
                }
              </select>
            }
          </div>

          <div class="n-dv-toolbar__right">
            <span class="n-dv-count" role="status">{{ t.itemCount(filteredData().length) }}</span>
            <div class="n-dv-switcher" role="group" [attr.aria-label]="t.layoutMode">
              <button
                type="button"
                class="n-dv-sw-btn"
                [class.is-active]="layout() === 'grid'"
                [attr.aria-label]="t.gridLayout"
                [attr.aria-pressed]="layout() === 'grid'"
                (click)="layout.set('grid')"
              >
                <n-icon name="box" size="xs" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="n-dv-sw-btn"
                [class.is-active]="layout() === 'list'"
                [attr.aria-label]="t.listLayout"
                [attr.aria-pressed]="layout() === 'list'"
                (click)="layout.set('list')"
              >
                <n-icon name="file-text" size="xs" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      }

      @if (loading()) {
        <div
          class="n-data-view"
          aria-busy="true"
          [class.n-data-view--grid]="layout() === 'grid'"
          [class.n-data-view--list]="layout() === 'list'"
        >
          @for (n of skeletonSlots(); track n) {
            <div class="n-dv-skeleton"></div>
          }
        </div>
      } @else if (pagedData().length === 0) {
        <div class="n-dv-empty">{{ emptyMessage() }}</div>
      } @else {
        <div
          class="n-data-view"
          [class.n-data-view--grid]="layout() === 'grid'"
          [class.n-data-view--list]="layout() === 'list'"
        >
          @if (layout() === 'grid' && gridItemTemplate) {
            @for (item of pagedData(); track trackByFn(item)) {
              <ng-container
                *ngTemplateOutlet="gridItemTemplate.templateRef; context: { $implicit: item }"
              ></ng-container>
            }
          } @else if (layout() === 'list' && listItemTemplate) {
            @for (item of pagedData(); track trackByFn(item)) {
              <ng-container
                *ngTemplateOutlet="listItemTemplate.templateRef; context: { $implicit: item }"
              ></ng-container>
            }
          }
        </div>
      }

      @if (paginator() && filteredData().length > rows()) {
        <div class="n-dv-paginator">
          <n-paginator
            [totalRecords]="filteredData().length"
            [(rows)]="rows"
            [(first)]="first"
            [compact]="true"
          />
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-data-view-shell {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
      }

      .n-dv-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--n-radius-md);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
      }

      .n-dv-toolbar__left,
      .n-dv-toolbar__right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .n-dv-search {
        position: relative;
      }

      .n-dv-search__ico {
        position: absolute;
        inset-inline-start: 9px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .n-dv-search__input,
      .n-dv-sort {
        height: 32px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-field-border);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: 12.5px;
        outline: none;
        box-sizing: border-box;
      }

      .n-dv-search__input:focus,
      .n-dv-sort:focus {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-dv-sw-btn:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 1px;
      }

      .n-dv-search__input {
        width: 196px;
        padding: 0;
        padding-inline: 28px 10px;
      }

      .n-dv-sort {
        padding: 0 10px;
      }

      .n-dv-count {
        font-family: var(--n-font-mono);
        font-size: 11px;
        color: var(--n-text-3);
      }

      .n-dv-switcher {
        display: inline-flex;
        padding: 2px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-1);
      }

      .n-dv-sw-btn {
        width: 28px;
        height: 26px;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--n-text-3);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-dv-sw-btn.is-active {
        background: color-mix(in srgb, var(--n-color-secondary) 22%, transparent);
        color: var(--n-color-primary-bright);
      }

      .n-dv-skeleton {
        height: 84px;
        border-radius: var(--n-radius-md);
        background: var(--n-surface-2);
        border: 1px solid var(--n-border-0);
      }

      .n-dv-empty {
        padding: 28px 16px;
        text-align: center;
        font-size: 13px;
        color: var(--n-text-3);
        border-radius: var(--n-radius-md);
        border: 1px dashed var(--n-border-1);
      }

      .n-data-view {
        width: 100%;
        box-sizing: border-box;
      }

      .n-data-view--grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
        gap: 10px;
      }

      .n-data-view--list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      /* Card styling utilities that consumers can use inside grid/list items */
      :host ::ng-deep .n-dv-card {
        padding: 14px;
        border-radius: var(--n-radius-lg, 12px);
        border: 1px solid transparent;
        box-sizing: border-box;
        transition: transform var(--n-transition-fast, 120ms), box-shadow var(--n-transition-fast, 120ms);
      }

      :host ::ng-deep .n-dv-card--default {
        background: linear-gradient(var(--n-surface-2, #0f0f1c), var(--n-surface-2, #0f0f1c)) padding-box,
                    var(--n-gradient-border-primary, linear-gradient(135deg, #1e1e38, #2a2a4e)) border-box;
      }

      :host ::ng-deep .n-dv-card--active {
        background: linear-gradient(var(--n-surface-2, #0f0f1c), var(--n-surface-2, #0f0f1c)) padding-box,
                    var(--n-gradient-border, linear-gradient(135deg, #4285f4, #7b5cf6)) border-box;
        box-shadow: var(--n-glow-gradient-sm, 0 0 12px rgba(66, 133, 244, 0.15));
      }

      :host ::ng-deep .n-dv-card--muted {
        background: linear-gradient(var(--n-surface-2, #0f0f1c), var(--n-surface-2, #0f0f1c)) padding-box,
                    var(--n-gradient-border-primary, linear-gradient(135deg, #1e1e38, #2a2a4e)) border-box;
        opacity: 0.6;
      }

      :host ::ng-deep .n-dv-list-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border-radius: var(--n-radius-md, 8px);
        border: 1px solid transparent;
        box-sizing: border-box;
        transition: transform var(--n-transition-fast, 120ms), box-shadow var(--n-transition-fast, 120ms);
      }

      :host ::ng-deep .n-dv-list-item--default {
        background: linear-gradient(var(--n-surface-1, #0a0a14), var(--n-surface-1, #0a0a14)) padding-box,
                    var(--n-gradient-border-primary, linear-gradient(135deg, #1e1e38, #2a2a4e)) border-box;
      }

      :host ::ng-deep .n-dv-list-item--active {
        background: linear-gradient(var(--n-surface-1, #0a0a14), var(--n-surface-1, #0a0a14)) padding-box,
                    var(--n-gradient-border, linear-gradient(135deg, #4285f4, #7b5cf6)) border-box;
        box-shadow: var(--n-glow-gradient-sm, 0 0 12px rgba(66, 133, 244, 0.15));
      }

      :host ::ng-deep .n-dv-list-item--muted {
        background: linear-gradient(var(--n-surface-1, #0a0a14), var(--n-surface-1, #0a0a14)) padding-box,
                    var(--n-border-0, rgba(255, 255, 255, 0.04)) border-box;
        opacity: 0.6;
      }
    `,
  ],
})
export class NDataView {
  protected readonly t = injectNeuralMessages();
  /** Collection items to display. */
  readonly data = input<ReadonlyArray<any>>([]);
  /** Active visual display layout template. */
  readonly layout = model<'grid' | 'list'>('grid');
  /** Property that identifies each item. */
  readonly dataKey = input<string>('id');
  /** Renders integrated filter, sort, count, and grid/list switcher bar. */
  readonly showToolbar = input(false, { transform: booleanAttribute });
  /** Shows the filter field in the toolbar. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Properties that the filter searches. */
  readonly filterFields = input<readonly string[]>([]);
  /** Text shown in the empty filter field. */
  readonly filterPlaceholder = input(this.t.filterItemsPlaceholder);
  /** Declarative client-side sort presets. */
  readonly sortOptions = input<readonly NDataViewSortOption[]>([]);
  /** Splits the items into pages. */
  readonly paginator = input(false, { transform: booleanAttribute });
  /** Items per page. */
  readonly rows = model(6);
  /** Index of the first item on the current page. */
  readonly first = model(0);
  /** Renders layout-matched skeleton cards. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text shown when no item matches. */
  readonly emptyMessage = input(this.t.noMatchingItems);

  @ContentChild(NGridItem) gridItemTemplate?: NGridItem;
  @ContentChild(NListItem) listItemTemplate?: NListItem;

  private readonly collator = new Intl.Collator(inject(LOCALE_ID), {
    numeric: true,
  });
  protected readonly filterQuery = signal('');
  protected readonly activeSort = signal<NDataViewSortOption | null>(null);
  protected readonly skeletonSlots = computed(() =>
    Array.from({ length: Math.min(6, Math.max(3, this.rows())) }, (_, i) => i),
  );

  protected readonly filteredData = computed(() => {
    let list = [...this.data()];
    const q = this.filterQuery().trim();
    if (q) {
      const fields = this.filterFields();
      list = list.filter((item) => {
        if (fields.length > 0 && item && typeof item === 'object') {
          return fields.some((f) => matchesItem(item[f], q));
        }
        return matchesItem(item, q);
      });
    }
    const sort = this.activeSort();
    if (sort) {
      list.sort((a, b) =>
        compareValues(
          a?.[sort.field],
          b?.[sort.field],
          sort.order ?? 'asc',
          this.collator,
        ),
      );
    }
    return list;
  });

  protected readonly pagedData = computed(() => {
    const list = this.filteredData();
    if (!this.paginator()) return list;
    // The items can get fewer than the position of the page.
    const lastPage = Math.max(0, Math.ceil(list.length / this.rows()) - 1);
    const start = Math.min(this.first(), lastPage * this.rows());
    return list.slice(start, start + this.rows());
  });

  protected onFilterInput(val: string): void {
    this.filterQuery.set(val);
    this.first.set(0);
  }

  protected onSortChange(event: Event): void {
    const raw = (event.target as HTMLSelectElement).value;
    if (raw === '') {
      this.activeSort.set(null);
      return;
    }
    const opt = this.sortOptions()[Number(raw)] ?? null;
    this.activeSort.set(opt);
    this.first.set(0);
  }

  trackByFn(item: any): any {
    return item[this.dataKey()] ?? item;
  }
}
