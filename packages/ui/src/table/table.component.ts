import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ContentChildren,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  QueryList,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { matchesQuery } from '../forms/option-groups.js';
import { NEmptyState } from '../empty-state/empty-state.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NSkeleton } from '../skeleton/skeleton.component.js';
import { isInnerControl } from '../overlay/interactive-target.js';
import { compareValues } from './compare-values.js';
import { toCsv } from './to-csv.js';
import type { NTableColumn, NTableDensity, NTableVariant, NTableSortEvent } from './table.types.js';

type NTableSelection<T> = T | T[] | null;

/** Rows rendered before the size of the viewport is known, as on the server. */
const INITIAL_VIRTUAL_ROWS = 20;
/** Extra rows rendered above and below the viewport. */
const VIRTUAL_OVERSCAN = 6;

export interface NTemplateContext<T> {
  $implicit: any;
  row: T;
}

/**
 * Names an `ng-template` so that its parent component can render it, such as a
 * cell of `n-table`.
 */
@Directive({
  selector: '[nTemplate]',
  standalone: true,
})
export class NTemplate<T = any> {
  /** Name of the template. */
  readonly name = input.required<string>({ alias: 'nTemplate' });
  /** Rows of the table. Only used to infer the type of `let-row="row"`. */
  readonly nTemplateOf = input<ReadonlyArray<T>>();
  /** The template itself. */
  readonly templateRef = inject<TemplateRef<any>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _directive: NTemplate<T>,
    _context: unknown,
  ): _context is NTemplateContext<T> {
    return true;
  }
}

/**
 * Data table with sorting, filtering, selection, expandable rows and
 * pagination. Works with Angular forms.
 */
@Component({
  selector: 'n-table',
  standalone: true,
  imports: [CommonModule, NEmptyState, NIcon, NSkeleton],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NTable),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div
      class="n-table"
      [class.n-table--compact]="density() === 'compact'"
      [class.n-table--bordered]="variant() === 'bordered'"
      [class.n-table--surface]="variant() === 'surface'"
      [class.n-table--sticky]="stickyHeader()"
      [class.n-table--loading]="loading()"
      [class.n-table--selectable]="selectionMode() && !selectionDisabled()"
    >
      @if (globalFilter()) {
        <div class="n-table__toolbar">
          <div class="n-table__search">
            <n-icon name="search" size="xs" class="n-table__search-ico" aria-hidden="true" />
            <input
              #globalFilterInput
              type="text"
              class="n-table__search-input"
              [value]="filterQuery()"
              [placeholder]="filterPlaceholder()"
              [attr.aria-label]="t.filterTableRows"
              (input)="onGlobalFilterInput(globalFilterInput.value)"
            />
          </div>
          <span class="n-table__toolbar-count" role="status">
            {{ filteredData().length }} {{ paginatorLabel() }}
            @if (selectionMode() === 'multiple' && selectedKeys().size) {
              · {{ t.selectedCount(selectedKeys().size) }}
            }
          </span>
        </div>
      }
      @if (loading()) {
        <span class="n-table__loader" role="progressbar" [attr.aria-label]="t.loading"></span>
      }
      @if (columns().length && (data().length || loading())) {
        <div
          #viewport
          class="n-table__scroll"
          [class.n-table__scroll--virtual]="virtualized()"
          [style.max-height]="scrollHeight() || null"
          [attr.tabindex]="scrollHeight() ? 0 : null"
          [attr.role]="scrollHeight() && ariaLabel() ? 'region' : null"
          [attr.aria-label]="scrollHeight() && ariaLabel() ? ariaLabel() : null"
          (scroll)="onScroll(viewport)"
        >
          <table
            [attr.aria-label]="ariaLabel() || null"
            [attr.aria-busy]="loading() || null"
            [attr.aria-rowcount]="virtualized() ? processedData().length + 1 : null"
          >
            <thead>
              <tr [attr.aria-rowindex]="virtualized() ? 1 : null">
                @if (expandable()) {
                  <th scope="col" style="width: 38px;"></th>
                }
                @if (selectionMode()) {
                  <th scope="col" style="width: 44px; padding-inline-start: 16px;">
                    @if (selectionMode() === 'multiple') {
                      <input
                        type="checkbox"
                        class="n-table__checkbox"
                        [attr.aria-label]="t.selectAllRows"
                        [checked]="allSelected()"
                        [indeterminate]="someSelected()"
                        [disabled]="selectionDisabled()"
                        (change)="toggleAllRows($event)"
                      />
                    }
                  </th>
                }
                @for (column of columns(); track column.key) {
                  <th
                    scope="col"
                    [style.width]="column.width ?? null"
                    [class.n-table__cell--center]="column.align === 'center'"
                    [class.n-table__cell--end]="column.align === 'end'"
                    [class.n-table__header--sortable]="isColumnSortable(column)"
                    [attr.aria-sort]="
                      sortField() === column.key
                        ? (sortOrder() === 'asc' ? 'ascending' : 'descending')
                        : null
                    "
                    (click)="onHeaderClick(column)"
                  >
                    <div class="n-table__header-content">
                      @if (isColumnSortable(column) && column.label) {
                        <!-- The click reaches the header cell, which sorts the column. -->
                        <button type="button" class="n-table__sort-btn">{{ column.label }}</button>
                      } @else {
                        <span>{{ column.label }}</span>
                      }
                      @if (isColumnSortable(column)) {
                        <span class="n-table__sort-icon">
                          @if (sortField() === column.key) {
                            @if (sortOrder() === 'asc') {
                              <n-icon name="arrow-up" size="xs" style="width: 12px; height: 12px;" />
                            } @else {
                              <n-icon name="arrow-down" size="xs" style="width: 12px; height: 12px;" />
                            }
                          } @else {
                            <n-icon name="arrow-up-down" size="xs" style="width: 12px; height: 12px; opacity: 0.35;" />
                          }
                        </span>
                      }
                    </div>
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @if (spaceBefore() > 0) {
                <tr class="n-table__spacer" aria-hidden="true">
                  <td [attr.colspan]="columnCount()" [style.height.px]="spaceBefore()"></td>
                </tr>
              }
              @for (row of renderedRows(); track rowKey(row); let index = $index) {
                <tr
                  [class.sel]="isRowSelected(row)"
                  [style.height.px]="virtualized() ? virtualRowHeight() : null"
                  [attr.aria-rowindex]="virtualized() ? range().start + index + 2 : null"
                  (click)="onRowClick(row, $event)"
                >
                  @if (expandable()) {
                    <td style="width: 38px; text-align: center;">
                      <button
                        type="button"
                        class="n-table__expand-btn"
                        [class.is-open]="isRowExpanded(row)"
                        [attr.aria-expanded]="isRowExpanded(row)"
                        [attr.aria-label]="t.toggleRowDetails"
                        (click)="toggleRowExpand(row, $event)"
                      >
                        <n-icon name="chevron-right" size="xs" aria-hidden="true" />
                      </button>
                    </td>
                  }
                  @if (selectionMode()) {
                    <td style="padding-inline-start: 16px; width: 44px;">
                      <input
                        type="checkbox"
                        class="n-table__checkbox"
                        [attr.aria-label]="t.selectRow(rowLabel(row))"
                        [checked]="isRowSelected(row)"
                        [disabled]="selectionDisabled()"
                        (click)="$event.stopPropagation()"
                        (change)="toggleRowSelection(row, $event)"
                      />
                    </td>
                  }
                  @for (column of columns(); track column.key) {
                    <td
                      [class.n-table__cell--center]="column.align === 'center'"
                      [class.n-table__cell--end]="column.align === 'end'"
                    >
                      @if (getCellTemplate(column.key)) {
                        <ng-container *ngTemplateOutlet="getCellTemplate(column.key)!; context: { $implicit: fieldValue(row, column.key), row: row }"></ng-container>
                      } @else {
                        {{ cellValue(row, column) }}
                      }
                    </td>
                  }
                </tr>
                @if (expandable() && isRowExpanded(row) && getCellTemplate('expansion')) {
                  <tr class="n-table__expansion-row">
                    <td [attr.colspan]="columnCount()">
                      <ng-container *ngTemplateOutlet="getCellTemplate('expansion')!; context: { $implicit: row, row: row }"></ng-container>
                    </td>
                  </tr>
                }
              }
              @if (loading() && !data().length) {
                @for (row of skeletonRows(); track row) {
                  <tr class="n-table__skeleton-row" aria-hidden="true">
                    @for (cell of skeletonCells(); track cell) {
                      <td><n-skeleton shape="text" [width]="cell % 2 ? '45%' : '70%'" /></td>
                    }
                  </tr>
                }
              } @else if (processedData().length === 0) {
                <tr>
                  <td class="n-table__no-match" [attr.colspan]="columnCount()">
                    {{ t.noMatchingRows }}
                  </td>
                </tr>
              }
              @if (spaceAfter() > 0) {
                <tr class="n-table__spacer" aria-hidden="true">
                  <td [attr.colspan]="columnCount()" [style.height.px]="spaceAfter()"></td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (paginator() && (data().length || totalCount())) {
          <div class="n-table__paginator">
            <span class="n-table__paginator-info">
              {{ t.pageRange(totalCount() ? pageFirst() + 1 : 0, lastRecordIndex(), totalCount()) }} {{ paginatorLabel() }}
            </span>

            <div class="nn-pag" role="group" [attr.aria-label]="t.pagination">
              <button
                type="button"
                class="nn-pg"
                [attr.aria-disabled]="pageFirst() === 0 ? 'true' : null"
                (click)="prevPage()"
                [attr.aria-label]="t.previousPage"
              >
                <n-icon name="chevron-left" size="xs" style="width: 12px; height: 12px;" />
              </button>

              @for (p of pages(); track $index) {
                @if (p === '…') {
                  <span class="n-table__paginator-ellipsis" aria-hidden="true">…</span>
                } @else {
                  <button
                    type="button"
                    class="nn-pg"
                    [class.on]="p === currentPage()"
                    [attr.aria-current]="p === currentPage() ? 'page' : null"
                    [attr.aria-label]="t.page(+p)"
                    (click)="goToPage(p)"
                  >
                    {{ p }}
                  </button>
                }
              }

              <button
                type="button"
                class="nn-pg"
                [attr.aria-disabled]="pageFirst() + rows() >= totalCount() ? 'true' : null"
                (click)="nextPage()"
                [attr.aria-label]="t.nextPage"
              >
                <n-icon name="chevron-right" size="xs" style="width: 12px; height: 12px;" />
              </button>
            </div>

            <select
              class="n-table__paginator-select"
              [value]="rows()"
              (change)="onRowsPerPageChange($event)"
              [attr.aria-label]="t.rowsPerPage"
            >
              @for (opt of rowsOptions(); track opt) {
                <option [value]="opt" [selected]="opt === rows()">{{ t.rowsPerPageOption(opt) }}</option>
              }
            </select>
          </div>
        }
      } @else {
        <n-empty-state
          variant="neutral"
          icon="file-text"
          [title]="emptyTitle()"
          [description]="emptyDescription()"
        />
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }

      .n-table {
        overflow: hidden;
        min-width: 0;
        border: 1px solid var(--n-table-border, var(--n-border-1, #1e1e38));
        border-radius: var(--n-radius-xl, 14px);
        background: transparent;
      }

      .n-table--surface {
        background: var(--n-surface-2, #0f0f1c);
      }

      .n-table--bordered {
        border-color: var(--n-border-2, rgba(255, 255, 255, 0.08));
      }

      .n-table__scroll {
        overflow-x: auto;
        min-width: 0;
      }

      table {
        width: 100%;
        min-width: 560px;
        border-collapse: collapse;
      }

      th,
      td {
        box-sizing: content-box;
        padding: var(--n-space-4, 16px);
        border-bottom: 1px solid var(--n-table-border, var(--n-border-1, #1e1e38));
        color: var(--n-text-2, #8f8fbf);
        font-size: var(--n-font-size-13, 13px);
        text-align: start;
        vertical-align: middle;
        white-space: nowrap;
      }

      th {
        background: var(--n-table-header-bg, rgba(0, 0, 0, 0.2));
        color: var(--n-text-3, #7b7bb2);
        font-size: var(--n-font-size-11, 11px);
        font-weight: 700;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        user-select: none;
      }

      tbody tr {
        transition: background var(--n-transition-fast, 120ms);
      }

      .n-table--selectable tbody tr {
        cursor: pointer;
      }

      .n-table__no-match {
        padding-block: 28px;
        color: var(--n-text-3);
        text-align: center;
      }

      .n-table__sort-btn:focus-visible,
      .n-table__expand-btn:focus-visible,
      .nn-pg:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .n-table__search-input:focus,
      .n-table__paginator-select:focus {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }


      @media (hover: hover) {
        tbody tr:hover td {
          background: var(--n-table-row-hover-bg, rgba(255, 255, 255, 0.022));
        }
      }

      tbody tr.sel td {
        background: color-mix(in srgb, var(--n-color-primary) 7%, transparent);
      }

      tbody tr:last-child td {
        border-bottom: 0;
      }

      .n-table--compact th,
      .n-table--compact td {
        padding: var(--n-space-3, 12px);
        font-size: var(--n-font-size-12, 12px);
      }

      /* The row height is fixed, so the padding must not make rows taller. */
      .n-table__scroll--virtual {
        overflow-anchor: none;
      }

      .n-table__scroll--virtual tbody td {
        padding-block: 0;
      }

      .n-table__spacer {
        background: transparent;
        cursor: default;
      }

      @media (hover: hover) {
        .n-table__spacer:hover td {
          background: transparent;
          cursor: default;
        }
      }

      .n-table__spacer td {
        padding: 0;
        border: 0;
      }

      .n-table__scroll:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      .n-table__cell--center {
        text-align: center;
      }

      .n-table__cell--end {
        text-align: end;
      }

      .n-table__checkbox {
        accent-color: var(--n-color-primary-bright, #4285f4);
        cursor: pointer;
        width: 15px;
        height: 15px;
        margin: 3px 3px 3px 4px;
      }

      .n-table__header--sortable {
        cursor: pointer;
      }

      @media (hover: hover) {
        .n-table__header--sortable:hover {
          color: var(--n-text-1, #ffffff);
        }
      }

      .n-table__sort-btn {
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        text-transform: inherit;
        cursor: pointer;
        min-height: var(--n-touch-target, auto);
      }

      .n-table__header-content {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .n-table__cell--center .n-table__header-content {
        justify-content: center;
      }

      .n-table__cell--end .n-table__header-content {
        justify-content: flex-end;
      }

      .n-table__sort-icon {
        display: inline-flex;
        align-items: center;
      }

      /* Paginator styling */
      .n-table__paginator {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 16px;
        border-top: 1px solid var(--n-table-border, var(--n-border-1, #1e1e38));
        background: var(--n-table-header-bg, rgba(0, 0, 0, 0.15));
        flex-wrap: wrap;
        gap: 8px;
        box-sizing: border-box;
      }

      .n-table__paginator-info {
        font-size: 12px;
        color: var(--n-text-3, #8f8fbf);
      }

      .nn-pag {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .nn-pg {
        width: 32px;
        height: 32px;
        border-radius: var(--n-radius-sm, 6px);
        background: transparent;
        border: 1px solid var(--n-border-1, #1e1e38);
        color: var(--n-text-3, #8f8fbf);
        cursor: pointer;
        font-size: 12px;
        font-family: var(--n-font-body);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 130ms;
        box-sizing: border-box;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .nn-pg:hover:not([aria-disabled='true'], .on) {
          background: rgb(var(--n-ink) / 0.04);
          color: var(--n-text-2, #ffffff);
          border-color: var(--n-border-2, rgba(255, 255, 255, 0.12));
        }
      }

      .nn-pg.on {
        background: var(--n-gradient-primary-secondary, linear-gradient(135deg, #4285f4, #7b5cf6));
        border-color: transparent;
        color: #fff;
      }

      .nn-pg[aria-disabled='true'] {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .n-table__paginator-ellipsis {
        color: var(--n-text-4, #555577);
        font-size: 12px;
        padding: 0 2px;
      }

      .n-table__toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 10px 14px;
        border-bottom: 1px solid var(--n-border-0);
        background: var(--n-surface-3);
      }

      .n-table__search {
        position: relative;
      }

      .n-table__search-ico {
        position: absolute;
        inset-inline-start: 10px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .n-table__search-input {
        height: 32px;
        width: 220px;
        padding: 0;
        padding-inline: 30px 10px;
        border-radius: var(--n-radius-sm, 6px);
        border: 1px solid var(--n-field-border);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: 12.5px;
        outline: none;
        box-sizing: border-box;
      }

      .n-table__toolbar-count {
        font-family: var(--n-font-mono);
        font-size: 11px;
        color: var(--n-text-3);
      }

      .n-table--loading {
        position: relative;
      }

      .n-table--loading tbody tr:not(.n-table__skeleton-row) {
        cursor: progress;
      }

      .n-table__loader {
        position: absolute;
        z-index: 3;
        top: 0;
        right: 0;
        left: 0;
        height: 2px;
        overflow: hidden;
        background: color-mix(in srgb, var(--n-color-primary) 18%, transparent);
      }

      .n-table__loader::after {
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        width: 40%;
        background: linear-gradient(calc(90deg * var(--n-dir, 1)), transparent, var(--n-color-primary-bright), var(--n-color-secondary));
        content: '';
        animation: n-table-loading 1.3s ease-in-out infinite;
      }

      @keyframes n-table-loading {
        from {
          transform: translateX(calc(-100% * var(--n-dir, 1)));
        }

        to {
          transform: translateX(calc(250% * var(--n-dir, 1)));
        }
      }

      .n-table--sticky thead th {
        position: sticky;
        top: 0;
        z-index: 2;
      }

      .n-table__expand-btn {
        width: 22px;
        height: 22px;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--n-text-3);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform 140ms ease, background 120ms ease;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-table__expand-btn.is-open {
        transform: rotate(calc(90deg * var(--n-dir, 1)));
        color: var(--n-color-primary-bright);
      }

      .n-table__expansion-row td {
        background: var(--n-surface-1);
      }

      .n-table__paginator-select {
        height: 32px;
        font-family: var(--n-font-body);
        font-size: 12px;
        line-height: normal;
        padding: 0;
        padding-inline: 10px 28px;
        border-radius: var(--n-radius-sm, 6px);
        background: var(--n-surface-3, #141428);
        border: 1px solid var(--n-border-1, #1e1e38);
        color: var(--n-text-2, #ffffff);
        cursor: pointer;
        outline: none;
        appearance: none;
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238F8FBF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>");
        background-repeat: no-repeat;
        background-position: calc(50% + (50% - 10px) * var(--n-dir, 1)) center;
        min-height: var(--n-touch-target, auto);
      }

      @media (prefers-reduced-motion: reduce) {
        tbody tr {
          transition: none;
        }

        .n-table__loader::after {
          width: 100%;
          animation: none;
        }
      }

      @media (forced-colors: active) {
        .n-table__loader {
          outline: 1px solid CanvasText;
        }

        .n-table__loader::after {
          background: Highlight;
        }
      }
    `,
  ],
})
export class NTable<T extends object = any> implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Column keys, labels, sortability, and alignment. */
  readonly columns = input<ReadonlyArray<NTableColumn<T>>>([]);
  /** Typed data records to render. */
  readonly data = input<ReadonlyArray<T>>([]);
  /** Accessible name of the table. */
  readonly ariaLabel = input('');
  /** Density spacing of the table cells. */
  readonly density = input<NTableDensity>('comfortable');
  /** Visual variants of the table border. */
  readonly variant = input<NTableVariant>('default');
  /**
   * Shows that the rows are on their way: placeholders while `data` is empty,
   * and a moving line over the rows that are already there.
   */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Heading shown when there are no rows. */
  readonly emptyTitle = input(this.t.emptyTable);
  /** Text shown below the heading when there are no rows. */
  readonly emptyDescription = input(this.t.emptyTableDescription);

  // Sorting
  /** Enables sorting indicators on columns by default. */
  readonly sortable = input(false, { transform: booleanAttribute });
  /** Key of the sorted column. */
  readonly sortField = model<string | null>(null);
  /** Direction of the sort. */
  readonly sortOrder = model<'asc' | 'desc' | null>(null);
  /** Emitted with the column and direction when the user sorts. */
  readonly sort = output<NTableSortEvent>();

  // Selection
  /** Row selection mode. */
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  /** Selected row, or rows when `selectionMode` is `multiple`. */
  readonly selection = model<any[] | any>(null);
  /** Property that identifies each row. */
  readonly dataKey = input<string>('id');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formSelection = signal<NTableSelection<T> | undefined>(undefined);
  protected readonly selectionDisabled = signal(false);
  private onChange: (value: NTableSelection<T>) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly currentSelection = computed<NTableSelection<T>>(() => {
    const selection = this.formSelection();
    return selection === undefined ? this.selection() ?? null : selection;
  });

  // Paginator & Enhanced Features
  /** Splits the rows into pages. */
  readonly paginator = input(false, { transform: booleanAttribute });
  /** Rows per page. */
  readonly rows = model<number>(10);
  /** Index of the first row on the current page. */
  readonly first = model<number>(0);
  /** Total number of rows when `data` holds only part of them. */
  readonly totalRecords = input<number | null>(null);
  /** Page sizes that the user can choose. */
  readonly rowsPerPageOptions = input<readonly number[]>([10, 25, 50]);
  /** Word for the records in the pagination text, such as "jobs". */
  readonly paginatorLabel = input(this.t.items);
  /** Shows a field that filters the rows by any column. */
  readonly globalFilter = input(false, { transform: booleanAttribute });
  /** Text shown in the empty filter field. */
  readonly filterPlaceholder = input(this.t.searchRows);
  /** Keeps the header visible while the rows scroll. */
  readonly stickyHeader = input(false, { transform: booleanAttribute });
  /** CSS maximum height of the rows, after which they scroll. */
  readonly scrollHeight = input<string>('');
  /** Lets each row expand to show the `expansion` template. */
  readonly expandable = input(false, { transform: booleanAttribute });

  /**
   * Renders only the rows in view. Needs `scrollHeight`, and every row is
   * `virtualRowHeight` pixels tall. It has no effect on expandable tables,
   * whose rows vary in height.
   */
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  /** Height of every row in pixels when `virtualScroll` is on. */
  readonly virtualRowHeight = input(48, { transform: numberAttribute });

  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly viewportHeight = signal<number | null>(null);
  private readonly scrollTop = signal(0);
  private readonly collator = new Intl.Collator(inject(LOCALE_ID), {
    numeric: true,
  });

  protected readonly filterQuery = signal('');
  private readonly expandedRowKeys = signal<Set<unknown>>(new Set());

  @ContentChildren(NTemplate) templates?: QueryList<NTemplate>;

  constructor() {
    afterRenderEffect((onCleanup) => {
      const element = this.viewport()?.nativeElement;
      if (!element || !this.virtualized()) {
        return;
      }
      const observer = new ResizeObserver(() => {
        this.viewportHeight.set(element.clientHeight);
        this.scrollTop.set(element.scrollTop);
      });
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
  }

  writeValue(value: NTableSelection<T> | undefined): void {
    this.formSelection.set(Array.isArray(value) ? [...value] : value ?? null);
  }

  registerOnChange(onChange: (value: NTableSelection<T>) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.selectionDisabled.set(disabled);
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (
      !this.selectionDisabled() &&
      !this.host.nativeElement.contains(event.relatedTarget as Node | null)
    ) {
      this.onTouched();
    }
  }

  getCellTemplate(columnKey: string | keyof any): TemplateRef<any> | null {
    if (!this.templates) {
      return null;
    }
    const template = this.templates.find((t) => t.name() === String(columnKey));
    return template ? template.templateRef : null;
  }

  // Computed properties
  readonly totalCount = computed(() => this.totalRecords() ?? this.filteredData().length);
  /** Page sizes to offer. Always includes the current one. */
  protected readonly rowsOptions = computed(() => {
    const options = this.rowsPerPageOptions();
    return options.includes(this.rows())
      ? options
      : [...options, this.rows()].sort((a, b) => a - b);
  });

  readonly pageCount = computed(() => Math.ceil(this.totalCount() / this.rows()));
  /** First row of the page. The rows can get fewer than `first`. */
  protected readonly pageFirst = computed(() => {
    const total = this.totalCount();
    return this.first() < total
      ? this.first()
      : Math.max(0, (this.pageCount() - 1) * this.rows());
  });
  readonly currentPage = computed(() => Math.floor(this.pageFirst() / this.rows()) + 1);

  readonly lastRecordIndex = computed(() => {
    const end = this.pageFirst() + this.rows();
    const total = this.totalCount();
    return end > total ? total : end;
  });

  readonly pages = computed(() => {
    const total = this.pageCount();
    const current = this.currentPage();
    const items: (number | string)[] = [];

    if (total <= 5) {
      for (let i = 1; i <= total; i++) {
        items.push(i);
      }
    } else {
      if (current <= 3) {
        items.push(1, 2, 3, '…', total);
      } else if (current >= total - 2) {
        items.push(1, '…', total - 2, total - 1, total);
      } else {
        items.push(1, '…', current, '…', total);
      }
    }
    return items;
  });

  readonly filteredData = computed(() => {
    const q = this.filterQuery().trim();
    const list = this.data();
    if (!q) return [...list];
    const cols = this.columns();
    return list.filter((row) =>
      cols.some(
        (col) =>
          matchesQuery(this.cellValue(row, col), q) ||
          matchesQuery(String(this.fieldValue(row, col.key) ?? ''), q),
      ),
    );
  });

  readonly processedData = computed(() => {
    let list = [...this.filteredData()];

    // 1. Client-side sorting
    const field = this.sortField();
    const order = this.sortOrder();
    if (field && order) {
      list.sort((a, b) =>
        compareValues(
          this.fieldValue(a, field),
          this.fieldValue(b, field),
          order,
          this.collator,
        ),
      );
    }

    // 2. Client-side pagination, unless the data is one page from a server
    const total = this.totalRecords();
    const count = this.rows();
    const isServerPage =
      total !== null && list.length < total && list.length <= count;
    if (this.paginator() && !isServerPage) {
      const start = this.pageFirst();
      list = list.slice(start, start + count);
    }

    return list;
  });

  readonly allSelected = computed(() => {
    const list = this.filteredData();
    return (
      list.length > 0 &&
      Array.isArray(this.currentSelection()) &&
      list.every((row) => this.isRowSelected(row))
    );
  });

  protected readonly someSelected = computed(
    () =>
      !this.allSelected() &&
      this.filteredData().some((row) => this.isRowSelected(row)),
  );

  protected readonly selectedKeys = computed(() => {
    const selection = this.currentSelection();
    if (this.selectionMode() === 'multiple') {
      return new Set(
        Array.isArray(selection) ? selection.map((row) => this.rowKey(row)) : [],
      );
    }
    return new Set(
      selection !== null && !Array.isArray(selection)
        ? [this.rowKey(selection)]
        : [],
    );
  });

  /** As many placeholders as rows will arrive, up to ten. */
  protected readonly skeletonRows = computed(() =>
    Array.from(
      { length: this.paginator() ? Math.min(this.rows(), 10) : 5 },
      (_, index) => index,
    ),
  );

  protected readonly skeletonCells = computed(() =>
    Array.from({ length: this.columnCount() }, (_, index) => index),
  );

  // Virtual scrolling
  protected readonly virtualized = computed(
    () => this.virtualScroll() && !!this.scrollHeight() && !this.expandable(),
  );
  private readonly rowHeight = computed(() =>
    Math.max(1, this.virtualRowHeight()),
  );
  protected readonly range = computed(
    () => {
      const total = this.processedData().length;
      if (!this.virtualized()) {
        return { start: 0, end: total };
      }
      const height = this.viewportHeight();
      if (height === null) {
        return { start: 0, end: Math.min(total, INITIAL_VIRTUAL_ROWS) };
      }
      const visible = Math.ceil(height / this.rowHeight());
      // Filtering can leave fewer rows than the scroll position assumes.
      const first = Math.min(
        Math.floor(this.scrollTop() / this.rowHeight()),
        Math.max(0, total - visible),
      );
      return {
        start: Math.max(0, first - VIRTUAL_OVERSCAN),
        end: Math.min(total, first + visible + VIRTUAL_OVERSCAN),
      };
    },
    { equal: (a, b) => a.start === b.start && a.end === b.end },
  );
  protected readonly renderedRows = computed(() => {
    const rows = this.processedData();
    const { start, end } = this.range();
    return this.virtualized() ? rows.slice(start, end) : rows;
  });
  protected readonly spaceBefore = computed(
    () => this.range().start * this.rowHeight(),
  );
  protected readonly spaceAfter = computed(
    () => (this.processedData().length - this.range().end) * this.rowHeight(),
  );
  protected readonly columnCount = computed(
    () =>
      this.columns().length +
      (this.selectionMode() ? 1 : 0) +
      (this.expandable() ? 1 : 0),
  );

  protected onScroll(viewport: HTMLElement): void {
    if (!this.virtualized()) {
      return;
    }
    this.scrollTop.set(viewport.scrollTop);

    // A focused control whose row leaves the DOM would drop focus on the page.
    const focused = viewport.ownerDocument.activeElement;
    const rowIndex = Number(
      viewport.contains(focused)
        ? focused?.closest('tbody tr')?.getAttribute('aria-rowindex')
        : NaN,
    );
    const { start, end } = this.range();
    if (rowIndex && (rowIndex - 2 < start || rowIndex - 2 >= end)) {
      viewport.focus({ preventScroll: true });
    }
  }

  protected fieldValue(row: T, key: string): unknown {
    return (row as Record<string, unknown>)[key];
  }

  protected rowKey(row: T): unknown {
    return this.fieldValue(row, this.dataKey()) ?? row;
  }

  /** Text that names a row: its key, or its first column. */
  protected rowLabel(row: T): string {
    const column = this.columns()[0];
    return String(
      this.fieldValue(row, this.dataKey()) ??
        (column ? this.cellValue(row, column) : ''),
    );
  }

  // Cell formatting helper
  cellValue(row: T, column: NTableColumn<T>): string {
    const value = this.fieldValue(row, column.key);

    if (column.format) {
      return column.format(value, row);
    }

    if (value === null || value === undefined) {
      return '';
    }

    return String(value);
  }

  // Header click handler for sorting
  onHeaderClick(column: NTableColumn<T>): void {
    if (!this.isColumnSortable(column)) {
      return;
    }

    const field = column.key;
    let order: 'asc' | 'desc' = 'asc';

    if (this.sortField() === field) {
      order = this.sortOrder() === 'asc' ? 'desc' : 'asc';
    }

    this.sortField.set(field);
    this.sortOrder.set(order);
    this.sort.emit({ field, order });
  }

  isColumnSortable(column: NTableColumn<T>): boolean {
    return column.sortable ?? this.sortable();
  }

  // Row click handler for toggling selection
  onRowClick(row: T, event: Event): void {
    if (!this.selectionMode() || isInnerControl(event)) {
      return;
    }
    this.toggleRowSelection(row, event);
  }

  // Selection helpers
  isRowSelected(row: T): boolean {
    return this.selectedKeys().has(this.rowKey(row));
  }

  toggleRowSelection(row: T, event: Event): void {
    event.stopPropagation();
    if (this.selectionDisabled()) {
      return;
    }
    const rowKey = this.rowKey(row);

    if (this.selectionMode() === 'multiple') {
      const selection = this.currentSelection();
      const current = Array.isArray(selection) ? [...selection] : [];
      const idx = current.findIndex((item) => this.rowKey(item) === rowKey);
      if (idx === -1) {
        current.push(row);
      } else {
        current.splice(idx, 1);
      }
      this.updateSelection(current);
    } else {
      const isSel = this.isRowSelected(row);
      this.updateSelection(isSel ? null : row);
    }
  }

  toggleAllRows(event: Event): void {
    if (this.selectionDisabled()) {
      return;
    }
    const checked = (event.target as HTMLInputElement).checked;
    // The rows that the filter hides, or of other pages, stay as they were.
    const rows = this.filteredData();
    const keys = new Set(rows.map((row) => this.rowKey(row)));
    const selection = this.currentSelection();
    const others = Array.isArray(selection)
      ? selection.filter((row) => !keys.has(this.rowKey(row)))
      : [];
    this.updateSelection(checked ? [...others, ...rows] : others);
  }

  private updateSelection(selection: NTableSelection<T>): void {
    if (this.formSelection() !== undefined) {
      this.formSelection.set(selection);
      this.onChange(Array.isArray(selection) ? [...selection] : selection);
      // Clicking the text of a row can select it without focusing a checkbox.
      const host = this.host.nativeElement;
      if (!host.contains(host.ownerDocument.activeElement)) {
        this.onTouched();
      }
    }
    this.selection.set(selection);
  }

  // Paginator actions
  nextPage(): void {
    const next = this.pageFirst() + this.rows();
    if (next < this.totalCount()) {
      this.first.set(next);
    }
  }

  prevPage(): void {
    if (this.pageFirst() > 0) {
      this.first.set(Math.max(0, this.pageFirst() - this.rows()));
    }
  }

  goToPage(page: number | string): void {
    const pageNum = Number(page);
    if (!isNaN(pageNum)) {
      this.first.set((pageNum - 1) * this.rows());
    }
  }

  onRowsPerPageChange(event: Event): void {
    const r = Number((event.target as HTMLSelectElement).value);
    this.rows.set(r);
    this.first.set(0);
  }

  protected onGlobalFilterInput(val: string): void {
    this.filterQuery.set(val);
    this.first.set(0);
  }

  protected isRowExpanded(row: T): boolean {
    return this.expandedRowKeys().has(this.rowKey(row));
  }

  protected toggleRowExpand(row: T, event: MouseEvent): void {
    event.stopPropagation();
    const key = this.rowKey(row);
    const next = new Set(this.expandedRowKeys());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.expandedRowKeys.set(next);
  }

  /** Returns the filtered rows as RFC 4180 CSV. */
  exportCsv(): string {
    const cols = this.columns();
    return toCsv([
      cols.map((c) => c.label),
      ...this.filteredData().map((row) =>
        cols.map((c) => this.cellValue(row, c)),
      ),
    ]);
  }
}
