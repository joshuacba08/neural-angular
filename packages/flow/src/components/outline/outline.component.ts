import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  viewChild,
} from '@angular/core';
import {
  foldText,
  getFlowOutline,
  type NFlowOutlineItem,
  type NFlowPanelPosition,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';

/** Height of a row, which the styles also have. */
const ROW = 30;
/** Rows out of sight that are also on the page. */
const EXTRA = 6;

interface Row {
  readonly item: NFlowOutlineItem;
  readonly parent: string | null;
  readonly level: number;
  readonly size: number;
  readonly position: number;
  readonly expanded: boolean | null;
}

/**
 * The diagram as a list with levels: its nodes in reading order, the ones
 * inside groups and lanes, and the connections of each one. It is another way
 * to read and go through the graph, also with a screen reader.
 */
@Component({
  selector: 'n-flow-outline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]':
      '"nf-palette nf-outline" + (flow() ? "" : " nf-panel nf-panel--" + position())',
    '[class.nf-palette--closed]': 'collapsed()',
    role: 'region',
    '[attr.aria-label]': 't.outline',
    'data-nf-nodrag': 'true',
    '(pointerdown)': '$event.stopPropagation()',
  },
  template: `
    <div class="nf-palette__head">
      <button
        type="button"
        class="nf-palette__toggle"
        [attr.aria-expanded]="!collapsed()"
        (click)="collapsed.set(!collapsed())"
      >
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M3.5 6 8 10.5 12.5 6"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        {{ t.outline }}
      </button>
    </div>
    @if (!collapsed()) {
      <div
        #tree
        class="nf-outline__tree"
        role="tree"
        tabindex="0"
        [attr.aria-label]="t.outline"
        [attr.aria-activedescendant]="activeIndex() >= 0 ? rowId(activeIndex()) : null"
        (scroll)="scrollTop.set(tree.scrollTop)"
        (focus)="showActive()"
        (keydown)="onKeyDown($event)"
      >
        <div role="presentation" class="nf-outline__space" [style.height.px]="rows().length * 30">
          @for (entry of rendered(); track entry.row.item.key) {
            @let row = entry.row;
            <div
              role="treeitem"
              class="nf-outline__row"
              [class.nf-outline__row--active]="entry.index === activeIndex()"
              [class.nf-outline__row--selected]="isSelected(row.item)"
              [class.nf-outline__row--edge]="row.item.kind === 'edge'"
              [id]="rowId(entry.index)"
              [style.top.px]="entry.index * 30"
              [style.padding-inline-start.px]="4 + (row.level - 1) * 14"
              [attr.aria-level]="row.level"
              [attr.aria-setsize]="row.size"
              [attr.aria-posinset]="row.position"
              [attr.aria-expanded]="row.expanded"
              [attr.aria-selected]="isSelected(row.item)"
              [attr.aria-label]="nameOf(row.item)"
              (click)="onClick(row)"
            >
              <span
                class="nf-outline__arrow"
                aria-hidden="true"
                [class.nf-outline__arrow--open]="row.expanded"
                (click)="onArrowClick($event, row)"
              >
                @if (row.expanded !== null) {
                  <svg viewBox="0 0 16 16" width="12" height="12">
                    <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                }
              </span>
              <span class="nf-outline__text" aria-hidden="true">{{ textOf(row.item) }}</span>
            </div>
          }
        </div>
        @if (rows().length === 0) {
          <p class="nf-palette__empty">{{ t.emptyDiagram }}</p>
        }
      </div>
    }
  `,
})
export class NFlowOutlineComponent {
  protected readonly t = injectNFlowMessages();
  private readonly ownStore = inject(NFlowStore, { optional: true });
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tree = viewChild<ElementRef<HTMLElement>>('tree');

  /** Place inside the canvas. */
  readonly position = input<NFlowPanelPosition>('top-left');
  /** Whether only the title is in sight. */
  readonly collapsed = model(false);
  /** Flow to list, when the panel is out of it: `<n-flow #flow>`. */
  readonly flow = input<{ readonly store: NFlowStore } | undefined>(undefined);

  protected readonly store = computed(() => {
    const store = this.flow()?.store ?? this.ownStore;
    if (!store) {
      throw new Error(
        'Put <n-flow-outline> inside <n-flow>, or give it the flow: <n-flow-outline [flow]="flow" />.',
      );
    }
    return store;
  });

  protected readonly scrollTop = signal(0);
  private readonly activeKey = signal<string | null>(null);
  /** Elements that people have opened or closed. */
  private readonly toggled = signal<ReadonlySet<string>>(new Set());
  private typed = '';
  private typedAt = 0;

  /** It waits for the end of a drag, in which the order can change all the time. */
  private readonly outline = linkedSignal<
    readonly NFlowOutlineItem[] | null,
    readonly NFlowOutlineItem[]
  >({
    source: () => {
      const store = this.store();
      return store.draggingNodeIds().size > 0
        ? null
        : getFlowOutline(store.nodes(), store.edges(), {
            absolutePositions: store.absolutePositions(),
            hiddenNodeIds: store.effectiveHiddenNodeIds(),
            measured: store.nodeMeasurements(),
          });
    },
    computation: (items, previous) => items ?? previous?.value ?? [],
  });

  protected readonly rows = computed<readonly Row[]>(() => {
    const rows: Row[] = [];
    const toggled = this.toggled();
    const add = (
      items: readonly NFlowOutlineItem[],
      level: number,
      parent: string | null,
    ): void => {
      items.forEach((item, index) => {
        const { key, children } = item;
        // The connections of a node are there when people ask for them.
        const opens = children.some(({ kind }) => kind !== 'edge');
        const expanded =
          children.length === 0 ? null : opens !== toggled.has(key);
        rows.push({
          item,
          parent,
          level,
          size: items.length,
          position: index + 1,
          expanded,
        });
        if (expanded) {
          add(children, level + 1, key);
        }
      });
    };
    add(this.outline(), 1, null);
    return rows;
  });

  protected readonly activeIndex = computed(() => {
    const rows = this.rows();
    const key = this.activeKey();
    const index = rows.findIndex(({ item }) => item.key === key);
    return index < 0 ? Math.min(0, rows.length - 1) : index;
  });

  protected readonly rendered = computed(() => {
    const rows = this.rows();
    const first = Math.max(0, Math.floor(this.scrollTop() / ROW) - EXTRA);
    // No canvas has room for more than these.
    const last = Math.min(rows.length, first + 40 + EXTRA * 2);
    const active = this.activeIndex();
    const indexes = Array.from({ length: Math.max(0, last - first) }, (_, i) => first + i);
    if (active >= 0 && (active < first || active >= last)) {
      // A screen reader has to find the active one.
      indexes.push(active);
    }
    return indexes.map((index) => ({ index, row: rows[index] }));
  });

  private readonly selectedEdgeIds = computed(
    () => new Set(this.store().selectedEdges().map(({ id }) => id)),
  );
  private readonly selectedNodeIds = computed(
    () => new Set(this.store().selectedNodes().map(({ id }) => id)),
  );

  protected rowId(index: number): string {
    return `${this.store().instanceId}-outline-${index}`;
  }

  protected isSelected(item: NFlowOutlineItem): boolean {
    switch (item.kind) {
      case 'edge':
        return this.selectedEdgeIds().has(item.edge.id);
      case 'node':
        return this.selectedNodeIds().has(item.node.id);
      default:
        return false;
    }
  }

  protected textOf(item: NFlowOutlineItem): string {
    if (item.kind === 'lane') {
      return item.lane.label;
    }
    if (item.kind === 'node') {
      return this.store().nodeLabel(item.node.id);
    }
    const { edge, direction } = item;
    const other = this.store().nodeLabel(
      direction === 'out' ? edge.target : edge.source,
    );
    return `${direction === 'out' ? '→' : '←'} ${other}${edge.label ? ` · ${edge.label}` : ''}`;
  }

  protected nameOf(item: NFlowOutlineItem): string {
    if (item.kind === 'lane') {
      return `${this.t.lane} ${item.lane.label}`;
    }
    if (item.kind === 'node') {
      return this.store().nodeLabel(item.node.id);
    }
    const { edge, direction } = item;
    const name =
      direction === 'out'
        ? this.t.connectionTo(this.store().nodeLabel(edge.target))
        : this.t.connectionFrom(this.store().nodeLabel(edge.source));
    return edge.label ? `${name}, ${edge.label}` : name;
  }

  protected onClick(row: Row): void {
    this.activeKey.set(row.item.key);
    this.show(row.item);
  }

  protected onArrowClick(event: Event, row: Row): void {
    if (row.expanded !== null) {
      event.stopPropagation();
      this.activeKey.set(row.item.key);
      this.toggle(row);
    }
  }

  private toggle({ item: { key } }: Row): void {
    this.toggled.update((keys) => {
      const next = new Set(keys);
      if (!next.delete(key)) {
        next.add(key);
      }
      return next;
    });
  }

  private show(item: NFlowOutlineItem): void {
    const store = this.store();
    store.measureContainer();
    store.showItem(
      item.kind === 'edge'
        ? { kind: 'edge', id: item.edge.id }
        : { kind: 'node', id: item.node.id },
    );
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const rows = this.rows();
    const index = this.activeIndex();
    const row = rows[index];
    if (!row || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    let next = index;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(rows.length - 1, index + 1);
        break;
      case 'ArrowUp':
        next = Math.max(0, index - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = rows.length - 1;
        break;
      case 'PageDown':
        next = Math.min(rows.length - 1, index + 10);
        break;
      case 'PageUp':
        next = Math.max(0, index - 10);
        break;
      case 'ArrowRight':
        if (row.expanded === false) {
          this.toggle(row);
        } else if (row.expanded) {
          next = index + 1;
        }
        break;
      case 'ArrowLeft':
        if (row.expanded) {
          this.toggle(row);
        } else if (row.parent) {
          next = rows.findIndex(({ item }) => item.key === row.parent);
        }
        break;
      case ' ':
        this.show(row.item);
        break;
      case 'Enter':
        this.show(row.item);
        this.focusFlow();
        break;
      default:
        if (event.key.length !== 1) {
          return;
        }
        next = this.findTyped(event, rows, index);
    }
    event.preventDefault();
    event.stopPropagation();
    this.activeKey.set(rows[next].item.key);
    this.showActive();
  }

  /** Goes to the next row that starts with the letters that people type. */
  private findTyped(
    event: KeyboardEvent,
    rows: readonly Row[],
    index: number,
  ): number {
    const isNew = event.timeStamp - this.typedAt > 600;
    this.typed = (isNew ? '' : this.typed) + foldText(event.key);
    this.typedAt = event.timeStamp;
    for (let i = isNew ? 1 : 0; i <= rows.length; i++) {
      const at = (index + i) % rows.length;
      const { item } = rows[at];
      if (item.kind !== 'edge' && foldText(this.textOf(item)).startsWith(this.typed)) {
        return at;
      }
    }
    return index;
  }

  protected showActive(): void {
    const tree = this.tree()?.nativeElement;
    const top = this.activeIndex() * ROW;
    if (!tree || top < 0) {
      return;
    }
    if (top < tree.scrollTop) {
      tree.scrollTop = top;
    } else if (top + ROW > tree.scrollTop + tree.clientHeight) {
      tree.scrollTop = top + ROW - tree.clientHeight;
    }
    this.scrollTop.set(tree.scrollTop);
  }

  private focusFlow(): void {
    const { instanceId } = this.store();
    [...this.host.ownerDocument.querySelectorAll<HTMLElement>('.nf-flow')]
      .find((element) => element.dataset['flowId'] === instanceId)
      ?.focus({ preventScroll: true });
  }
}
