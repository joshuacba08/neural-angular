import {
  NgComponentOutlet,
  NgTemplateOutlet,
  isPlatformBrowser,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  TemplateRef,
  Type,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  getAccessibleNodeLabel,
  getLanesLayout,
  getRecordLayout,
  getNodeZIndex,
  isContainerNode,
  type NFlowNode,
  type NFlowPoint,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import {
  N_FLOW_NODE_CONTEXT,
  N_FLOW_NODE_HOST,
  type NFlowNodeContext,
  type NFlowNodeHostRef,
  type NFlowNodeTemplateContext,
  type NFlowNodeTypes,
} from '../../tokens.js';
import { NFlowAutoPan } from '../../utils/auto-pan.js';
import { injectNFlowFormat } from '../../utils/format.js';
import { NFlowShapeNodeComponent } from '../shape-node/shape-node.component.js';
import { NFlowCodeNodeComponent } from '../code-node/code-node.component.js';
import { NFlowDefaultNodeComponent } from '../default-node/default-node.component.js';
import { NFlowGroupNodeComponent } from '../group-node/group-node.component.js';
import { NFlowHttpNodeComponent } from '../http-node/http-node.component.js';
import { NFlowLanesNodeComponent } from '../lanes-node/lanes-node.component.js';
import { NFlowSubflowNodeComponent } from '../subflow-node/subflow-node.component.js';
import { NFlowTriggerNodeComponent } from '../trigger-node/trigger-node.component.js';

/** Parts of the canvas where a pointer does not drag a node. */
export const NO_DRAG_SELECTOR =
  'input, textarea, select, button, a, [contenteditable="true"], [data-nf-nodrag="true"], .nf-handle';

@Component({
  selector: 'n-flow-node-wrapper',
  standalone: true,
  imports: [NgComponentOutlet, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: N_FLOW_NODE_HOST,
      useExisting: forwardRef(() => NFlowNodeWrapperComponent),
    },
  ],
  host: {
    class: 'nf-node',
    '[class.nf-node--selected]': 'isSelected()',
    '[class.nf-node--dragging]': 'isDragging()',
    '[class.nf-node--draggable]': 'isDraggable()',
    '[class.nf-node--group]': 'node().type === "group"',
    '[class.nf-node--lanes]': '!!node().lanes',
    '[class.nf-node--match]': 'store.matchedNodeIds().has(node().id)',
    '[class.nf-node--match-current]': 'isCurrentMatch()',
    '[class.nf-node--subflow]': 'node().type === "subflow"',
    '[class.nf-node--pinned]': '!!node().pinned',
    '[class.nf-node--group-collapsed]': '!!node().collapsed',
    '[class.nf-node--status-queued]': 'effectiveStatus() === "queued"',
    '[class.nf-node--status-running]': 'effectiveStatus() === "running"',
    '[class.nf-node--status-success]': 'effectiveStatus() === "success"',
    '[class.nf-node--status-error]': 'effectiveStatus() === "error"',
    '[class.nf-node--status-skipped]': 'effectiveStatus() === "skipped"',
    '[class.nf-node--diff-added]': 'diffStatus() === "added"',
    '[class.nf-node--diff-modified]': 'diffStatus() === "modified"',
    '[class.nf-node--diff-removed]': 'diffStatus() === "removed"',
    '[class.nf-node--lod-simplified]': 'lodLevel() === "simplified"',
    '[class.nf-node--lod-minimal]': 'lodLevel() === "minimal"',
    '[class]': 'node().className ?? ""',
    '[style.transform]': 'transformStyle()',
    '[style.width.px]': 'ownSize()?.width ?? node().width ?? null',
    '[style.height.px]': 'ownSize()?.height ?? node().height ?? null',
    '[style.z-index]': 'zIndexStyle()',
    '[attr.data-node-id]': 'node().id',
    '[attr.data-node-status]': 'effectiveStatus()',
    '[attr.data-diff-status]': 'diffStatus()',
    '[id]': 'store.nodeDomId(node().id)',
    role: 'group',
    '[attr.aria-roledescription]': 't.node',
    '[attr.aria-label]': 'accessibleLabel()',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerCancel($event)',
    '(dragstart)': 'onNativeDragStart($event)',
  },
  template: `
    @if (node().pinned && lodLevel() === 'full') {
      <span class="nf-node-pin-badge" [title]="t.pinnedHint">
        {{ t.pinned }}
      </span>
    }

    @if (remotePeer(); as peer) {
      <span
        class="nf-node-peer-badge"
        [style.--nf-peer-color]="peer.color"
        aria-hidden="true"
      >
        {{ peer.name }}
      </span>
    }

    @if (lodLevel() === 'minimal' && !isArea()) {
      <div
        class="nf-lod-minimal"
        [class.nf-lod-minimal--selected]="isSelected()"
        [attr.data-status]="effectiveStatus()"
      ></div>
    } @else if (lodLevel() === 'simplified' && !isArea()) {
      <div
        class="nf-lod-simplified"
        [class.nf-lod-simplified--selected]="isSelected()"
        [attr.data-status]="effectiveStatus()"
      >
        <span class="nf-lod-simplified__title">{{ lodTitle() }}</span>
      </div>
    } @else {
      @if (diffStatus(); as dStatus) {
        <span
          class="nf-node-diff-badge"
          [class.nf-node-diff-badge--added]="dStatus === 'added'"
          [class.nf-node-diff-badge--modified]="dStatus === 'modified'"
          [class.nf-node-diff-badge--removed]="dStatus === 'removed'"
          [title]="diffTooltip()"
        >
          {{
            dStatus === 'added'
              ? '+ ' + t.added
              : dStatus === 'modified'
                ? '~ ' + t.modified
                : '- ' + t.removed
          }}
        </span>
      }

      @if (store.showExecutionTelemetry() && executionTelemetry(); as exec) {
        <button
          type="button"
          class="nf-node-telemetry-pill"
          [attr.data-status]="exec.status"
          data-nf-nodrag="true"
          (pointerdown)="$event.stopPropagation()"
          (click)="onInspectNodeTelemetry($event)"
          [title]="t.inspectNode(lodTitle())"
        >
          <span class="nf-node-telemetry-pill__dot"></span>
          <span class="nf-node-telemetry-pill__status">{{ t.status[exec.status] }}</span>
          @if (exec.latencyMs !== undefined) {
            <span class="nf-node-telemetry-pill__metric">{{ format.duration(exec.latencyMs) }}</span>
          }
          @if (exec.tokens !== undefined) {
            <span class="nf-node-telemetry-pill__metric">{{ format.number(exec.tokens) }}t</span>
          }
        </button>
      }

      @if (customTemplate(); as tpl) {
        <ng-container
          [ngTemplateOutlet]="tpl"
          [ngTemplateOutletContext]="templateContext()"
          [ngTemplateOutletInjector]="nodeInjector"
        />
      } @else {
        <ng-container
          [ngComponentOutlet]="resolvedComponent()"
          [ngComponentOutletInjector]="nodeInjector"
        />
      }
    }
  `,
})
export class NFlowNodeWrapperComponent implements NFlowNodeHostRef {
  readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  protected readonly format = injectNFlowFormat();
  private readonly parentInjector = inject(Injector);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly node = input.required<NFlowNode>();
  readonly nodeTypes = input<NFlowNodeTypes>({});
  readonly nodeTemplates = input<
    ReadonlyMap<string, TemplateRef<NFlowNodeTemplateContext>>
  >(new Map());

  readonly nodeClick = output<{ node: NFlowNode; event: PointerEvent }>();
  readonly nodeDragStart = output<{ node: NFlowNode; event: PointerEvent }>();
  readonly nodeDrag = output<{ node: NFlowNode; event: PointerEvent }>();
  readonly nodeDragStop = output<{ node: NFlowNode; event: PointerEvent }>();

  readonly layoutVersion = signal(0);

  get nodeId(): string {
    return this.node().id;
  }

  protected readonly isSelected = computed(() => Boolean(this.node().selected));

  /** Size that its lanes or its fields give it. */
  protected readonly ownSize = computed(
    () => getLanesLayout(this.node()) ?? getRecordLayout(this.node()),
  );

  /** Whether it stays the same from far away, because other nodes are on it. */
  protected readonly isArea = computed(
    () => this.node().type === 'group' || !!this.node().lanes,
  );

  protected readonly isCurrentMatch = computed(() => {
    const match = this.store.currentMatch();
    return match?.kind === 'node' && match.id === this.node().id;
  });

  protected readonly remotePeer = computed(
    () => this.store.remoteSelectedPeerByNodeId().get(this.node().id) ?? null,
  );

  protected readonly executionTelemetry = computed(
    () => this.store.executionState().nodeTelemetry[this.node().id] ?? null,
  );

  protected readonly effectiveStatus = computed(
    () => this.executionTelemetry()?.status ?? this.node().status ?? null,
  );

  protected readonly accessibleLabel = computed(() => {
    const parts = [getAccessibleNodeLabel(this.node())];
    const status = this.effectiveStatus();
    if (status) {
      parts.push(this.t.status[status]);
    }
    if (this.node().pinned) {
      parts.push(this.t.pinned);
    }
    return parts.join(', ');
  });

  protected readonly diffInfo = computed(
    () => this.store.graphDiff()?.nodes[this.node().id] ?? null,
  );

  protected readonly diffStatus = computed(() => {
    const st = this.diffInfo()?.status;
    return st && st !== 'unchanged' ? st : null;
  });

  protected readonly diffTooltip = computed(() => {
    const info = this.diffInfo();
    if (!info || info.changedFields.length === 0) {
      return '';
    }
    return this.t.changedFields(info.changedFields.join(', '));
  });

  protected readonly lodLevel = this.store.lodLevel;

  protected readonly lodTitle = computed(() => {
    const data = this.node().data;
    const label = data['title'] ?? data['label'];
    return typeof label === 'string' && label.length > 0
      ? label
      : this.node().id;
  });

  protected readonly isDragging = computed(() =>
    this.store.draggingNodeIds().has(this.node().id),
  );

  protected readonly isDraggable = computed(
    () => this.store.interactive() && this.store.isMovable(this.node()),
  );

  protected readonly transformStyle = computed(() => {
    const pos =
      this.store.absolutePositions().get(this.node().id) ??
      this.node().position;
    return `translate3d(${pos.x}px, ${pos.y}px, 0)`;
  });

  protected readonly zIndexStyle = computed(() => {
    const n = this.node();
    // The nodes inside are also on top of the other areas.
    if (isContainerNode(n)) {
      return n.zIndex ?? (this.isDragging() ? 3 : 0);
    }
    const layer = this.store.nodeLayers().get(n.id);
    const base = layer ? (this.store.layers().indexOf(layer) + 1) * 10000 : 0;
    if (this.isDragging()) {
      return base + 1000;
    }
    // An order that people have chosen has to show while the node is selected.
    return (
      base +
      (this.isSelected() && n.zIndex === undefined ? 100 : getNodeZIndex(n))
    );
  });

  protected readonly customTemplate = computed(() => {
    const type = this.node().type ?? 'default';
    const templates = this.nodeTemplates();
    return templates.get(type) ?? templates.get('*') ?? null;
  });

  protected readonly resolvedComponent = computed<Type<unknown>>(() => {
    const type = this.node().type ?? 'default';
    const registry = this.nodeTypes();
    if (registry[type]) {
      return registry[type];
    }
    if (type === 'group') {
      return NFlowGroupNodeComponent;
    }
    if (type === 'subflow') {
      return NFlowSubflowNodeComponent;
    }
    if (type === 'trigger') {
      return NFlowTriggerNodeComponent;
    }
    if (type === 'http' || type === 'integration') {
      return NFlowHttpNodeComponent;
    }
    if (type === 'code') {
      return NFlowCodeNodeComponent;
    }
    if (type === 'shape') return NFlowShapeNodeComponent;
    if (type === 'lanes') return NFlowLanesNodeComponent;
    return NFlowDefaultNodeComponent;
  });

  protected readonly templateContext = computed<NFlowNodeTemplateContext>(
    () => ({
      $implicit: this.node(),
      node: this.node(),
      data: this.node().data,
      selected: this.isSelected(),
      dragging: this.isDragging(),
    }),
  );

  protected readonly nodeInjector: Injector;

  private activePointerId: number | null = null;
  private dragStartScreen: NFlowPoint | null = null;
  private dragStartPositions = new Map<string, NFlowPoint>();
  private hasMoved = false;
  private lastMove: PointerEvent | null = null;
  /** Whether a click without a drag must leave only this node selected. */
  private narrowsSelection = false;
  private readonly autoPan = new NFlowAutoPan(this.store, (dx, dy) => {
    if (this.dragStartScreen && this.lastMove) {
      this.dragStartScreen.x += dx;
      this.dragStartScreen.y += dy;
      this.drag(this.lastMove);
    }
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.autoPan.stop();
      if (this.hasMoved) this.store.endGesture();
    });
    const nodeContext: NFlowNodeContext = {
      get id() {
        return wrapper.node().id;
      },
      node: computed(() => this.node()),
      data: computed(() => this.node().data),
      selected: this.isSelected,
      dragging: this.isDragging,
    };
    const wrapper = this;

    this.nodeInjector = Injector.create({
      parent: this.parentInjector,
      providers: [
        { provide: N_FLOW_NODE_CONTEXT, useValue: nodeContext },
        { provide: N_FLOW_NODE_HOST, useValue: this },
      ],
    });

    afterNextRender(() => {
      this.observeNodeSize();
    });
  }

  /** The browser drags images on its own, which would stop the node's drag. */
  protected onNativeDragStart(event: DragEvent): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'IMG' && !target.closest('[draggable="true"]')) {
      event.preventDefault();
    }
  }

  protected onInspectNodeTelemetry(event: Event): void {
    event.stopPropagation();
    this.store.inspectNode(this.node().id);
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest(NO_DRAG_SELECTOR)) {
      return;
    }

    event.stopPropagation();

    const currentNode = this.node();
    const isAdditive = event.shiftKey || event.metaKey || event.ctrlKey;

    if (!currentNode.selected || isAdditive) {
      this.store.selectNode(currentNode.id, isAdditive);
    }
    this.narrowsSelection =
      !!currentNode.selected &&
      !isAdditive &&
      this.store.selectedNodes().length + this.store.selectedEdges().length > 1;

    if (!this.isDraggable()) {
      this.nodeClick.emit({ node: currentNode, event });
      return;
    }

    this.activePointerId = event.pointerId;
    this.dragStartScreen = { x: event.clientX, y: event.clientY };
    this.hasMoved = false;
    this.dragStartPositions.clear();

    // Move all selected draggable nodes together if this node is selected
    const selected = this.store.selectedNodes();
    const movingNodes =
      selected.some((n) => n.id === currentNode.id) && selected.length > 0
        ? selected.filter((n) => this.store.isMovable(n))
        : [currentNode];

    for (const moving of movingNodes) {
      this.dragStartPositions.set(moving.id, { ...moving.position });
    }

    this.elementRef.nativeElement.setPointerCapture?.(event.pointerId);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId || !this.dragStartScreen) {
      return;
    }

    if (!this.hasMoved && this.distanceFromStart(event) < 3) {
      return;
    }

    if (!this.hasMoved) {
      this.hasMoved = true;
      this.store.startGesture(() => this.onDragCancelled(event.pointerId));
      this.store.setDraggingNodeIds(this.dragStartPositions.keys());
      this.nodeDragStart.emit({ node: this.node(), event });
    }

    this.drag(event);
    this.autoPan.move({ x: event.clientX, y: event.clientY });
  }

  private distanceFromStart(event: PointerEvent): number {
    const start = this.dragStartScreen;
    return start
      ? Math.hypot(event.clientX - start.x, event.clientY - start.y)
      : 0;
  }

  private drag(event: PointerEvent): void {
    const start = this.dragStartScreen;
    if (!start) {
      return;
    }
    this.lastMove = event;
    const zoom = this.store.viewport().zoom || 1;
    this.store.moveNodesByStartPositions(
      this.dragStartPositions,
      (event.clientX - start.x) / zoom,
      (event.clientY - start.y) / zoom,
      this.node().id,
    );
    this.nodeDrag.emit({ node: this.node(), event });
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    const moved = this.hasMoved;
    // Two fingers that zoom move, but they do not drag the node.
    const isClick = this.distanceFromStart(event) < 3;
    if (moved) {
      // It is the same step to undo.
      this.store.settleNodes(this.dragStartPositions.keys());
    }
    this.finishDrag(event.pointerId);

    if (moved) {
      this.nodeDragStop.emit({ node: this.node(), event });
    } else if (isClick) {
      if (this.narrowsSelection) {
        this.store.selectNode(this.node().id);
      }
      this.nodeClick.emit({ node: this.node(), event });
    }
  }

  protected onPointerCancel(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    this.finishDrag(event.pointerId);
  }

  private onDragCancelled(pointerId: number): void {
    const event = this.lastMove;
    this.finishDrag(pointerId);
    if (event) {
      this.nodeDragStop.emit({ node: this.node(), event });
    }
  }

  private finishDrag(pointerId: number): void {
    this.store.endGesture();
    this.autoPan.stop();
    this.lastMove = null;
    this.activePointerId = null;
    this.dragStartScreen = null;
    this.hasMoved = false;
    this.dragStartPositions.clear();
    this.store.setDraggingNodeIds([]);
    this.store.clearHelperLines();
    this.store.commitProximityConnection();
    try {
      this.elementRef.nativeElement.releasePointerCapture?.(pointerId);
    } catch {
      // Ignore if pointer capture already released.
    }
  }

  private observeNodeSize(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const id = this.node().id;
    this.destroyRef.onDestroy(() => this.store.removeNodeMeasurement(id));
    const el = this.elementRef.nativeElement;
    const measure = () => {
      const zoom = this.store.viewport().zoom || 1;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.store.updateNodeDimensions(this.node().id, {
          width: rect.width / zoom,
          height: rect.height / zoom,
        });
        this.layoutVersion.update((v) => v + 1);
      }
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => measure());
      observer.observe(el);
      this.destroyRef.onDestroy(() => observer.disconnect());
    }
  }
}
