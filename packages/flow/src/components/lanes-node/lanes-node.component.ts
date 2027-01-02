import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  getLanesLayout,
  getMinLaneSize,
  getNodeDimensions,
  type NFlowLane,
  type NFlowLanePlace,
  type NFlowRect,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { injectNFlow } from '../../store/flow.store.js';
import { injectNFlowNode } from '../../tokens.js';
import { focusCanvas, focusClicked, moveToolbarFocus } from '../../utils/focus.js';
import { keepTouch } from '../../utils/touch.js';
import { FlowColorComponent } from '../fields/color.component.js';
import { FlowIconComponent, type FlowIcon } from '../fields/icon.component.js';

export interface NFlowLanesNodeData extends Record<string, unknown> {
  title?: string;
}

type Band = 'lane' | 'phase';

interface Part {
  readonly band: Band;
  readonly place: NFlowLanePlace<NFlowLane>;
  /** Whether its name is a strip at the left. */
  readonly upright: boolean;
  readonly index: number;
}

/** Line that changes the size of a lane, a phase, or all of the node. */
interface Divider {
  readonly key: string;
  readonly band: Band | 'length';
  readonly id: string;
  readonly label: string;
  readonly size: number;
  /** Whether it is a line from left to right. */
  readonly flat: boolean;
  readonly rect: NFlowRect;
}

const icon = (d: string): FlowIcon => ({ viewBox: '0 0 16 16', paths: [{ d }] });

const ICONS = {
  rename: icon('M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3 3 13M9 4.7 11.3 7'),
  up: icon('M8 13V3M4 7l4-4 4 4'),
  down: icon('M8 3v10M4 9l4 4 4-4'),
  left: icon('M13 8H3M7 4 3 8l4 4'),
  right: icon('M3 8h10M9 4l4 4-4 4'),
  add: icon('M8 3v10M3 8h10'),
  remove: icon('M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5'),
  close: icon('M4 4l8 8M12 4l-8 8'),
};

/**
 * Renders a node of type `lanes`: rows or columns, with phases across them.
 * The nodes that people drop on a lane stay in it.
 */
@Component({
  selector: 'n-flow-lanes-node',
  standalone: true,
  imports: [FlowColorComponent, FlowIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-lanes',
    '[class.nf-lanes--selected]': 'isActive()',
    '(click)': 'focusClicked($event)',
    '(touchmove)': 'onTouchMove($event)',
  },
  template: `
    <div class="nf-lanes__bar">
      @if (mode() === 'name' && selected(); as part) {
        <input
          #name
          class="nf-field__input"
          autocomplete="off"
          [attr.aria-label]="part.band === 'lane' ? t.laneName : t.phaseName"
          [value]="part.place.item.label"
          (keydown)="onNameKeyDown($event, name.value)"
          (blur)="rename(name.value)"
        />
      } @else {
        <strong class="nf-lanes__title">{{ ctx.data().title || t.lanes }}</strong>
        @if (canEdit() && isActive()) {
          <div
            class="nf-lanes__tools"
            role="toolbar"
            data-nf-nodrag="true"
            [attr.aria-label]="selected()?.place?.item?.label ?? t.lanes"
            (pointerdown)="$event.stopPropagation()"
            (keydown)="onToolsKeyDown($event)"
          >
            @if (selected(); as part) {
              @if (mode() === 'color') {
                <n-flow-color
                  [label]="t.laneColor"
                  [clearable]="true"
                  [value]="part.place.item.color"
                  (pick)="setColor($event)"
                />
                <button type="button" [attr.aria-label]="t.closeColors" [title]="t.closeColors" (click)="mode.set('tools')">
                  <n-flow-icon [icon]="icons.close" />
                </button>
              } @else {
                <button type="button" [attr.aria-label]="t.rename" [title]="t.rename" (click)="startRename()">
                  <n-flow-icon [icon]="icons.rename" />
                </button>
                <button type="button" [attr.aria-label]="t.moveBefore" [title]="t.moveBefore" [attr.aria-disabled]="part.index === 0" (click)="move(-1)">
                  <n-flow-icon [icon]="part.upright ? icons.up : icons.left" />
                </button>
                <button type="button" [attr.aria-label]="t.moveAfter" [title]="t.moveAfter" [attr.aria-disabled]="part.index === count(part.band) - 1" (click)="move(1)">
                  <n-flow-icon [icon]="part.upright ? icons.down : icons.right" />
                </button>
                <button type="button" [attr.aria-label]="part.band === 'lane' ? t.addLane : t.addPhase" [title]="part.band === 'lane' ? t.addLane : t.addPhase" (click)="add(part.band)">
                  <n-flow-icon [icon]="icons.add" />
                </button>
                @if (part.band === 'lane') {
                  <button type="button" [attr.aria-label]="t.laneColor" [title]="t.laneColor" (click)="mode.set('color')">
                    <span class="nf-lanes__sample" [style.--nf-lane-color]="part.place.item.color"></span>
                  </button>
                }
                <button
                  type="button"
                  [attr.aria-label]="part.band === 'lane' ? t.deleteLane : t.deletePhase"
                  [title]="part.band === 'lane' ? t.deleteLane : t.deletePhase"
                  [attr.aria-disabled]="!canRemove(part)"
                  (click)="remove()"
                >
                  <n-flow-icon [icon]="icons.remove" />
                </button>
              }
            } @else {
              <button type="button" class="nf-lanes__add" (click)="add('lane')">
                <n-flow-icon [icon]="icons.add" />{{ t.lane }}
              </button>
              <button type="button" class="nf-lanes__add" (click)="add('phase')">
                <n-flow-icon [icon]="icons.add" />{{ t.phase }}
              </button>
            }
          </div>
        }
      }
    </div>

    @for (part of parts(); track part.band + part.place.item.id) {
      @let item = part.place.item;
      @let header = part.place.header;
      <div
        class="nf-lanes__area"
        [class.nf-lanes__area--phase]="part.band === 'phase'"
        [class.nf-lanes__area--drop]="isDropTarget(part)"
        [style.left.px]="part.place.rect.x"
        [style.top.px]="part.place.rect.y"
        [style.width.px]="part.place.rect.width"
        [style.height.px]="part.place.rect.height"
        [style.--nf-lane-color]="item.color"
      ></div>
      <button
        type="button"
        class="nf-lanes__header"
        [class.nf-lanes__header--phase]="part.band === 'phase'"
        [class.nf-lanes__header--upright]="part.upright"
        [class.nf-lanes__header--colored]="item.color"
        [style.left.px]="header.x"
        [style.top.px]="header.y"
        [style.width.px]="header.width"
        [style.height.px]="header.height"
        [style.--nf-lane-color]="item.color"
        [attr.data-lane]="part.band + ':' + item.id"
        [attr.aria-pressed]="canEdit() ? isSelected(part) : null"
        [attr.aria-label]="(part.band === 'lane' ? t.lane : t.phase) + ' ' + item.label"
        [title]="item.label"
        (click)="select(part)"
        (dblclick)="startRename()"
        (keydown)="onHeaderKeyDown($event, part)"
      >
        <span>{{ item.label }}</span>
      </button>
    }

    @if (canEdit() && isActive()) {
      @for (divider of dividers(); track divider.key) {
        <div
          class="nf-lanes__divider"
          role="separator"
          tabindex="0"
          data-nf-nodrag="true"
          [class.nf-lanes__divider--flat]="divider.flat"
          [style.left.px]="divider.rect.x"
          [style.top.px]="divider.rect.y"
          [style.width.px]="divider.rect.width"
          [style.height.px]="divider.rect.height"
          [attr.aria-orientation]="divider.flat ? 'horizontal' : 'vertical'"
          [attr.aria-label]="t.sizeOf(divider.label)"
          [attr.aria-valuenow]="round(divider.size)"
          [attr.aria-valuemin]="minSize(divider)"
          [attr.aria-valuetext]="t.pixels(round(divider.size))"
          (keydown)="onDividerKeyDown($event, divider)"
          (pointerdown)="onDividerDown($event, divider)"
          (pointermove)="onDividerMove($event)"
          (pointerup)="onDividerUp($event)"
          (pointercancel)="onDividerUp($event)"
        ></div>
      }
    }
  `,
})
export class NFlowLanesNodeComponent {
  protected readonly ctx = injectNFlowNode<NFlowLanesNodeData>();
  protected readonly t = injectNFlowMessages();
  private readonly store = injectNFlow();
  private readonly injector = inject(Injector);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly nameField = viewChild<ElementRef<HTMLInputElement>>('name');

  protected readonly icons = ICONS;
  protected readonly focusClicked = focusClicked;
  protected readonly round = Math.round;
  protected readonly mode = signal<'tools' | 'name' | 'color'>('tools');
  private readonly selection = signal<{ band: Band; id: string } | null>(null);
  private drag: {
    pointerId: number;
    divider: Divider;
    start: number;
    moved: boolean;
  } | null = null;

  /** From the store, because the input changes later than what a key has just done. */
  private readonly node = computed(
    () => this.store.nodesById().get(this.ctx.id) ?? this.ctx.node(),
  );
  protected readonly isActive = computed(() => !!this.node().selected);

  protected readonly canEdit = computed(
    () => this.store.interactive() && !this.store.isLocked(this.node()),
  );

  private readonly layout = computed(() => getLanesLayout(this.node()));

  protected readonly parts = computed<readonly Part[]>(() => {
    const layout = this.layout();
    return layout
      ? [
          ...layout.lanes.map(
            (place, index): Part => ({
              band: 'lane',
              place,
              index,
              upright: layout.horizontal,
            }),
          ),
          ...layout.phases.map(
            (place, index): Part => ({
              band: 'phase',
              place,
              index,
              upright: !layout.horizontal,
            }),
          ),
        ]
      : [];
  });

  /** Lane or phase that the tools change. */
  protected readonly selected = computed(() => {
    const wanted = this.selection();
    return this.isActive() && this.canEdit() && wanted
      ? (this.parts().find(
          ({ band, place }) => band === wanted.band && place.item.id === wanted.id,
        ) ?? null)
      : null;
  });

  protected readonly dividers = computed<readonly Divider[]>(() => {
    const layout = this.layout();
    if (!layout) {
      return [];
    }
    const { width, height } = layout;
    const dividers = this.parts().map(({ band, place, upright }): Divider => {
      const { rect, header, item } = place;
      return {
        key: `${band}:${item.id}`,
        band,
        id: item.id,
        label: item.label,
        size: item.size,
        flat: upright,
        rect: upright
          ? { x: header.x, y: rect.y + rect.height - 4, width: width - header.x, height: 8 }
          : { x: rect.x + rect.width - 4, y: header.y, width: 8, height: height - header.y },
      };
    });
    if (layout.phases.length === 0) {
      // Nothing else gives the node its length.
      dividers.push({
        key: 'length',
        band: 'length',
        id: '',
        label: this.ctx.data().title || this.t.lanes,
        size: layout.horizontal ? width : height,
        flat: !layout.horizontal,
        rect: layout.horizontal
          ? { x: width - 4, y: 0, width: 8, height }
          : { x: 0, y: height - 4, width, height: 8 },
      });
    }
    return dividers;
  });

  protected count(band: Band): number {
    return this.parts().filter((part) => part.band === band).length;
  }

  protected canRemove(part: Part): boolean {
    return part.band === 'phase' || this.count('lane') > 1;
  }

  protected isSelected({ band, place }: Part): boolean {
    const selected = this.selected();
    return selected?.band === band && selected.place.item.id === place.item.id;
  }

  protected isDropTarget({ band, place }: Part): boolean {
    const target = this.store.dropLane();
    return (
      target?.nodeId === this.ctx.id &&
      (band === 'lane' ? target.laneId : target.phaseId) === place.item.id
    );
  }

  protected select({ band, place }: Part): void {
    if (!this.isActive()) {
      this.store.selectNode(this.ctx.id);
    }
    this.mode.set('tools');
    this.selection.set({ band, id: place.item.id });
  }

  protected startRename(): void {
    if (this.selected()) {
      this.mode.set('name');
      this.afterRender(() => this.nameField()?.nativeElement.select());
    }
  }

  protected rename(text: string): void {
    const part = this.selected();
    if (this.mode() !== 'name' || !part) {
      return;
    }
    this.mode.set('tools');
    const label = text.trim();
    const { id, label: before } = part.place.item;
    if (label && label !== before) {
      this.store.changeLanes(this.ctx.id, {
        type: 'update',
        band: part.band,
        id,
        changes: { label },
      });
    }
  }

  protected onNameKeyDown(event: KeyboardEvent, text: string): void {
    if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Enter') {
      this.rename(text);
    } else {
      this.mode.set('tools');
    }
    this.focusSelected();
  }

  protected setColor(color: string | null): void {
    const part = this.selected();
    if (part) {
      this.store.changeLanes(this.ctx.id, {
        type: 'update',
        band: part.band,
        id: part.place.item.id,
        changes: { color: color ?? undefined },
      });
    }
  }

  protected move(by: -1 | 1): void {
    const part = this.selected();
    if (part) {
      const { id } = part.place.item;
      this.store.changeLanes(this.ctx.id, { type: 'move', band: part.band, id, by });
    }
  }

  protected add(band: Band): void {
    const items = this.parts().filter((part) => part.band === band);
    const selected = this.selected();
    const after = selected?.band === band ? selected : items[items.length - 1];
    const ids = new Set(items.map(({ place }) => place.item.id));
    let count = items.length + 1;
    while (ids.has(`${band}-${count}`)) count++;
    const id = `${band}-${count}`;
    this.store.changeLanes(this.ctx.id, {
      type: 'add',
      band,
      after: after?.place.item.id,
      item: {
        id,
        label: band === 'lane' ? this.t.newLane(count) : this.t.newPhase(count),
        size: after?.place.item.size ?? 240,
      },
    });
    this.selection.set({ band, id });
    this.focusSelected();
  }

  protected remove(): void {
    const part = this.selected();
    if (!part || !this.canRemove(part)) {
      return;
    }
    const items = this.parts().filter(({ band }) => band === part.band);
    const next = items[part.index - 1] ?? items[part.index + 1];
    this.store.changeLanes(this.ctx.id, {
      type: 'remove',
      band: part.band,
      id: part.place.item.id,
    });
    if (next) {
      this.selection.set({ band: part.band, id: next.place.item.id });
      this.focusSelected();
    } else {
      this.selection.set(null);
      focusCanvas(this.host);
    }
  }

  private focusSelected(): void {
    const selection = this.selection();
    this.afterRender(() => {
      const key = `${selection?.band}:${selection?.id}`;
      [...this.host.querySelectorAll<HTMLElement>('[data-lane]')]
        .find((element) => element.dataset['lane'] === key)
        ?.focus({ preventScroll: true });
    });
  }

  private afterRender(action: () => void): void {
    afterNextRender(action, { injector: this.injector });
  }

  protected onToolsKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.selected()) {
      event.preventDefault();
      event.stopPropagation();
      if (this.mode() === 'color') {
        this.mode.set('tools');
      }
      this.focusSelected();
      return;
    }
    moveToolbarFocus(event);
  }

  protected onHeaderKeyDown(event: KeyboardEvent, part: Part): void {
    if (event.key === 'F2' || event.key === 'Delete' || event.key === 'Backspace') {
      // Without this, the key would delete the node with all its lanes.
      event.preventDefault();
      if (!this.canEdit()) return;
      this.select(part);
      if (event.key === 'F2') {
        this.startRename();
      } else {
        this.remove();
      }
      return;
    }
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    if (event.altKey) {
      if (this.canEdit()) {
        this.select(part);
        this.move(step < 0 ? -1 : 1);
        this.focusSelected();
      }
      return;
    }
    const headers = [...this.host.querySelectorAll<HTMLElement>('[data-lane]')];
    headers[headers.indexOf(event.currentTarget as HTMLElement) + step]?.focus();
  }

  // Sizes

  protected minSize({ band, id }: Divider): number {
    const nodes = this.store.nodes();
    const measured = this.store.nodeMeasurements();
    if (band !== 'length') {
      return getMinLaneSize(nodes, this.ctx.id, band, id, measured);
    }
    const horizontal = this.layout()?.horizontal;
    return nodes.reduce((size, node) => {
      if (node.parentId !== this.ctx.id) {
        return size;
      }
      const { width, height } = getNodeDimensions(node, measured);
      const { x, y } = node.position;
      return Math.max(size, Math.ceil(12 + (horizontal ? x + width : y + height)));
    }, 200);
  }

  private resize(divider: Divider, size: number, history: boolean): void {
    const { id } = this.ctx;
    if (divider.band !== 'length') {
      this.store.changeLanes(
        id,
        { type: 'resize', band: divider.band, id: divider.id, size },
        { history },
      );
      return;
    }
    const layout = this.layout();
    const length = Math.max(this.minSize(divider), Math.round(size));
    if (!layout || length === divider.size) {
      return;
    }
    if (history) {
      this.store.recordHistorySnapshot();
    }
    this.store.resizeNode(id, {
      ...this.node().position,
      width: layout.horizontal ? length : layout.width,
      height: layout.horizontal ? layout.height : length,
    });
  }

  protected onDividerKeyDown(event: KeyboardEvent, divider: Divider): void {
    const [less, more] = divider.flat
      ? ['ArrowUp', 'ArrowDown']
      : ['ArrowLeft', 'ArrowRight'];
    if (event.key !== less && event.key !== more) {
      return;
    }
    event.preventDefault();
    const step = event.shiftKey ? 4 : 16;
    // Holding the key is one step to undo.
    this.resize(
      divider,
      divider.size + (event.key === less ? -step : step),
      !event.repeat,
    );
  }

  protected onDividerDown(event: PointerEvent, divider: Divider): void {
    if (event.button !== 0) {
      return;
    }
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.drag = {
      pointerId: event.pointerId,
      divider,
      start: divider.flat ? event.clientY : event.clientX,
      moved: false,
    };
  }

  protected onDividerMove(event: PointerEvent): void {
    const { drag } = this;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    const at = drag.divider.flat ? event.clientY : event.clientX;
    const distance = at - drag.start;
    if (!drag.moved) {
      if (Math.abs(distance) < 2) {
        return;
      }
      drag.moved = true;
      this.store.startGesture(() => (this.drag = null));
    }
    this.resize(
      drag.divider,
      drag.divider.size + distance / (this.store.viewport().zoom || 1),
      false,
    );
  }

  protected onDividerUp(event: PointerEvent): void {
    if (this.drag?.pointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    if (this.drag.moved) {
      this.store.endGesture();
    }
    this.drag = null;
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.drag) keepTouch(event);
  }
}
