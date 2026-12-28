import {
  booleanAttribute,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewEncapsulation,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
  model,
  signal,
} from '@angular/core';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NMatchText } from '../forms/match-text.component.js';
import { matchesQuery } from '../forms/option-groups.js';
import { NIcon } from '../icon/icon.component.js';
import { logicalKey } from '../overlay/direction.js';

export interface NTreeNode<T = any> {
  label: string;
  data?: T;
  icon?: string;
  expandedIcon?: string;
  collapsedIcon?: string;
  children?: NTreeNode<T>[];
  expanded?: boolean;
}

/* ── Recursive node renderer ── */
/**
 * One node of an `n-tree`, which renders it.
 *
 * @docsPrivate
 */
@Component({
  selector: 'n-tree-node',
  standalone: true,
  imports: [NIcon, NMatchText],
  template: `
    <div
      class="nn-tr-row"
      role="treeitem"
      [class.on]="node === selected"
      [attr.aria-selected]="node === selected"
      [attr.tabindex]="node === tabStop ? 0 : -1"
      [attr.aria-level]="depth + 1"
      [attr.aria-posinset]="position"
      [attr.aria-setsize]="setSize"
      [attr.aria-expanded]="hasChildren ? !!node.expanded : null"
      (focus)="nodeFocused.emit(node)"
      (keydown)="handleKeydown($event)"
      [style.padding-inline-start.px]="depth * 18 + 8"
      (click)="handleClick()"
    >
      <!-- Toggle chevron (hidden on leaves) -->
      <span class="nn-tr-toggle" aria-hidden="true" [class.open]="node.expanded" [class.leaf]="!hasChildren">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
             width="12" height="12">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </span>

      <!-- Node icon -->
      @if (currentIcon) {
        <n-icon [name]="currentIcon" size="sm"
                style="flex-shrink:0;opacity:.55;width:13px;height:13px">
        </n-icon>
      }

      <!-- Label -->
      <span style="font-size:13px"><n-match-text [text]="node.label" [query]="query" /></span>
    </div>

    <!-- Children container with animated open/close -->
    @if (hasChildren) {
      <div
        class="nn-tr-kids"
        role="group"
        [class.open]="node.expanded"
        [attr.inert]="node.expanded ? null : ''"
      >
        <div class="nn-tr-clip">
          @for (child of node.children; track child; let index = $index) {
            <n-tree-node
              [node]="child"
              [depth]="depth + 1"
              [position]="index + 1"
              [setSize]="node.children!.length"
              [tabStop]="tabStop"
              [selected]="selected"
              [query]="query"
              (nodeSelected)="nodeSelected.emit($event)"
              (nodeFocused)="nodeFocused.emit($event)"
            ></n-tree-node>
          }
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NTreeNodeComponent<T = any> {
  /** Node to render. */
  @Input() node!: NTreeNode<T>;
  /** Level of the node, starting at 0. */
  @Input() depth = 0;
  /** Position among its siblings, starting at 1. */
  @Input() position = 1;
  /** Number of siblings, including the node. */
  @Input() setSize = 1;
  /** Node that receives focus with the Tab key. */
  @Input() tabStop: NTreeNode<T> | null = null;
  /** Selected node of the tree. */
  @Input() selected: NTreeNode<T> | null = null;
  /** Text of the filter, marked in the labels. */
  @Input() query = '';
  /** Emitted with the node that the user selects. */
  @Output() nodeSelected = new EventEmitter<NTreeNode<T>>();
  /** Emitted with the node that receives focus. */
  @Output() nodeFocused = new EventEmitter<NTreeNode<T>>();

  private cdr = inject(ChangeDetectorRef);

  get hasChildren(): boolean {
    return !!this.node.children && this.node.children.length > 0;
  }

  get currentIcon(): string | undefined {
    if (!this.hasChildren) return this.node.icon;
    return this.node.expanded
      ? (this.node.expandedIcon || this.node.icon)
      : (this.node.collapsedIcon || this.node.icon);
  }

  toggle(): void {
    if (this.hasChildren) {
      this.node.expanded = !this.node.expanded;
      this.cdr.markForCheck();
    }
  }

  protected handleClick(): void {
    this.toggle();
    this.nodeSelected.emit(this.node);
  }

  protected handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      this.handleClick();
    } else if (
      this.hasChildren &&
      logicalKey(event, event.target as Element) ===
        (this.node.expanded ? 'ArrowLeft' : 'ArrowRight')
    ) {
      this.toggle();
    } else {
      // The tree moves focus between rows.
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }
}

/* ── Root tree container ── */
/** Hierarchical list whose branches expand and collapse. */
@Component({
  selector: 'n-tree',
  standalone: true,
  imports: [NTreeNodeComponent, NIcon],
  template: `
    <div class="nn-tree">
      @if (filter || showControls) {
        <div class="nn-tree-toolbar">
          @if (filter) {
            <div class="nn-tree-search">
              <n-icon name="search" size="xs" class="nn-tree-search-ico" aria-hidden="true"></n-icon>
              <input
                type="text"
                class="nn-tree-search-input"
                [value]="filterQuery()"
                [placeholder]="filterPlaceholder"
                [attr.aria-label]="t.filterTreeNodes"
                (input)="filterQuery.set($any($event.target).value)"
              />
            </div>
          }
          @if (showControls) {
            <div class="nn-tree-actions">
              <button type="button" class="nn-tree-btn" (click)="setAllExpanded(true)">{{ t.expandAll }}</button>
              <button type="button" class="nn-tree-btn" (click)="setAllExpanded(false)">{{ t.collapseAll }}</button>
            </div>
          }
        </div>
      }

      @if (filteredNodes().length) {
        <div
          role="tree"
          [attr.aria-label]="ariaLabel"
          (keydown)="handleKeydown($event)"
        >
          @for (node of filteredNodes(); track node; let index = $index) {
            <n-tree-node
              [node]="node"
              [depth]="0"
              [position]="index + 1"
              [setSize]="filteredNodes().length"
              [tabStop]="tabStop()"
              [selected]="selectedRow()"
              [query]="filterQuery()"
              (nodeSelected)="handleSelect($event)"
              (nodeFocused)="focusedNode = $event"
            ></n-tree-node>
          }
        </div>
      }
      @if (filter) {
        <div class="nn-tree-empty" role="status">
          @if (filterQuery().trim() && !filteredNodes().length) {
            {{ t.noMatchingNodes }}
          }
        </div>
      }
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .nn-tree { font-size: 13px; }
    .nn-tree-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .nn-tree-search {
      position: relative;
      flex: 1;
      min-width: 160px;
    }
    .nn-tree-search-ico {
      position: absolute;
      inset-inline-start: 9px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--n-text-3);
      pointer-events: none;
    }
    /* Two classes, so that the global input styles do not win. */
    .nn-tree-search .nn-tree-search-input {
      width: 100%;
      height: 32px;
      min-height: var(--n-touch-target, auto);
      padding: 0;
      padding-inline: 28px 10px;
      border-radius: var(--n-radius-sm, 8px);
      border: 1px solid var(--n-field-border);
      background: var(--n-field-bg);
      color: var(--n-text-1);
      font: inherit;
      font-size: 12.5px;
      outline: none;
      box-sizing: border-box;
    }
    .nn-tree-search .nn-tree-search-input:focus {
      border-color: var(--n-field-border-focus);
      box-shadow: var(--n-focus-ring);
    }
    .nn-tree-actions {
      display: inline-flex;
      gap: 6px;
    }
    .nn-tree-btn {
      height: 30px;
      padding: 0 9px;
      border-radius: 6px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-2);
      color: var(--n-text-2);
      font-size: 11.5px;
      cursor: pointer;
      min-height: var(--n-touch-target, auto);
    }
    @media (hover: hover) {
      .nn-tree-btn:hover {
        background: rgb(var(--n-ink) / 0.06);
        color: var(--n-text-1);
      }
    }

    .nn-tr-row {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 8px;
      border-radius: var(--n-radius-sm, 8px);
      cursor: pointer;
      transition: background 120ms;
      min-height: var(--n-touch-target, auto);
      box-sizing: border-box;
    }
    @media (hover: hover) {
      .nn-tr-row:hover { background: rgb(var(--n-ink) / 0.04); }
    }
    .nn-tr-row:focus-visible {
      outline: 2px solid var(--n-color-primary-bright);
      outline-offset: -2px;
    }
    .nn-tr-row.on {
      background: var(--n-color-primary-alpha-10, rgba(66,133,244,.1));
      color: var(--n-color-primary-bright);
    }

    .nn-tr-toggle {
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: transform 200ms;
      color: var(--n-text-4);
    }
    .nn-tr-toggle.open {
      transform: rotate(calc(90deg * var(--n-dir, 1)));
      color: var(--n-text-2);
    }
    .nn-tr-toggle.leaf {
      opacity: 0;
      pointer-events: none;
    }

    /* Grid rows open to the height of any branch. */
    .nn-tr-kids {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 280ms cubic-bezier(0,0,.2,1);
    }
    .nn-tr-kids.open { grid-template-rows: 1fr; }
    .nn-tr-clip {
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }

    .nn-tree-empty:not(:empty) {
      padding: 12px 8px;
      color: var(--n-text-3);
    }

    @media (prefers-reduced-motion: reduce) {
      .nn-tr-kids,
      .nn-tr-toggle {
        transition: none;
      }
    }
  `],
})
export class NTree<T = any> {
  protected readonly t = injectNeuralMessages();
  /** Array of NTreeNode objects representing the tree structure. */
  @Input() data: NTreeNode<T>[] = [];
  /** Enables live subtree-aware search filter. */
  @Input({ transform: booleanAttribute }) filter = false;
  /** Text shown in the empty filter field. */
  @Input() filterPlaceholder = this.t.filterNodes;
  /** Shows Expand all / Collapse toolbar buttons. */
  @Input({ transform: booleanAttribute }) showControls = false;
  /** Accessible name for screen readers. */
  @Input() ariaLabel = this.t.tree;
  /** Selected node, one of the objects in `data`. */
  readonly selection = model<NTreeNode<T> | null>(null);
  /** Emitted with the node that the user selects. */
  @Output() nodeSelect = new EventEmitter<NTreeNode<T>>();

  protected readonly filterQuery = signal('');
  protected focusedNode: NTreeNode<T> | null = null;
  private filterCache?: {
    data: NTreeNode<T>[];
    query: string;
    nodes: NTreeNode<T>[];
  };
  private readonly cdr = inject(ChangeDetectorRef);
  // Filtering renders copies of matching nodes; selection reports the originals.
  private readonly originals = new WeakMap<NTreeNode<T>, NTreeNode<T>>();

  protected handleSelect(node: NTreeNode<T>): void {
    const original = this.originals.get(node) ?? node;
    this.selection.set(original);
    this.nodeSelect.emit(original);
  }

  /** The selected node as it is on screen: itself, or its copy in a filter. */
  protected selectedRow(): NTreeNode<T> | null {
    const selection = this.selection();
    const find = (nodes: NTreeNode<T>[]): NTreeNode<T> | null => {
      for (const node of nodes) {
        const match =
          (this.originals.get(node) ?? node) === selection
            ? node
            : find(node.children ?? []);
        if (match) {
          return match;
        }
      }
      return null;
    };
    return selection && find(this.filteredNodes());
  }

  setAllExpanded(expanded: boolean): void {
    const walk = (nodes: NTreeNode<T>[]) => {
      for (const n of nodes) {
        if (n.children?.length) {
          n.expanded = expanded;
          walk(n.children);
        }
      }
    };
    walk(this.data);
    walk(this.filteredNodes());
    this.cdr.markForCheck();
  }

  /**
   * Keeps one visible row in the tab order: the last focused one, the selected
   * one or the first.
   */
  protected tabStop(): NTreeNode<T> | null {
    const nodes = this.filteredNodes();
    const isVisible = (row: NTreeNode<T> | null, list = nodes): boolean =>
      !!row &&
      list.some(
        (node) =>
          node === row ||
          (!!node.expanded && isVisible(row, node.children ?? [])),
      );
    return (
      [this.focusedNode, this.selectedRow()].find((row) => isVisible(row)) ??
      nodes[0] ??
      null
    );
  }

  protected handleKeydown(event: KeyboardEvent): void {
    const rows = Array.from(
      (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
        '[role="treeitem"]',
      ),
    ).filter((row) => !row.closest('[inert]'));
    const index = rows.indexOf(event.target as HTMLElement);
    if (index < 0) {
      return;
    }

    const level = (row: HTMLElement) => Number(row.getAttribute('aria-level'));
    let next: HTMLElement | undefined;
    switch (logicalKey(event, rows[index])) {
      case 'ArrowDown':
        next = rows[index + 1];
        break;
      case 'ArrowUp':
        next = rows[index - 1];
        break;
      case 'Home':
        next = rows[0];
        break;
      case 'End':
        next = rows[rows.length - 1];
        break;
      case 'ArrowRight':
        if (rows[index + 1] && level(rows[index + 1]) > level(rows[index])) {
          next = rows[index + 1];
        }
        break;
      case 'ArrowLeft':
        next = rows
          .slice(0, index)
          .reverse()
          .find((row) => level(row) < level(rows[index]));
        break;
      default:
        return;
    }
    event.preventDefault();
    next?.focus();
  }

  protected filteredNodes(): NTreeNode<T>[] {
    const q = this.filterQuery().trim();
    if (!q) return this.data;
    if (this.filterCache?.data === this.data && this.filterCache.query === q) {
      return this.filterCache.nodes;
    }

    const filterTree = (nodes: NTreeNode<T>[]): NTreeNode<T>[] => {
      const out: NTreeNode<T>[] = [];
      for (const n of nodes) {
        const kids = n.children ? filterTree(n.children) : [];
        if (matchesQuery(n.label, q) || kids.length > 0) {
          const copy = {
            ...n,
            expanded: kids.length > 0 ? true : n.expanded,
            children: kids.length > 0 ? kids : n.children,
          };
          this.originals.set(copy, n);
          out.push(copy);
        }
      }
      return out;
    };
    const nodes = filterTree(this.data);
    // Reuse the copies between checks so rows keep their focus and expanded state.
    this.filterCache = { data: this.data, query: q, nodes };
    return nodes;
  }
}
