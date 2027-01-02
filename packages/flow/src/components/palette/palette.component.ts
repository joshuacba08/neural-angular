import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  N_FLOW_SHAPES,
  foldText,
  getShapeDefinition,
  getShapePath,
  type NFlowNode,
  type NFlowPanelPosition,
  type NFlowPoint,
  type NFlowQuickAddItem,
  type NFlowShapeDefinition,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import type { NFlowMessages } from '../../i18n/flow-messages.js';
import { NFlowStore } from '../../store/flow.store.js';
import { focusCanvas } from '../../utils/focus.js';
import {
  FlowIconComponent,
  createShapeIcon,
  type FlowIcon,
} from '../fields/icon.component.js';

interface PaletteEntry {
  readonly item: NFlowQuickAddItem;
  readonly icon: FlowIcon | null;
  readonly category: string;
}

/** Name of a shape for people. */
export function getShapeLabel(
  shape: NFlowShapeDefinition,
  t: NFlowMessages,
): string {
  return (
    shape.label ??
    (Object.hasOwn(t.shapes, shape.name)
      ? t.shapes[shape.name as keyof typeof t.shapes]
      : shape.name)
  );
}

/** Shapes of the flow with the ones of the application, which can replace them. */
export function getAllShapes(
  own: readonly NFlowShapeDefinition[],
): readonly NFlowShapeDefinition[] {
  const names = new Set(own.map((shape) => shape.name));
  return [...N_FLOW_SHAPES.filter((shape) => !names.has(shape.name)), ...own];
}

/**
 * Nodes that people drag to the canvas, or add with a click or a key. It has
 * the shapes of the flow, yours, and the kinds of node that you give it.
 */
@Component({
  selector: 'n-flow-palette',
  standalone: true,
  imports: [FlowIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]':
      '"nf-palette" + (flow() ? "" : " nf-panel nf-panel--" + position())',
    '[class.nf-palette--closed]': 'collapsed()',
    role: 'region',
    '[attr.aria-label]': 't.palette',
    'data-nf-nodrag': 'true',
    '(pointerdown)': '$event.stopPropagation()',
    '(keydown)': 'onKeyDown($event)',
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
        {{ t.palette }}
      </button>
      @if (!collapsed() && drawable()) {
        <button
          type="button"
          class="nf-palette__draw"
          [attr.aria-pressed]="drawMode()"
          [attr.aria-label]="t.drawOnCanvas"
          [title]="t.drawOnCanvas"
          (click)="toggleDrawMode()"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M4 20l1-4L16.5 4.5l3 3L8 19l-4 1M14 7l3 3"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      }
    </div>
    @if (!collapsed()) {
      @if (searchable()) {
        <input
          #search
          class="nf-field__input nf-palette__search"
          autocomplete="off"
          spellcheck="false"
          [attr.aria-label]="t.searchPalette"
          [placeholder]="t.searchPalette"
          [value]="query()"
          (input)="query.set(search.value)"
        />
      }
      <div class="nf-palette__list">
        @for (group of groups(); track group.name) {
          <div class="nf-palette__group" role="group" [attr.aria-label]="group.name">
            <div class="nf-palette__title" aria-hidden="true">{{ group.name }}</div>
            <div class="nf-palette__items">
              @for (entry of group.entries; track entry.item.id) {
                <button
                  type="button"
                  class="nf-palette__item"
                  [class.nf-palette__item--drawing]="
                    store().drawing()?.id === entry.item.id
                  "
                  [attr.data-item]="entry.item.id"
                  [attr.aria-pressed]="
                    drawMode() ? store().drawing()?.id === entry.item.id : null
                  "
                  [disabled]="!store().interactive()"
                  [title]="entry.item.subtitle ?? ''"
                  [tabindex]="entry.item.id === tabStop() ? 0 : -1"
                  (focus)="lastFocused.set(entry.item.id)"
                  (pointerdown)="onDown($event, entry)"
                  (pointermove)="onMove($event)"
                  (pointerup)="onUp($event)"
                  (pointercancel)="stopDrag()"
                  (click)="onClick(entry.item)"
                >
                  @if (entry.icon; as icon) {
                    <n-flow-icon [icon]="icon" />
                  } @else {
                    <span class="nf-palette__letter" aria-hidden="true">{{
                      entry.item.label.charAt(0)
                    }}</span>
                  }
                  <span class="nf-palette__label">{{ entry.item.label }}</span>
                </button>
              }
            </div>
          </div>
        } @empty {
          <p class="nf-palette__empty" role="status">{{ t.noMatchingNodes }}</p>
        }
      </div>
      <p class="nf-palette__hint">{{ drawMode() ? t.drawHint : t.paletteHint }}</p>
    }
    @if (ghost(); as node) {
      <div
        #ghostBox
        class="nf-palette-ghost"
        popover="manual"
        aria-hidden="true"
        [class.nf-palette-ghost--out]="!node.inside"
        [style.width.px]="node.width"
        [style.height.px]="node.height"
        [style.left.px]="node.x - node.width / 2"
        [style.top.px]="node.y - node.height / 2"
      >
        <svg width="100%" height="100%">
          <path [attr.d]="node.path" />
          <path [attr.d]="node.details" fill="none" />
        </svg>
        <span>{{ node.label }}</span>
      </div>
    }
  `,
})
export class NFlowPaletteComponent {
  protected readonly t = injectNFlowMessages();
  private readonly ownStore = inject(NFlowStore, { optional: true });
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly ghostBox = viewChild<ElementRef<HTMLElement>>('ghostBox');

  /** Kinds of node of your application. The same list works in the quick add menu. */
  readonly items = input<readonly NFlowQuickAddItem[]>([]);
  /** Also shows the shapes of the flow and the ones in its `shapes` input. */
  readonly shapes = input(true, { transform: booleanAttribute });
  /** Shows the field to search. */
  readonly searchable = input(true, { transform: booleanAttribute });
  /** Shows the button to draw the nodes on the canvas. */
  readonly drawable = input(true, { transform: booleanAttribute });
  /** Whether only the title is in sight. */
  readonly collapsed = model(false);
  /** Place inside the canvas. */
  readonly position = input<NFlowPanelPosition>('top-left');
  /** Flow that gets the nodes, when the palette is out of it: `<n-flow #flow>`. */
  readonly flow = input<{ readonly store: NFlowStore } | undefined>(undefined);
  /** Emits the chosen item and its new node. */
  readonly itemAdded = output<{ item: NFlowQuickAddItem; node: NFlowNode }>();

  protected readonly store = computed(() => {
    const store = this.flow()?.store ?? this.ownStore;
    if (!store) {
      throw new Error(
        'Put <n-flow-palette> inside <n-flow>, or give it the flow: <n-flow-palette [flow]="flow" />.',
      );
    }
    return store;
  });

  protected readonly query = signal('');
  protected readonly drawMode = signal(false);
  protected readonly lastFocused = signal<string | null>(null);
  protected readonly ghost = signal<
    | (NFlowPoint & {
        width: number;
        height: number;
        path: string;
        details: string;
        label: string;
        inside: boolean;
      })
    | null
  >(null);
  private drag: { item: NFlowQuickAddItem; start: NFlowPoint } | null = null;
  /** The browser sends a click after a drag too. */
  private skipsClick = false;

  private readonly entries = computed<readonly PaletteEntry[]>(() => {
    const own = this.store().shapes();
    const items = this.items().map((item): PaletteEntry => ({
      item,
      category: item.category ?? this.t.nodesCategory,
      icon: item.icon
        ? { viewBox: '0 0 24 24', paths: [{ d: item.icon }] }
        : item.type === 'shape'
          ? createShapeIcon(getShapeDefinition(item.appearance?.shape, own))
          : null,
    }));
    if (!this.shapes()) {
      return items;
    }
    const shapes = getAllShapes(own).map((shape): PaletteEntry => {
      const label = getShapeLabel(shape, this.t);
      return {
        item: {
          id: shape.name,
          type: 'shape',
          label: label.charAt(0).toUpperCase() + label.slice(1),
          appearance: { shape: shape.name },
          defaultData: { title: label.charAt(0).toUpperCase() + label.slice(1) },
        },
        category: shape.category ?? this.t.shapesCategory,
        icon: createShapeIcon(shape),
      };
    });
    return [...items, ...shapes];
  });

  protected readonly groups = computed(() => {
    const words = foldText(this.query()).split(/\s+/).filter(Boolean);
    const groups = new Map<string, PaletteEntry[]>();
    for (const entry of this.entries()) {
      const { item, category } = entry;
      const text = foldText(
        [item.label, item.subtitle, category, item.badge, ...(item.keywords ?? [])].join(' '),
      );
      if (words.every((word) => text.includes(word))) {
        groups.set(category, [...(groups.get(category) ?? []), entry]);
      }
    }
    return [...groups].map(([name, entries]) => ({ name, entries }));
  });

  /** Only one item is in the order of Tab. The arrows go to the other ones. */
  protected readonly tabStop = computed(() => {
    const ids = this.groups().flatMap((g) => g.entries.map((e) => e.item.id));
    const last = this.lastFocused();
    return last && ids.includes(last) ? last : (ids[0] ?? null);
  });

  constructor() {
    // In the top layer, nothing of the page cuts it.
    afterRenderEffect(() => this.ghostBox()?.nativeElement.showPopover?.());

    const { ownerDocument } = this.host;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.drag) {
        event.preventDefault();
        event.stopPropagation();
        this.skipsClick = true;
        this.stopDrag();
      }
    };
    ownerDocument.addEventListener('keydown', onEscape, { capture: true });
    inject(DestroyRef).onDestroy(() =>
      ownerDocument.removeEventListener('keydown', onEscape, { capture: true }),
    );
  }

  protected toggleDrawMode(): void {
    this.drawMode.update((on) => !on);
    this.store().stopDrawing();
  }

  protected onClick(item: NFlowQuickAddItem): void {
    if (this.skipsClick) {
      this.skipsClick = false;
      return;
    }
    const store = this.store();
    if (!this.drawMode()) {
      this.add(item);
    } else if (store.drawing()?.id === item.id) {
      store.stopDrawing();
    } else {
      store.startDrawing(item);
    }
  }

  private add(item: NFlowQuickAddItem, position?: NFlowPoint): void {
    const store = this.store();
    store.measureContainer();
    const node = store.insertItem(item, { position });
    if (node) {
      this.itemAdded.emit({ item, node });
    }
  }

  protected onDown(event: PointerEvent, { item }: PaletteEntry): void {
    this.skipsClick = false;
    if (event.button === 0 && !this.drawMode()) {
      this.drag = { item, start: { x: event.clientX, y: event.clientY } };
      // A fast pointer leaves the button before its first move.
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    }
  }

  protected onMove(event: PointerEvent): void {
    const { drag } = this;
    if (!drag) {
      return;
    }
    const at = { x: event.clientX, y: event.clientY };
    const store = this.store();
    if (!this.ghost()) {
      if (Math.hypot(at.x - drag.start.x, at.y - drag.start.y) < 5) {
        return;
      }
      store.measureContainer();
    }
    const { zoom } = store.viewport();
    const size = store.getItemSize(drag.item);
    const scaled = { width: size.width * zoom, height: size.height * zoom };
    const shape = getShapeDefinition(
      drag.item.type === 'shape' ? drag.item.appearance?.shape : 'rounded',
      store.shapes(),
    );
    this.ghost.set({
      ...at,
      ...scaled,
      ...getShapePath(shape, scaled),
      label: drag.item.label,
      inside: this.isOnCanvas(at),
    });
  }

  protected onUp(event: PointerEvent): void {
    const { drag } = this;
    const isDragging = this.ghost() !== null;
    this.stopDrag();
    if (!drag || !isDragging) {
      return;
    }
    this.skipsClick = true;
    const at = { x: event.clientX, y: event.clientY };
    if (this.isOnCanvas(at)) {
      const store = this.store();
      store.measureContainer();
      this.add(drag.item, store.screenToFlowPosition(at));
      this.canvasAt(at)?.focus({ preventScroll: true });
    }
  }

  protected stopDrag(): void {
    this.drag = null;
    this.ghost.set(null);
  }

  private canvasAt({ x, y }: NFlowPoint): HTMLElement | null {
    const element = this.host.ownerDocument.elementFromPoint(x, y);
    const canvas = element?.closest<HTMLElement>('.nf-flow');
    return canvas?.dataset['flowId'] === this.store().instanceId &&
      !element?.closest('.nf-overlays > *')
      ? canvas
      : null;
  }

  private isOnCanvas(point: NFlowPoint): boolean {
    return this.canvasAt(point) !== null;
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (event.key === 'Escape') {
      const isSearch = target.matches('.nf-palette__search');
      if (isSearch && this.query()) {
        this.query.set('');
      } else if (!this.store().stopDrawing()) {
        if (!isSearch) return;
        focusCanvas(this.host);
      }
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const buttons = [
      ...this.host.querySelectorAll<HTMLElement>('.nf-palette__item'),
    ];
    if (target.matches('.nf-palette__search')) {
      if (event.key === 'ArrowDown' || event.key === 'Enter') {
        event.preventDefault();
        buttons[0]?.focus();
      }
      return;
    }
    const index = buttons.indexOf(target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const next = this.getNextItem(buttons, index, event.key);
    if (next) {
      event.preventDefault();
      event.stopPropagation();
      next.focus();
    }
  }

  private getNextItem(
    buttons: readonly HTMLElement[],
    index: number,
    key: string,
  ): HTMLElement | undefined {
    switch (key) {
      case 'ArrowRight':
        return buttons[(index + 1) % buttons.length];
      case 'ArrowLeft':
        return buttons[(index - 1 + buttons.length) % buttons.length];
      case 'Home':
        return buttons[0];
      case 'End':
        return buttons[buttons.length - 1];
      case 'ArrowDown':
      case 'ArrowUp': {
        // The closest one of the next row, which can be of another group.
        const from = buttons[index].getBoundingClientRect();
        const sign = key === 'ArrowDown' ? 1 : -1;
        let best: HTMLElement | undefined;
        let bestScore = Number.POSITIVE_INFINITY;
        for (const button of buttons) {
          const to = button.getBoundingClientRect();
          const rows = (to.top - from.top) * sign;
          const score = rows * 10 + Math.abs(to.left - from.left);
          if (rows > 4 && score < bestScore) {
            best = button;
            bestScore = score;
          }
        }
        return best ?? buttons[index];
      }
      default:
        return undefined;
    }
  }
}
