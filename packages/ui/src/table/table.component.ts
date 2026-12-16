import {
  Component,
  computed,
  ContentChildren,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  QueryList,
  signal,
  TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NEmptyState } from '../empty-state/empty-state.component.js';
import { NIcon } from '../icon/icon.component.js';
import { toCsv } from './to-csv.js';
import type { NTableColumn, NTableDensity, NTableVariant, NTableSortEvent } from './table.types.js';

type NTableRow = Record<string, any>;
type NTableSelection = NTableRow | NTableRow[] | null;

@Directive({
  selector: '[nTemplate]',
  standalone: true,
})
export class NTemplate {
  readonly name = input.required<string>({ alias: 'nTemplate' });
  constructor(public templateRef: TemplateRef<any>) {}
}

@Component({
  selector: 'n-table',
  standalone: true,
  imports: [CommonModule, NEmptyState, NIcon],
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
          <span class="n-table__toolbar-count">
            {{ filteredData().length }} {{ paginatorLabel() }}
          </span>
        </div>
      }
      @if (data().length && columns().length) {
        <div class="n-table__scroll" [style.max-height]="scrollHeight() || null">
          <table>
            <thead>
              <tr>
                @if (expandable()) {
                  <th scope="col" style="width: 38px;"></th>
                }
                @if (selectionMode()) {
                  <th scope="col" style="width: 44px; padding-left: 16px;">
                    @if (selectionMode() === 'multiple') {
                      <input
                        type="checkbox"
                        class="n-table__checkbox"
                        [attr.aria-label]="t.selectAllRows"
                        [checked]="allSelected()"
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
              @for (row of processedData(); track row[dataKey()]) {
                <tr [class.sel]="isRowSelected(row)" (click)="onRowClick(row, $event)">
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
                    <td style="padding-left: 16px; width: 44px;">
                      <input
                        type="checkbox"
                        class="n-table__checkbox"
                        [attr.aria-label]="t.selectRow(row[dataKey()])"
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
                        <ng-container *ngTemplateOutlet="getCellTemplate(column.key)!; context: { $implicit: row[column.key], row: row }"></ng-container>
                      } @else {
                        {{ cellValue(row, column) }}
                      }
                    </td>
                  }
                </tr>
                @if (expandable() && isRowExpanded(row) && getCellTemplate('expansion')) {
                  <tr class="n-table__expansion-row">
                    <td [attr.colspan]="columns().length + (selectionMode() ? 1 : 0) + 1">
                      <ng-container *ngTemplateOutlet="getCellTemplate('expansion')!; context: { $implicit: row, row: row }"></ng-container>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        @if (paginator()) {
          <div class="n-table__paginator">
            <span class="n-table__paginator-info">
              {{ t.pageRange(first() + 1, lastRecordIndex(), totalCount()) }} {{ paginatorLabel() }}
            </span>

            <div class="nn-pag">
              <button
                type="button"
                class="nn-pg"
                [disabled]="first() === 0"
                (click)="prevPage()"
                [attr.aria-label]="t.previousPage"
              >
                <n-icon name="chevron-left" size="xs" style="width: 12px; height: 12px;" />
              </button>

              @for (p of pages(); track $index) {
                @if (p === '…') {
                  <span class="n-table__paginator-ellipsis">…</span>
                } @else {
                  <button
                    type="button"
                    class="nn-pg"
                    [class.on]="p === currentPage()"
                    (click)="goToPage(p)"
                  >
                    {{ p }}
                  </button>
                }
              }

              <button
                type="button"
                class="nn-pg"
                [disabled]="first() + rows() >= totalCount()"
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
              @for (opt of rowsPerPageOptions(); track opt) {
                <option [value]="opt">{{ t.rowsPerPageOption(opt) }}</option>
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
        padding: var(--n-space-4, 16px);
        border-bottom: 1px solid var(--n-table-border, var(--n-border-1, #1e1e38));
        color: var(--n-text-2, #8f8fbf);
        font-size: var(--n-font-size-13, 13px);
        text-align: left;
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
        cursor: pointer;
      }

      tbody tr:hover td {
        background: var(--n-table-row-hover-bg, rgba(255, 255, 255, 0.022));
      }

      tbody tr.sel td {
        background: rgba(66, 133, 244, 0.07);
      }

      tbody tr:last-child td {
        border-bottom: 0;
      }

      .n-table--compact th,
      .n-table--compact td {
        padding: var(--n-space-3, 12px);
        font-size: var(--n-font-size-12, 12px);
      }

      .n-table__cell--center {
        text-align: center;
      }

      .n-table__cell--end {
        text-align: right;
      }

      .n-table__checkbox {
        accent-color: var(--n-color-primary-bright, #4285f4);
        cursor: pointer;
        width: 15px;
        height: 15px;
      }

      .n-table__header--sortable {
        cursor: pointer;
      }

      .n-table__header--sortable:hover {
        color: var(--n-text-1, #ffffff);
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
      }

      .n-table__header-content {
        display: flex;
        align-items: center;
        gap: 6px;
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
      }

      .nn-pg:hover:not(:disabled) {
        background: rgb(var(--n-ink) / 0.04);
        color: var(--n-text-2, #ffffff);
        border-color: var(--n-border-2, rgba(255, 255, 255, 0.12));
      }

      .nn-pg.on {
        background: var(--n-gradient-primary-secondary, linear-gradient(135deg, #4285f4, #7b5cf6));
        border-color: transparent;
        color: #fff;
      }

      .nn-pg:disabled {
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
        padding: 10px 14px;
        border-bottom: 1px solid var(--n-border-0);
        background: var(--n-surface-3);
      }

      .n-table__search {
        position: relative;
      }

      .n-table__search-ico {
        position: absolute;
        left: 10px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .n-table__search-input {
        height: 32px;
        width: 220px;
        padding: 0 10px 0 30px;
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
      }

      .n-table__expand-btn.is-open {
        transform: rotate(90deg);
        color: var(--n-color-primary-bright);
      }

      .n-table__expansion-row td {
        background: var(--n-surface-1);
      }

      .n-table__paginator-select {
        height: 32px;
        font-size: 12px;
        padding: 0 28px 0 10px;
        border-radius: var(--n-radius-sm, 6px);
        background: var(--n-surface-3, #141428);
        border: 1px solid var(--n-border-1, #1e1e38);
        color: var(--n-text-2, #ffffff);
        cursor: pointer;
        outline: none;
        appearance: none;
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238F8FBF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>");
        background-repeat: no-repeat;
        background-position: right 10px center;
      }

      @media (prefers-reduced-motion: reduce) {
        tbody tr {
          transition: none;
        }
      }
    `,
  ],
})
export class NTable implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  readonly columns = input<ReadonlyArray<NTableColumn<NTableRow>>>([]);
  readonly data = input<ReadonlyArray<NTableRow>>([]);
  readonly density = input<NTableDensity>('comfortable');
  readonly variant = input<NTableVariant>('default');
  readonly emptyTitle = input(this.t.emptyTable);
  readonly emptyDescription = input(this.t.emptyTableDescription);

  // Sorting
  readonly sortable = input(false);
  readonly sortField = model<string | null>(null);
  readonly sortOrder = model<'asc' | 'desc' | null>(null);
  readonly sort = output<NTableSortEvent>();

  // Selection
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  readonly selection = model<any[] | any>(null);
  readonly dataKey = input<string>('id');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formSelection = signal<NTableSelection | undefined>(undefined);
  protected readonly selectionDisabled = signal(false);
  private onChange: (value: NTableSelection) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly currentSelection = computed<NTableSelection>(() => {
    const selection = this.formSelection();
    return selection === undefined ? this.selection() ?? null : selection;
  });

  // Paginator & Enhanced Features
  readonly paginator = input(false);
  readonly rows = model<number>(10);
  readonly first = model<number>(0);
  readonly totalRecords = input<number | null>(null);
  readonly rowsPerPageOptions = input<number[]>([10, 25, 50]);
  readonly paginatorLabel = input(this.t.items);
  readonly globalFilter = input(false);
  readonly filterPlaceholder = input(this.t.searchRows);
  readonly stickyHeader = input(false);
  readonly scrollHeight = input<string>('');
  readonly expandable = input(false);

  protected readonly filterQuery = signal('');
  private readonly expandedRowKeys = signal<Set<unknown>>(new Set());

  @ContentChildren(NTemplate) templates?: QueryList<NTemplate>;

  writeValue(value: NTableSelection | undefined): void {
    this.formSelection.set(Array.isArray(value) ? [...value] : value ?? null);
  }

  registerOnChange(onChange: (value: NTableSelection) => void): void {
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
  readonly pageCount = computed(() => Math.ceil(this.totalCount() / this.rows()));
  readonly currentPage = computed(() => Math.floor(this.first() / this.rows()) + 1);

  readonly lastRecordIndex = computed(() => {
    const end = this.first() + this.rows();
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
    const q = this.filterQuery().trim().toLowerCase();
    const list = this.data();
    if (!q) return [...list];
    const cols = this.columns();
    return list.filter((row) =>
      cols.some((col) =>
        String(row[String(col.key)] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    );
  });

  readonly processedData = computed(() => {
    let list = [...this.filteredData()];

    // 1. Client-side sorting
    const field = this.sortField();
    const order = this.sortOrder();
    if (field && order) {
      list.sort((a, b) => {
        const valA = a[field];
        const valB = b[field];
        if (valA === valB) {
          return 0;
        }
        if (valA === null || valA === undefined) {
          return 1;
        }
        if (valB === null || valB === undefined) {
          return -1;
        }
        const comparison = String(valA).localeCompare(String(valB), undefined, {
          numeric: true,
        });
        return order === 'asc' ? comparison : -comparison;
      });
    }

    // 2. Client-side pagination
    if (this.paginator()) {
      const start = this.first();
      const count = this.rows();
      list = list.slice(start, start + count);
    }

    return list;
  });

  readonly allSelected = computed(() => {
    const list = this.data();
    if (!list.length) {
      return false;
    }
    const sel = this.currentSelection();
    if (!Array.isArray(sel)) {
      return false;
    }
    return list.every((row) => this.isRowSelected(row));
  });

  // Cell formatting helper
  cellValue(row: NTableRow, column: NTableColumn<NTableRow>): string {
    const value = row[String(column.key)];

    if (column.format) {
      return column.format(value, row);
    }

    if (value === null || value === undefined) {
      return '';
    }

    return String(value);
  }

  // Header click handler for sorting
  onHeaderClick(column: NTableColumn<NTableRow>): void {
    if (!this.isColumnSortable(column)) {
      return;
    }

    const field = String(column.key);
    let order: 'asc' | 'desc' = 'asc';

    if (this.sortField() === field) {
      order = this.sortOrder() === 'asc' ? 'desc' : 'asc';
    }

    this.sortField.set(field);
    this.sortOrder.set(order);
    this.sort.emit({ field, order });
  }

  isColumnSortable(column: NTableColumn<NTableRow>): boolean {
    return column.sortable ?? this.sortable();
  }

  // Row click handler for toggling selection
  onRowClick(row: NTableRow, event: Event): void {
    if (!this.selectionMode()) {
      return;
    }
    this.toggleRowSelection(row, event);
  }

  // Selection helpers
  isRowSelected(row: NTableRow): boolean {
    const sel = this.currentSelection();
    const key = this.dataKey();
    const rowKey = row[key];

    if (this.selectionMode() === 'multiple') {
      return Array.isArray(sel) ? sel.some((item) => item[key] === rowKey) : false;
    }
    return sel !== null && !Array.isArray(sel) && sel[key] === rowKey;
  }

  toggleRowSelection(row: NTableRow, event: Event): void {
    event.stopPropagation();
    if (this.selectionDisabled()) {
      return;
    }
    const key = this.dataKey();
    const rowKey = row[key];

    if (this.selectionMode() === 'multiple') {
      const selection = this.currentSelection();
      const current = Array.isArray(selection) ? [...selection] : [];
      const idx = current.findIndex((item) => item[key] === rowKey);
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
    this.updateSelection(checked ? [...this.data()] : []);
  }

  private updateSelection(selection: NTableSelection): void {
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
    const next = this.first() + this.rows();
    if (next < this.totalCount()) {
      this.first.set(next);
    }
  }

  prevPage(): void {
    const prev = this.first() - this.rows();
    if (prev >= 0) {
      this.first.set(prev);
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

  protected isRowExpanded(row: NTableRow): boolean {
    return this.expandedRowKeys().has(row[this.dataKey()]);
  }

  protected toggleRowExpand(row: NTableRow, event: MouseEvent): void {
    event.stopPropagation();
    const key = row[this.dataKey()];
    const next = new Set(this.expandedRowKeys());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.expandedRowKeys.set(next);
  }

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
