import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewEncapsulation,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NIcon } from '../icon/icon.component.js';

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
@Component({
  selector: 'n-tree-node',
  standalone: true,
  imports: [CommonModule, NIcon],
  template: `
    <div
      class="nn-tr-row"
      [class.on]="node.expanded && hasChildren"
      [style.padding-left.px]="depth * 18 + 8"
      (click)="toggle()"
    >
      <!-- Toggle chevron (hidden on leaves) -->
      <span class="nn-tr-toggle" [class.open]="node.expanded" [class.leaf]="!hasChildren">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
             width="12" height="12">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </span>

      <!-- Node icon -->
      <n-icon *ngIf="currentIcon" [name]="currentIcon" size="sm"
              style="flex-shrink:0;opacity:.55;width:13px;height:13px">
      </n-icon>

      <!-- Label -->
      <span style="font-size:13px">{{ node.label }}</span>
    </div>

    <!-- Children container with animated open/close -->
    <div class="nn-tr-kids" [class.open]="node.expanded" *ngIf="hasChildren">
      <n-tree-node
        *ngFor="let child of node.children"
        [node]="child"
        [depth]="depth + 1"
      ></n-tree-node>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NTreeNodeComponent<T = any> {
  @Input() node!: NTreeNode<T>;
  @Input() depth = 0;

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
}

/* ── Root tree container ── */
@Component({
  selector: 'n-tree',
  standalone: true,
  imports: [CommonModule, NTreeNodeComponent, NIcon],
  template: `
    <div class="nn-tree">
      <div class="nn-tree-toolbar" *ngIf="filter || showControls">
        <div class="nn-tree-search" *ngIf="filter">
          <n-icon name="search" size="xs" class="nn-tree-search-ico" aria-hidden="true"></n-icon>
          <input
            type="text"
            class="nn-tree-search-input"
            [value]="filterQuery()"
            [placeholder]="filterPlaceholder"
            aria-label="Filter tree nodes"
            (input)="filterQuery.set($any($event.target).value)"
          />
        </div>
        <div class="nn-tree-actions" *ngIf="showControls">
          <button type="button" class="nn-tree-btn" (click)="setAllExpanded(true)">Expand all</button>
          <button type="button" class="nn-tree-btn" (click)="setAllExpanded(false)">Collapse</button>
        </div>
      </div>

      <n-tree-node
        *ngFor="let node of filteredNodes()"
        [node]="node"
        [depth]="0"
      ></n-tree-node>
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
      left: 9px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--n-text-3);
      pointer-events: none;
    }
    .nn-tree-search-input {
      width: 100%;
      height: 32px;
      padding: 0 10px 0 28px;
      border-radius: var(--n-radius-sm, 8px);
      border: 1px solid var(--n-field-border);
      background: var(--n-field-bg);
      color: var(--n-text-1);
      font: inherit;
      font-size: 12.5px;
      outline: none;
      box-sizing: border-box;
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
    }
    .nn-tree-btn:hover {
      background: rgba(255,255,255,.06);
      color: var(--n-text-1);
    }

    .nn-tr-row {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 8px;
      border-radius: var(--nn-r-sm, 8px);
      cursor: pointer;
      transition: background 120ms;
    }
    .nn-tr-row:hover { background: rgba(255,255,255,.04); }
    .nn-tr-row.on {
      background: rgba(66,133,244,.1);
      color: var(--nn-blue-bright, #669DF6);
    }

    .nn-tr-toggle {
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: transform 200ms;
      color: var(--nn-t4, rgba(255,255,255,.16));
    }
    .nn-tr-toggle.open {
      transform: rotate(90deg);
      color: var(--nn-t2, rgba(255,255,255,.58));
    }
    .nn-tr-toggle.leaf {
      opacity: 0;
      pointer-events: none;
    }

    .nn-tr-kids {
      overflow: hidden;
      max-height: 0;
      transition: max-height 280ms cubic-bezier(0,0,.2,1);
    }
    .nn-tr-kids.open { max-height: 600px; }
  `],
})
export class NTree<T = any> {
  @Input() data: NTreeNode<T>[] = [];
  @Input() filter = false;
  @Input() filterPlaceholder = 'Filter nodes...';
  @Input() showControls = false;
  @Output() nodeSelect = new EventEmitter<NTreeNode<T>>();

  protected readonly filterQuery = signal('');
  private readonly cdr = inject(ChangeDetectorRef);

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
    this.cdr.markForCheck();
  }

  protected filteredNodes(): NTreeNode<T>[] {
    const q = this.filterQuery().trim().toLowerCase();
    if (!q) return this.data;

    const filterTree = (nodes: NTreeNode<T>[]): NTreeNode<T>[] => {
      const out: NTreeNode<T>[] = [];
      for (const n of nodes) {
        const kids = n.children ? filterTree(n.children) : [];
        if (n.label.toLowerCase().includes(q) || kids.length > 0) {
          out.push({
            ...n,
            expanded: kids.length > 0 ? true : n.expanded,
            children: kids.length > 0 ? kids : n.children,
          });
        }
      }
      return out;
    };
    return filterTree(this.data);
  }
}
