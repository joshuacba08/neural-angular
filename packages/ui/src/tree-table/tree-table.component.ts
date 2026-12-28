import {
  booleanAttribute,
  Component,
  computed,
  ContentChildren,
  Directive,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  output,
  QueryList,
  signal,
  TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { matchesQuery } from '../forms/option-groups.js';
import { NIcon } from '../icon/icon.component.js';
import { isInnerControl } from '../overlay/interactive-target.js';
import { compareValues } from '../table/compare-values.js';
import { toCsv } from '../table/to-csv.js';
import type { NTreeTableColumn, NTreeTableNode } from './tree-table.types.js';

interface FlatTreeRow<T> {
  node: NTreeTableNode<T>;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  /** Open because the filter found something inside. */
  openedByFilter: boolean;
}

/** Template for the cells of one column of an `n-tree-table`. */
@Directive({
  selector: '[nTreeTableCell]',
  standalone: true,
})
export class NTreeTableCellTemplate {
  /** Key of the column. */
  readonly field = input.required<string>({ alias: 'nTreeTableCell' });
  /** The template itself. */
  readonly templateRef = inject<TemplateRef<any>>(TemplateRef);
}

/**
 * Table whose rows form a tree that expands and collapses.
 */
@Component({
  selector: 'n-tree-table',
  standalone: true,
  imports: [CommonModule, NIcon],
  template: `
    <div
      class="n-tree-table"
      [class.n-tree-table--compact]="density() === 'compact'"
    >
      @if (filter() || showControls() || title()) {
        <div class="n-tree-table__toolbar">
          <div class="n-tree-table__toolbar-left">
            @if (title()) {
              <span class="n-tree-table__title">{{ title() }}</span>
            }
            <span class="n-tree-table__count" role="status">
              {{ t.visibleCount(visibleRows().length) }}
            </span>
          </div>

          <div class="n-tree-table__toolbar-right">
            @if (filter()) {
              <div class="n-tree-table__search">
                <n-icon
                  name="search"
                  size="xs"
                  class="n-tree-table__search-ico"
                  aria-hidden="true"
                />
                <input
                  #searchEl
                  type="text"
                  class="n-tree-table__search-input"
                  [value]="filterQuery()"
                  [placeholder]="filterPlaceholder()"
                  [attr.aria-label]="t.filterTreeTableRows"
                  (input)="filterQuery.set(searchEl.value)"
                />
              </div>
            }

            @if (showControls()) {
              <button
                type="button"
                class="n-tree-table__tool-btn"
                (click)="expandAll()"
              >
                {{ t.expandAll }}
              </button>
              <button
                type="button"
                class="n-tree-table__tool-btn"
                (click)="collapseAll()"
              >
                {{ t.collapseAll }}
              </button>
            }
          </div>
        </div>
      }

      <div
        class="n-tree-table__scroll"
        [style.max-height]="scrollHeight() || null"
      >
        <table role="treegrid" [attr.aria-label]="title() || t.treeTable">
          <thead [class.n-tree-table__thead--sticky]="stickyHeader()">
            <tr>
              @if (selectionMode() !== 'none') {
                <th scope="col" class="n-tree-table__sel-col">
                  @if (selectionMode() === 'multiple') {
                    <input
                      type="checkbox"
                      class="n-tree-table__chk"
                      [attr.aria-label]="t.selectAllVisibleRows"
                      [checked]="allVisibleSelected()"
                      [indeterminate]="someVisibleSelected()"
                      (change)="toggleAllVisible()"
                    />
                  }
                </th>
              }

              @for (col of columns(); track col.field) {
                <th
                  scope="col"
                  [style.width]="col.width || null"
                  [class.n-tt-center]="col.align === 'center'"
                  [class.n-tt-end]="col.align === 'end'"
                  [class.n-tree-table__th--sortable]="!!col.sortable"
                  [attr.aria-sort]="
                    sortField() === col.field
                      ? sortOrder() === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : null
                  "
                  (click)="onSort(col)"
                >
                  <span class="n-tree-table__th-inner">
                    @if (col.sortable && col.header) {
                      <!-- The click reaches the header cell, which sorts the column. -->
                      <button type="button" class="n-tree-table__sort-btn">
                        {{ col.header }}
                      </button>
                    } @else {
                      <span>{{ col.header }}</span>
                    }
                    @if (col.sortable) {
                      @if (sortField() === col.field) {
                        <n-icon
                          [name]="
                            sortOrder() === 'asc' ? 'arrow-up' : 'arrow-down'
                          "
                          size="xs"
                          aria-hidden="true"
                        />
                      } @else {
                        <n-icon
                          name="arrow-up-down"
                          size="xs"
                          class="n-tt-sort-muted"
                          aria-hidden="true"
                        />
                      }
                    }
                  </span>
                </th>
              }
            </tr>
          </thead>

          <tbody>
            @for (row of visibleRows(); track row.node.key) {
              @let selected = isSelected(row.node.key);
              <tr
                [class.n-tree-table__row--selected]="selected"
                [attr.aria-level]="row.depth + 1"
                [attr.aria-expanded]="row.hasChildren ? row.expanded : null"
                [attr.aria-selected]="
                  selectionMode() !== 'none' ? selected : null
                "
                (click)="onRowClick(row.node, $event)"
              >
                @if (selectionMode() !== 'none') {
                  <td class="n-tree-table__sel-col">
                    <input
                      type="checkbox"
                      class="n-tree-table__chk"
                      [checked]="selected"
                      [disabled]="row.node.selectable === false"
                      [attr.aria-label]="t.selectItem(rowName(row.node))"
                      (click)="$event.stopPropagation()"
                      (change)="toggleRowSelection(row.node)"
                    />
                  </td>
                }

                @for (col of columns(); track col.field; let colIdx = $index) {
                  <td
                    [class.n-tt-center]="col.align === 'center'"
                    [class.n-tt-end]="col.align === 'end'"
                  >
                    @if (colIdx === 0) {
                      <div
                        class="n-tree-table__tree-cell"
                        [style.padding-inline-start.px]="row.depth * 20"
                      >
                        @if (row.depth > 0) {
                          <span
                            class="n-tree-table__guide"
                            aria-hidden="true"
                          ></span>
                        }
                        @if (row.hasChildren) {
                          <button
                            type="button"
                            class="n-tree-table__toggle"
                            [class.n-tree-table__toggle--open]="row.expanded"
                            [attr.aria-label]="
                              row.expanded
                                ? t.collapseItem(rowName(row.node))
                                : t.expandItem(rowName(row.node))
                            "
                            (click)="toggleExpand(row, $event)"
                          >
                            <n-icon
                              name="chevron-right"
                              size="xs"
                              aria-hidden="true"
                            />
                          </button>
                        } @else {
                          <span
                            class="n-tree-table__spacer"
                            aria-hidden="true"
                          ></span>
                        }

                        @if (row.node.icon) {
                          <n-icon
                            [name]="row.node.icon"
                            size="sm"
                            class="n-tree-table__node-ico"
                            aria-hidden="true"
                          />
                        }

                        @if (getCellTemplate(col.field); as tpl) {
                          <ng-container
                            *ngTemplateOutlet="
                              tpl;
                              context: {
                                $implicit: row.node.data[col.field],
                                node: row.node,
                                row: row.node.data,
                              }
                            "
                          />
                        } @else {
                          <span class="n-tree-table__primary-val">{{
                            row.node.data[col.field]
                          }}</span>
                        }
                      </div>
                    } @else {
                      @if (getCellTemplate(col.field); as tpl) {
                        <ng-container
                          *ngTemplateOutlet="
                            tpl;
                            context: {
                              $implicit: row.node.data[col.field],
                              node: row.node,
                              row: row.node.data,
                            }
                          "
                        />
                      } @else {
                        {{ row.node.data[col.field] }}
                      }
                    }
                  </td>
                }
              </tr>
            } @empty {
              <tr>
                <td
                  [attr.colspan]="
                    columns().length + (selectionMode() !== 'none' ? 1 : 0)
                  "
                  class="n-tree-table__empty"
                >
                  {{ t.noMatchingRows }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-tree-table {
        border-radius: var(--n-radius-lg);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        overflow: hidden;
      }

      .n-tree-table__toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 12px 14px;
        border-bottom: 1px solid var(--n-border-0);
        background: var(--n-surface-3);
      }

      .n-tree-table__toolbar-left,
      .n-tree-table__toolbar-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .n-tree-table__title {
        font-size: 13.5px;
        font-weight: 600;
        color: var(--n-text-1);
      }

      .n-tree-table__count {
        font-family: var(--n-font-mono);
        font-size: 11px;
        padding: 2px 8px;
        border-radius: var(--n-radius-full, 999px);
        background: var(--n-surface-2);
        border: 1px solid var(--n-border-1);
        color: var(--n-text-3);
      }

      .n-tree-table__search {
        position: relative;
      }

      .n-tree-table__search-ico {
        position: absolute;
        inset-inline-start: 9px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--n-text-3);
        pointer-events: none;
      }

      .n-tree-table__search-input {
        height: 30px;
        width: 196px;
        padding: 0;
        padding-inline: 28px 10px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-field-border);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        font-size: 12px;
        outline: none;
        box-sizing: border-box;
      }

      .n-tree-table__search-input:focus {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-tree-table__tool-btn:focus-visible,
      .n-tree-table__sort-btn:focus-visible,
      .n-tree-table__toggle:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        tbody tr,
        .n-tree-table__toggle {
          transition: none;
        }
      }

      .n-tree-table__tool-btn {
        height: 30px;
        padding: 0 10px;
        border-radius: var(--n-radius-sm);
        border: 1px solid var(--n-border-1);
        background: var(--n-surface-2);
        color: var(--n-text-2);
        font-family: var(--n-font-body);
        font-size: 12px;
        line-height: normal;
        cursor: pointer;
        transition:
          background 120ms ease,
          color 120ms ease;
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-tree-table__tool-btn:hover {
          background: rgb(var(--n-ink) / 0.06);
          color: var(--n-text-1);
        }
      }

      .n-tree-table__scroll {
        overflow: auto;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }

      .n-tree-table__thead--sticky th {
        position: sticky;
        top: 0;
        z-index: 2;
      }

      th {
        box-sizing: content-box;
        text-align: start;
        padding: 10px 14px;
        font-size: 11px;
        font-family: var(--n-font-mono);
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--n-text-3);
        background: var(--n-surface-3);
        border-bottom: 1px solid var(--n-border-1);
        white-space: nowrap;
      }

      .n-tree-table__th--sortable {
        cursor: pointer;
        user-select: none;
      }

      @media (hover: hover) {
        .n-tree-table__th--sortable:hover {
          color: var(--n-text-1);
        }
      }

      .n-tree-table__sort-btn {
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

      .n-tree-table__th-inner {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .n-tt-sort-muted {
        opacity: 0.35;
      }

      td {
        box-sizing: content-box;
        padding: 10px 14px;
        color: var(--n-text-2);
        border-bottom: 1px solid var(--n-border-0);
        vertical-align: middle;
      }

      .n-tree-table--compact td,
      .n-tree-table--compact th {
        padding: 7px 12px;
      }

      tbody tr {
        transition: background 120ms ease;
      }

      @media (hover: hover) {
        tbody tr:hover {
          background: color-mix(in srgb, var(--n-color-primary) 6%, transparent);
        }
      }

      .n-tree-table__row--selected {
        background: color-mix(in srgb, var(--n-color-secondary) 14%, transparent) !important;
        color: var(--n-text-1);
      }

      .n-tree-table__sel-col {
        width: 40px;
        text-align: center;
      }

      .n-tree-table__chk {
        margin: 3px 3px 3px 4px;
        accent-color: var(--n-color-primary);
        cursor: pointer;
      }

      .n-tt-center {
        text-align: center;
      }

      .n-tt-end {
        text-align: end;
      }

      .n-tree-table__tree-cell {
        position: relative;
        display: flex;
        align-items: center;
        gap: 7px;
      }

      .n-tree-table__guide {
        width: 8px;
        height: 1px;
        background: var(--n-border-2);
        flex-shrink: 0;
      }

      .n-tree-table__toggle {
        width: 20px;
        height: 20px;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--n-text-3);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition:
          transform 140ms ease,
          background 120ms ease;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .n-tree-table__toggle:hover {
          background: rgb(var(--n-ink) / 0.08);
          color: var(--n-text-1);
        }
      }

      .n-tree-table__toggle--open {
        transform: rotate(calc(90deg * var(--n-dir, 1)));
      }

      .n-tree-table__spacer {
        width: var(--n-touch-target, 20px);
        flex-shrink: 0;
      }

      .n-tree-table__node-ico {
        color: var(--n-color-primary-bright);
        flex-shrink: 0;
      }

      .n-tree-table__primary-val {
        color: var(--n-text-1);
        font-weight: 500;
      }

      .n-tree-table__empty {
        padding: 24px;
        text-align: center;
        color: var(--n-text-3);
      }
    `,
  ],
})
export class NTreeTable<T extends Record<string, any> = Record<string, any>> {
  protected readonly t = injectNeuralMessages();
  /** Nested row nodes with unique keys. */
  readonly value = input<readonly NTreeTableNode<T>[]>([]);
  /** Column definitions with sortable and align options. */
  readonly columns = input<readonly NTreeTableColumn[]>([]);
  /** Title shown in the toolbar. */
  readonly title = input('');
  /** Checkbox row selection mode. */
  readonly selectionMode = input<'none' | 'single' | 'multiple'>('none');
  /** Shows a field that filters the rows. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Text shown in the empty filter field. */
  readonly filterPlaceholder = input(this.t.filterHierarchy);
  /** Shows the buttons that expand and collapse all rows. */
  readonly showControls = input(true, { transform: booleanAttribute });
  /** Keeps the header visible while the rows scroll. */
  readonly stickyHeader = input(true, { transform: booleanAttribute });
  /** CSS maximum height of the rows, after which they scroll. */
  readonly scrollHeight = input<string>('');
  /** Height of the rows. */
  readonly density = input<'comfortable' | 'compact'>('comfortable');

  /** Keys of the selected rows. */
  readonly selection = model<string[]>([]);
  /** Emitted with the row that the user expands. */
  readonly nodeExpand = output<NTreeTableNode<T>>();
  /** Emitted with the row that the user collapses. */
  readonly nodeCollapse = output<NTreeTableNode<T>>();

  @ContentChildren(NTreeTableCellTemplate)
  cellTemplates?: QueryList<NTreeTableCellTemplate>;

  protected readonly filterQuery = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortOrder = signal<'asc' | 'desc'>('asc');
  private readonly collator = new Intl.Collator(inject(LOCALE_ID), {
    numeric: true,
  });
  /**
   * Keys of the expanded rows. Rows that arrive later open if they are marked as
   * `expanded`, and the other rows stay as the user left them.
   */
  private readonly expandedKeys = linkedSignal<
    Map<string, boolean>,
    Set<string>
  >({
    source: () => {
      const keys = new Map<string, boolean>();
      const walk = (nodes: readonly NTreeTableNode<T>[]) => {
        for (const node of nodes) {
          keys.set(node.key, !!node.expanded);
          walk(node.children ?? []);
        }
      };
      walk(this.value());
      return keys;
    },
    computation: (keys, previous) => {
      const expanded = new Set(previous?.value);
      for (const [key, open] of keys) {
        if (open && !previous?.source.has(key)) {
          expanded.add(key);
        }
      }
      return expanded;
    },
  });

  /** Branches that the user closes while the filter keeps them open. */
  private readonly closedInFilter = linkedSignal<string, Set<string>>({
    source: this.filterQuery,
    computation: () => new Set(),
  });

  protected readonly visibleRows = computed<FlatTreeRow<T>[]>(() => {
    const query = this.filterQuery().trim();
    const expanded = this.expandedKeys();
    const closed = this.closedInFilter();
    const sField = this.sortField();
    const sOrder = this.sortOrder();
    const cols = this.columns();

    const matchesNode = (node: NTreeTableNode<T>): boolean => {
      const hitSelf = cols.some((col) =>
        matchesQuery(String(node.data?.[col.field] ?? ''), query),
      );
      if (hitSelf) return true;
      return (node.children ?? []).some((child) => matchesNode(child));
    };

    const sortNodes = (
      nodes: readonly NTreeTableNode<T>[],
    ): readonly NTreeTableNode<T>[] => {
      if (!sField) return nodes;
      return [...nodes].sort((a, b) => {
        return compareValues(
          a.data?.[sField],
          b.data?.[sField],
          sOrder,
          this.collator,
        );
      });
    };

    const rows: FlatTreeRow<T>[] = [];
    const flatten = (
      nodes: readonly NTreeTableNode<T>[],
      depth: number,
      filtering: boolean,
    ) => {
      for (const node of sortNodes(nodes)) {
        if (filtering && !matchesNode(node)) continue;
        const children = node.children ?? [];
        // A row found by itself keeps all its children, open or closed.
        const openedByFilter = filtering && children.some(matchesNode);
        const isExpanded = openedByFilter
          ? !closed.has(node.key)
          : expanded.has(node.key);
        rows.push({
          node,
          depth,
          hasChildren: children.length > 0,
          expanded: isExpanded,
          openedByFilter,
        });
        if (isExpanded) {
          flatten(children, depth + 1, openedByFilter);
        }
      }
    };

    flatten(this.value(), 0, query.length > 0);
    return rows;
  });

  private readonly selectableKeys = computed(() =>
    this.visibleRows()
      .filter(({ node }) => node.selectable !== false)
      .map(({ node }) => node.key),
  );
  protected readonly allVisibleSelected = computed(() => {
    const keys = this.selectableKeys();
    return keys.length > 0 && keys.every((key) => this.isSelected(key));
  });

  protected readonly someVisibleSelected = computed(
    () =>
      !this.allVisibleSelected() &&
      this.selectableKeys().some((key) => this.isSelected(key)),
  );

  /** Expands every row. */
  expandAll(): void {
    this.expandedKeys.set(this.parentKeys());
    this.closedInFilter.set(new Set());
  }

  private parentKeys(): Set<string> {
    const all = new Set<string>();
    const walk = (nodes: readonly NTreeTableNode<T>[]) => {
      for (const n of nodes) {
        if (n.children?.length) {
          all.add(n.key);
          walk(n.children);
        }
      }
    };
    walk(this.value());
    return all;
  }

  /** Collapses every row. */
  collapseAll(): void {
    this.expandedKeys.set(new Set());
    this.closedInFilter.set(this.parentKeys());
  }

  /** Returns the visible rows as CSV. */
  exportCsv(): string {
    const cols = this.columns();
    return toCsv([
      cols.map((c) => c.header),
      ...this.visibleRows().map((r) =>
        cols.map((c, idx) => {
          const val = r.node.data?.[c.field] ?? '';
          return idx === 0 ? `${'  '.repeat(r.depth)}${val}` : val;
        }),
      ),
    ]);
  }

  protected toggleExpand(row: FlatTreeRow<T>, event: MouseEvent): void {
    event.stopPropagation();
    // Each set holds the exceptions: closed branches in a filter, open ones not.
    const keys = row.openedByFilter ? this.closedInFilter : this.expandedKeys;
    const next = new Set(keys());
    if (!next.delete(row.node.key)) {
      next.add(row.node.key);
    }
    keys.set(next);
    (row.expanded ? this.nodeCollapse : this.nodeExpand).emit(row.node);
  }

  protected onSort(col: NTreeTableColumn): void {
    if (!col.sortable) return;
    if (this.sortField() === col.field) {
      this.sortOrder.set(this.sortOrder() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(col.field);
      this.sortOrder.set('asc');
    }
  }

  protected isSelected(key: string): boolean {
    return this.selection().includes(key);
  }

  protected onRowClick(node: NTreeTableNode<T>, event: Event): void {
    if (this.selectionMode() !== 'none' && !isInnerControl(event)) {
      this.toggleRowSelection(node);
    }
  }

  protected toggleRowSelection(node: NTreeTableNode<T>): void {
    if (node.selectable === false || this.selectionMode() === 'none') return;
    if (this.selectionMode() === 'single') {
      this.selection.set(this.isSelected(node.key) ? [] : [node.key]);
      return;
    }
    const curr = this.selection();
    this.selection.set(
      curr.includes(node.key)
        ? curr.filter((k) => k !== node.key)
        : [...curr, node.key],
    );
  }

  protected toggleAllVisible(): void {
    const visible = this.selectableKeys();
    // Selected rows that the filter or a collapsed parent hides stay selected.
    const others = this.selection().filter((key) => !visible.includes(key));
    this.selection.set(
      this.allVisibleSelected() ? others : [...others, ...visible],
    );
  }

  /** Text that names a row: its first column, or its key. */
  protected rowName(node: NTreeTableNode<T>): string {
    const field = this.columns()[0]?.field;
    return String((field && node.data?.[field]) || node.key);
  }

  protected getCellTemplate(field: string): TemplateRef<any> | null {
    return (
      this.cellTemplates?.find((t) => t.field() === field)?.templateRef ?? null
    );
  }
}
