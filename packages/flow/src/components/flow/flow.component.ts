import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import {
  DEFAULT_LOD_THRESHOLDS,
  normalizeRect,
  type NFlowCollabAdapter,
  type NFlowCodeExecutionResult,
  type NFlowCodeModuleVersion,
  type NFlowCodeNodeData,
  type NFlowCodeRunner,
  type NFlowCodeTestSuiteResult,
  type NFlowConnection,
  type NFlowConnectionDropEvent,
  type NFlowDefaultEdgeOptions,
  type NFlowDiffOptions,
  type NFlowEdge,
  type NFlowEdgeExecutionTelemetry,
  type NFlowEdgeType,
  type NFlowExecutionEvent,
  type NFlowExecutionStatus,
  type NFlowExecutionTrace,
  type NFlowFitViewOptions,
  type NFlowGraphDiff,
  type NFlowHandleType,
  type NFlowHttpRequestPreview,
  type NFlowIntegrationExecutionResult,
  type NFlowIntegrationHost,
  type NFlowLayoutOptions,
  type NFlowLodThresholds,
  type NFlowMermaidExportOptions,
  type NFlowNode,
  type NFlowNodeExecutionTelemetry,
  type NFlowPoint,
  type NFlowRemotePeer,
  type NFlowSnapshot,
  type NFlowSubflowDefinition,
  type NFlowSubflowInstanceData,
  type NFlowSvgExportOptions,
  type NFlowValidConnectionFn,
  type NFlowViewport,
} from '@neuralangular/angular-flow/core';

import { NFlowNodeTemplateDirective } from '../../directives/node-template.directive.js';
import { NFlowStore } from '../../store/flow.store.js';
import type { NFlowNodeTemplateContext, NFlowNodeTypes } from '../../tokens.js';
import { keepTouch, scrollsInside } from '../../utils/touch.js';
import { NFlowCanvasEdgeLayerComponent } from '../canvas-edge-layer/canvas-edge-layer.component.js';
import { NFlowEdgeLayerComponent } from '../edge-layer/edge-layer.component.js';
import {
  NFlowNodeWrapperComponent,
  NO_DRAG_SELECTOR,
} from '../node-wrapper/node-wrapper.component.js';
import { NFlowPresenceLayerComponent } from '../presence-layer/presence-layer.component.js';

/** Edits a graph of nodes and edges and provides a store scoped to this canvas. */
@Component({
  selector: 'n-flow',
  standalone: true,
  imports: [
    NFlowCanvasEdgeLayerComponent,
    NFlowEdgeLayerComponent,
    NFlowNodeWrapperComponent,
    NFlowPresenceLayerComponent,
  ],
  providers: [NFlowStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-flow',
    '[class.nf-flow--panning]': 'store.isPanning()',
    '[class.nf-flow--connecting]': 'store.connectionState() !== null',
    '[class.nf-flow--locked]': '!store.interactive()',
    tabindex: '0',
    role: 'application',
    '[attr.aria-label]': 'ariaLabel()',
    '(pointerdown)': 'onPanePointerDown($event)',
    '(pointermove)': 'onPanePointerMove($event)',
    '(touchstart)': 'onTouchStart($event)',
    '(touchmove)': 'onTouchMove($event)',
    '(pointerup)': 'onPanePointerUp($event)',
    '(pointercancel)': 'onPanePointerUp($event)',
    '(keydown)': 'onKeyDown($event)',
  },
  template: `
    <ng-content select="n-flow-background" />

    @if (store.canvasEdgeLayer()) {
      <n-flow-canvas-edge-layer />
    }

    <div
      class="nf-viewport"
      [style.transform]="viewportTransform()"
    >
      <n-flow-edge-layer (edgeClick)="edgeClick.emit($event)" />

      <div class="nf-nodes-layer">
        @for (node of store.renderedNodes(); track node.id) {
          <n-flow-node-wrapper
            [node]="node"
            [nodeTypes]="nodeTypes()"
            [nodeTemplates]="nodeTemplateMap()"
            (nodeClick)="nodeClick.emit($event)"
            (nodeDragStart)="nodeDragStart.emit($event)"
            (nodeDrag)="nodeDrag.emit($event)"
            (nodeDragStop)="nodeDragStop.emit($event)"
          />
        }

        @if (store.graphDiff(); as diff) {
          @for (removed of diff.removedNodeItems; track removed.id) {
            <div
              class="nf-node nf-node--diff-removed nf-node-ghost-removed"
              [style.transform]="
                'translate3d(' +
                removed.position.x +
                'px, ' +
                removed.position.y +
                'px, 0)'
              "
              [style.width.px]="removed.width ?? 220"
              [style.height.px]="removed.height ?? 84"
              aria-hidden="true"
            >
              <span class="nf-node-diff-badge nf-node-diff-badge--removed">
                - Removed
              </span>
              <div class="nf-node-ghost-removed__body">
                <strong>{{ removedNodeLabel(removed) }}</strong>
                <span>Deleted since baseline snapshot</span>
              </div>
            </div>
          }
        }
      </div>

      @if (store.remotePeerList().length > 0) {
        <n-flow-presence-layer />
      }
    </div>

    @if (store.selectionBox(); as box) {
      <div
        class="nf-selection-box"
        [style.left.px]="box.x"
        [style.top.px]="box.y"
        [style.width.px]="box.width"
        [style.height.px]="box.height"
        aria-hidden="true"
      ></div>
    }

    <div class="nf-overlays">
      <ng-content
        select="n-flow-controls, n-flow-minimap, n-flow-panel, n-flow-execution-bar, n-flow-payload-inspector, n-flow-quick-add"
      />
    </div>

    <div
      class="nf-sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {{ store.ariaAnnouncement() }}
    </div>
  `,
})
export class NFlowComponent {
  readonly store = inject(NFlowStore);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  // Two-way bindable graph state
  /** Graph nodes. Bind with [(nodes)] to receive position, selection and data changes. */
  readonly nodes = model<NFlowNode[]>([]);
  /** Connections between nodes. Bind with [(edges)] to keep edits in the parent model. */
  readonly edges = model<NFlowEdge[]>([]);

  // Configuration inputs
  /** Maps node type names to Angular components that render their data. */
  readonly nodeTypes = input<NFlowNodeTypes>({});
  /** Options applied when creating edges, such as their path type and animation. */
  readonly defaultEdgeOptions = input<NFlowDefaultEdgeOptions>({});
  /** Smallest allowed viewport scale. A scale of 1 is actual size. */
  readonly minZoom = input(0.1, { transform: numberAttribute });
  /** Largest allowed viewport scale. */
  readonly maxZoom = input(3, { transform: numberAttribute });
  /** Limits rendering to elements near the viewport to reduce work on large graphs. */
  readonly onlyRenderVisibleElements = input(false, {
    transform: booleanAttribute,
  });
  /** Extra margin around the viewport used when testing element visibility. */
  readonly viewportOverscan = input(240, { transform: numberAttribute });
  /** Reduces node detail when zooming out. */
  readonly lodEnabled = input(false, { transform: booleanAttribute });
  /** Zoom levels at which node rendering switches between full, simplified and minimal detail. */
  readonly lodThresholds = input<NFlowLodThresholds>({
    ...DEFAULT_LOD_THRESHOLDS,
  });
  /** Draws edges on a shared canvas for dense graphs. */
  readonly canvasEdgeLayer = input(false, { transform: booleanAttribute });
  /** Shows execution status and available timing, token and cost metrics on nodes. */
  readonly showExecutionTelemetry = input(true, { transform: booleanAttribute });
  /** Search radius for snapping a dragged connection to a nearby handle. */
  readonly connectionRadius = input(38, { transform: numberAttribute });
  /** Path style for the temporary line drawn while connecting handles. */
  readonly connectionLineType = input<NFlowEdgeType>('bezier');
  /** Strict mode pairs source and target handles. Loose mode relaxes the direction check. */
  readonly connectionMode = input<'strict' | 'loose'>('strict');
  /** Allows an edge to start and end on the same node. */
  readonly allowSelfConnections = input(false, { transform: booleanAttribute });
  /** Adds accepted connections to the edge model automatically. Disable to handle creation in the connect event. */
  readonly autoConnect = input(true, { transform: booleanAttribute });
  /** Snaps dragged nodes to the grid configured by snapGrid. */
  readonly snapToGrid = input(false, { transform: booleanAttribute });
  /** Horizontal and vertical grid steps in graph coordinates. */
  readonly snapGrid = input<readonly [number, number]>([16, 16]);
  /** Shows alignment guides when a dragged node approaches another node’s alignment axes. */
  readonly helperLines = input(true, { transform: booleanAttribute });
  /** Maximum distance from an alignment axis that activates a guide. */
  readonly helperLineThreshold = input(7, { transform: numberAttribute });
  /** Lets users drag an existing edge endpoint to another handle. */
  readonly reconnectableEdges = input(true, { transform: booleanAttribute });
  /** Removes the original edge when a reconnection is dropped without a valid endpoint. */
  readonly deleteEdgeOnReconnectDrop = input(true, {
    transform: booleanAttribute,
  });
  /** Allows users to adjust intermediate routing points on edges. */
  readonly editableWaypoints = input(true, { transform: booleanAttribute });
  /** Creates a connection between compatible nearby nodes when a drag finishes. */
  readonly proximityConnect = input(false, { transform: booleanAttribute });
  /** Maximum search distance for proximity connections. */
  readonly proximityRadius = input(130, { transform: numberAttribute });
  /** Allows dragging the background to move the viewport. */
  readonly panOnDrag = input(true, { transform: booleanAttribute });
  /** Zooms the viewport with the mouse wheel. */
  readonly zoomOnScroll = input(true, { transform: booleanAttribute });
  /** Starts a selection rectangle when dragging the background. */
  readonly selectionOnDrag = input(false, { transform: booleanAttribute });
  /** Fits the graph into the viewport when the canvas initializes. */
  readonly fitViewOnInit = input(false, { transform: booleanAttribute });
  /** Enables editing gestures such as dragging nodes and connecting handles. */
  readonly interactive = input(true, { transform: booleanAttribute });
  /** Additional application rule that must accept a proposed connection. */
  readonly isValidConnection = input<NFlowValidConnectionFn | undefined>(
    undefined,
  );
  /** Accessible name announced for the workflow canvas. */
  readonly ariaLabel = input('Interactive workflow canvas');

  // Events
  /** Emits the accepted source and target endpoints of a new connection. */
  readonly connect = output<NFlowConnection>();
  /** Emits the original edge and the replacement connection when an endpoint is moved. */
  readonly edgeReconnect = output<{
    oldEdge: NFlowEdge;
    newConnection: NFlowConnection;
  }>();
  /** Emits the origin node and handle when the user begins drawing a connection. */
  readonly connectStart = output<{
    nodeId: string;
    handleId: string | null;
    handleType: NFlowHandleType;
  }>();
  /** Emits the completed connection or null when the gesture ends without one. */
  readonly connectEnd = output<NFlowConnection | null>();
  /** Emits the origin and drop position when a wire is released on empty space. */
  readonly connectDropOnPane = output<NFlowConnectionDropEvent>();
  /** Emits the clicked node and its pointer event. */
  readonly nodeClick = output<{ node: NFlowNode; event: PointerEvent }>();
  /** Emits the node and pointer event at the start of a drag. */
  readonly nodeDragStart = output<{ node: NFlowNode; event: PointerEvent }>();
  /** Emits the moving node and pointer event during a drag. */
  readonly nodeDrag = output<{ node: NFlowNode; event: PointerEvent }>();
  /** Emits the node and pointer event at the end of a drag. */
  readonly nodeDragStop = output<{ node: NFlowNode; event: PointerEvent }>();
  /** Emits the clicked edge and its pointer event. */
  readonly edgeClick = output<{ edge: NFlowEdge; event: PointerEvent }>();
  /** Emits a pointer event when the empty canvas is clicked. */
  readonly paneClick = output<PointerEvent>();
  /** Emits the updated pan coordinates and zoom scale. */
  readonly viewportChange = output<NFlowViewport>();
  /** Emits the current node and edge selection. */
  readonly selectionChange = output<{
    nodes: NFlowNode[];
    edges: NFlowEdge[];
  }>();

  private readonly projectedTemplates = contentChildren(
    NFlowNodeTemplateDirective,
  );

  protected readonly nodeTemplateMap = computed(() => {
    const map = new Map<string, TemplateRef<NFlowNodeTemplateContext>>();
    for (const directive of this.projectedTemplates()) {
      map.set(directive.nFlowNodeTemplate() || 'default', directive.templateRef);
    }
    return map;
  });

  protected readonly viewportTransform = computed(() => {
    const vp = this.store.viewport();
    return `translate3d(${vp.x}px, ${vp.y}px, 0) scale(${vp.zoom})`;
  });

  private activePointerId: number | null = null;
  private ownsTouch = false;
  private interactionMode: 'pan' | 'marquee' | null = null;
  private pointerStartScreen: NFlowPoint | null = null;
  private panStartViewport: NFlowViewport | null = null;
  private marqueeStartLocal: NFlowPoint | null = null;
  private hasDraggedPane = false;
  private initialFitApplied = false;

  constructor() {
    this.store.bindHostCallbacks({
      onNodesCommit: (nextNodes) => this.nodes.set(nextNodes),
      onEdgesCommit: (nextEdges) => this.edges.set(nextEdges),
      onViewportCommit: (vp) => this.viewportChange.emit(vp),
      onSelectionCommit: (sel) => this.selectionChange.emit(sel),
      onConnectCommit: (conn) => this.connect.emit(conn),
      onEdgeReconnectCommit: (evt) => this.edgeReconnect.emit(evt),
      onConnectStartCommit: (origin) => this.connectStart.emit(origin),
      onConnectEndCommit: (conn) => this.connectEnd.emit(conn),
      onConnectDropOnPaneCommit: (evt) => {
        const origin = this.store.containerOrigin();
        this.store.openQuickAdd(
          evt.flowPosition,
          {
            x: evt.screenPosition.x - origin.x,
            y: evt.screenPosition.y - origin.y,
          },
          evt,
        );
        this.connectDropOnPane.emit(evt);
      },
    });

    effect(() => {
      this.store.syncExternalNodes(this.nodes());
    });

    effect(() => {
      this.store.syncExternalEdges(this.edges());
    });

    effect(() => {
      this.store.configure({
        minZoom: this.minZoom(),
        maxZoom: this.maxZoom(),
        connectionRadius: this.connectionRadius(),
        connectionLineType: this.connectionLineType(),
        connectionMode: this.connectionMode(),
        allowSelfConnections: this.allowSelfConnections(),
        autoConnect: this.autoConnect(),
        snapToGrid: this.snapToGrid(),
        snapGrid: this.snapGrid(),
        enableHelperLines: this.helperLines(),
        helperLineThreshold: this.helperLineThreshold(),
        reconnectableEdges: this.reconnectableEdges(),
        deleteEdgeOnReconnectDrop: this.deleteEdgeOnReconnectDrop(),
        editableWaypoints: this.editableWaypoints(),
        proximityConnect: this.proximityConnect(),
        proximityRadius: this.proximityRadius(),
        onlyRenderVisibleElements: this.onlyRenderVisibleElements(),
        viewportOverscan: this.viewportOverscan(),
        lodEnabled: this.lodEnabled(),
        lodThresholds: this.lodThresholds(),
        canvasEdgeLayer: this.canvasEdgeLayer(),
        showExecutionTelemetry: this.showExecutionTelemetry(),
        defaultEdgeOptions: this.defaultEdgeOptions(),
        isValidConnection: this.isValidConnection(),
      });
    });

    effect(() => {
      this.store.configure({ interactive: this.interactive() });
    });

    afterNextRender(() => {
      this.setupBrowserListeners();
    });
  }

  // Public reactive telemetry & imperative methods
  readonly performanceStats = this.store.performanceStats;
  readonly executionState = this.store.executionState;
  readonly executionSummary = this.store.executionSummary;
  readonly isReplaying = this.store.isReplaying;
  readonly graphDiff = this.store.graphDiff;
  readonly remotePeers = this.store.remotePeers;
  readonly savedSubflows = this.store.savedSubflows;
  readonly deduplicationLog = this.store.deduplicationLog;
  readonly codeModules = this.store.codeModules;
  readonly codeTestResults = this.store.codeTestResults;

  publishCodeModule(module: NFlowCodeModuleVersion): NFlowCodeModuleVersion {
    return this.store.publishCodeModule(module);
  }

  pinCodeModuleVersion(
    moduleId: string,
    version: string,
  ): NFlowCodeModuleVersion | null {
    return this.store.pinCodeModuleVersion(moduleId, version);
  }

  getCodeModule(
    moduleId: string,
    version?: string,
  ): NFlowCodeModuleVersion | null {
    return this.store.getCodeModule(moduleId, version);
  }

  listCodeModuleVersions(moduleId: string): NFlowCodeModuleVersion[] {
    return this.store.listCodeModuleVersions(moduleId);
  }

  runCodeNodeTests(
    nodeId: string,
    runner: NFlowCodeRunner,
  ): Promise<NFlowCodeTestSuiteResult | null> {
    return this.store.runCodeNodeTests(nodeId, runner);
  }

  runCodeNode(
    nodeId: string,
    input: Record<string, unknown>,
    runner: NFlowCodeRunner,
  ): Promise<NFlowCodeExecutionResult | null> {
    return this.store.runCodeNode(nodeId, input, runner);
  }

  reuseCodeModuleInFlow(
    moduleId: string,
    version?: string,
    position?: NFlowPoint,
    nodeId?: string,
  ): NFlowNode<NFlowCodeNodeData> | null {
    return this.store.reuseCodeModuleInFlow(moduleId, version, position, nodeId);
  }

  resetDeduplicationStore(): void {
    this.store.resetDeduplicationStore();
  }

  previewIntegrationNode(
    nodeId: string,
    samplePayload?: unknown,
  ): NFlowHttpRequestPreview | null {
    return this.store.previewIntegrationNode(nodeId, samplePayload);
  }

  runTriggerIntegrationFlow(
    triggerNodeId: string,
    incomingPayload: Record<string, unknown>,
    host: NFlowIntegrationHost,
  ): Promise<{
    runId: string;
    results: Array<{ nodeId: string; result: NFlowIntegrationExecutionResult }>;
  }> {
    return this.store.runTriggerIntegrationFlow(
      triggerNodeId,
      incomingPayload,
      host,
    );
  }

  setNodePinned(nodeId: string, pinned: boolean): void {
    this.store.setNodePinned(nodeId, pinned);
  }

  togglePinNode(nodeId: string): boolean {
    return this.store.togglePinNode(nodeId);
  }

  insertNodeOnEdge(
    edgeId: string,
    newNode: NFlowNode,
    options?: {
      targetHandle?: string | null;
      sourceHandle?: string | null;
      position?: NFlowPoint;
    },
  ): NFlowNode | null {
    return this.store.insertNodeOnEdge(edgeId, newNode, options);
  }

  deleteNodesAndReconnect(nodeIds: Iterable<string>): NFlowEdge[] {
    return this.store.deleteNodesAndReconnect(nodeIds);
  }

  deleteSelectedAndReconnect(): NFlowEdge[] {
    return this.store.deleteSelectedAndReconnect();
  }

  rearrangeBranch(
    rootNodeId: string | null = null,
    options?: NFlowLayoutOptions,
  ): void {
    this.store.rearrangeBranch(rootNodeId, options);
  }

  extractSubflow(options: {
    name: string;
    description?: string;
    nodeIds?: Iterable<string>;
    id?: string;
  }): {
    definition: NFlowSubflowDefinition;
    instanceNode: NFlowNode<NFlowSubflowInstanceData>;
  } | null {
    return this.store.extractSubflow(options);
  }

  instantiateSavedSubflow(
    subflowId: string,
    position?: NFlowPoint,
  ): NFlowNode<NFlowSubflowInstanceData> | null {
    return this.store.instantiateSavedSubflow(subflowId, position);
  }

  expandSubflowInstance(instanceNodeId: string): boolean {
    return this.store.expandSubflowInstance(instanceNodeId);
  }

  openQuickAdd(flowPosition?: NFlowPoint, screenPosition?: NFlowPoint): void {
    this.store.openQuickAdd(flowPosition, screenPosition);
  }

  closeQuickAdd(): void {
    this.store.closeQuickAdd();
  }

  connectCollab(
    adapter: NFlowCollabAdapter,
    peer: Omit<NFlowRemotePeer, 'lastSeen'>,
  ): void {
    this.store.connectCollab(adapter, peer);
  }

  disconnectCollab(): void {
    this.store.disconnectCollab();
  }

  exportMermaid(options?: NFlowMermaidExportOptions): string {
    return this.store.exportMermaid(options);
  }

  importMermaid(source: string): { nodes: NFlowNode[]; edges: NFlowEdge[] } {
    return this.store.importMermaid(source);
  }

  exportSvg(options?: NFlowSvgExportOptions): string {
    return this.store.exportSvg(options);
  }

  exportJsonSchema(): Record<string, unknown> {
    return this.store.exportJsonSchema();
  }

  protected removedNodeLabel(node: NFlowNode): string {
    const title = node.data?.['title'] ?? node.data?.['label'];
    return typeof title === 'string' && title.length > 0 ? title : node.id;
  }

  startExecutionTrace(runId: string, name?: string): NFlowExecutionTrace {
    return this.store.startExecutionTrace(runId, name);
  }

  recordExecutionEvent(event: NFlowExecutionEvent): void {
    this.store.recordExecutionEvent(event);
  }

  setNodeExecution(
    nodeId: string,
    patch: Partial<NFlowNodeExecutionTelemetry> & {
      status: NFlowExecutionStatus;
    },
  ): void {
    this.store.setNodeExecution(nodeId, patch);
  }

  setEdgeExecution(
    edgeId: string,
    patch: Partial<NFlowEdgeExecutionTelemetry> & {
      status: NFlowExecutionStatus;
    },
  ): void {
    this.store.setEdgeExecution(edgeId, patch);
  }

  loadExecutionTrace(trace: NFlowExecutionTrace, stepIndex?: number): void {
    this.store.loadExecutionTrace(trace, stepIndex);
  }

  seekExecutionStep(stepIndex: number): void {
    this.store.seekExecutionStep(stepIndex);
  }

  exitReplay(): void {
    this.store.exitReplay();
  }

  clearExecution(): void {
    this.store.clearExecution();
  }

  inspectNode(nodeId: string): void {
    this.store.inspectNode(nodeId);
  }

  inspectEdge(edgeId: string): void {
    this.store.inspectEdge(edgeId);
  }

  clearInspection(): void {
    this.store.clearInspection();
  }

  compareWithSnapshot(
    base: Pick<NFlowSnapshot, 'nodes' | 'edges'>,
    options?: NFlowDiffOptions,
  ): NFlowGraphDiff {
    return this.store.compareWithSnapshot(base, options);
  }

  clearGraphDiff(): void {
    this.store.clearGraphDiff();
  }

  fitView(options?: NFlowFitViewOptions): void {
    this.updateContainerBounds();
    this.store.fitView(options);
  }

  zoomIn(step?: number): void {
    this.store.zoomIn(step);
  }

  zoomOut(step?: number): void {
    this.store.zoomOut(step);
  }

  setViewport(viewport: NFlowViewport): void {
    this.store.setViewport(viewport);
  }

  deleteSelected(): void {
    this.store.deleteSelected();
  }

  undo(): boolean {
    return this.store.undo();
  }

  redo(): boolean {
    return this.store.redo();
  }

  copySelected(): number {
    return this.store.copySelected();
  }

  paste(): NFlowNode[] {
    return this.store.paste();
  }

  duplicateSelected(): NFlowNode[] {
    return this.store.duplicateSelected();
  }

  autoLayout(options?: NFlowLayoutOptions, fitAfter = true): void {
    this.updateContainerBounds();
    this.store.autoLayout(options, fitAfter);
  }

  toggleGroupCollapse(groupId: string): void {
    this.store.toggleGroupCollapse(groupId);
  }

  groupSelectedNodes(options?: { label?: string; id?: string }): NFlowNode | null {
    return this.store.groupSelectedNodes(options);
  }

  ungroupNode(groupId: string): void {
    this.store.ungroupNode(groupId);
  }

  toObject<
    TNodeData = Record<string, unknown>,
    TEdgeData = Record<string, unknown>,
  >(): NFlowSnapshot<TNodeData, TEdgeData> {
    return this.store.toObject<TNodeData, TEdgeData>();
  }

  protected onPanePointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.button !== 1) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-nf-nodrag="true"], .nf-node, .nf-edge')) {
      return;
    }

    this.updateContainerBounds();
    this.elementRef.nativeElement.focus({ preventScroll: true });

    const useMarquee =
      event.button === 0 && (event.shiftKey || this.selectionOnDrag());

    if (!useMarquee && !this.panOnDrag() && event.button !== 1) {
      this.store.clearSelection();
      this.paneClick.emit(event);
      return;
    }

    this.activePointerId = event.pointerId;
    this.pointerStartScreen = { x: event.clientX, y: event.clientY };
    this.hasDraggedPane = false;
    this.elementRef.nativeElement.setPointerCapture?.(event.pointerId);

    if (useMarquee) {
      this.interactionMode = 'marquee';
      const origin = this.store.containerOrigin();
      this.marqueeStartLocal = {
        x: event.clientX - origin.x,
        y: event.clientY - origin.y,
      };
    } else {
      this.interactionMode = 'pan';
      this.panStartViewport = { ...this.store.viewport() };
      this.store.setPanning(true);
    }
  }

  protected onPanePointerMove(event: PointerEvent): void {
    if (this.store.localPeer()) {
      const flowPt = this.store.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      this.store.broadcastCursor(flowPt);
    }

    if (this.activePointerId !== event.pointerId || !this.pointerStartScreen) {
      return;
    }

    const dx = event.clientX - this.pointerStartScreen.x;
    const dy = event.clientY - this.pointerStartScreen.y;

    if (!this.hasDraggedPane && Math.hypot(dx, dy) < 3) {
      return;
    }
    this.hasDraggedPane = true;

    if (this.interactionMode === 'pan' && this.panStartViewport) {
      this.store.setViewport({
        x: this.panStartViewport.x + dx,
        y: this.panStartViewport.y + dy,
        zoom: this.panStartViewport.zoom,
      });
    } else if (this.interactionMode === 'marquee' && this.marqueeStartLocal) {
      const origin = this.store.containerOrigin();
      const currentLocal: NFlowPoint = {
        x: event.clientX - origin.x,
        y: event.clientY - origin.y,
      };
      const localRect = normalizeRect(this.marqueeStartLocal, currentLocal);
      this.store.setSelectionBox(localRect);

      const vp = this.store.viewport();
      this.store.selectNodesInFlowRect({
        x: (localRect.x - vp.x) / vp.zoom,
        y: (localRect.y - vp.y) / vp.zoom,
        width: localRect.width / vp.zoom,
        height: localRect.height / vp.zoom,
      });
    }
  }

  /** Controls, and content of a node that scrolls, keep the browser's gestures. */
  protected onTouchStart(event: TouchEvent): void {
    const target = event.target as Element;
    this.ownsTouch =
      !target.closest(NO_DRAG_SELECTOR) &&
      !scrollsInside(target, this.elementRef.nativeElement);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.ownsTouch) keepTouch(event);
  }

  protected onPanePointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    const dragged = this.hasDraggedPane;
    this.activePointerId = null;
    this.interactionMode = null;
    this.pointerStartScreen = null;
    this.panStartViewport = null;
    this.marqueeStartLocal = null;
    this.hasDraggedPane = false;
    this.store.setPanning(false);
    this.store.setSelectionBox(null);

    try {
      this.elementRef.nativeElement.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore if pointer capture already released.
    }

    if (!dragged) {
      this.store.closeQuickAdd();
      this.store.clearSelection();
      this.paneClick.emit(event);
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      if (event.shiftKey) {
        this.store.deleteSelectedAndReconnect();
      } else {
        this.store.deleteSelected();
      }
      return;
    }

    if (event.key === 'Escape') {
      this.store.closeQuickAdd();
      this.store.cancelConnection();
      this.store.clearSelection();
      return;
    }

    if (
      ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') ||
      event.key === '/'
    ) {
      event.preventDefault();
      this.store.openQuickAdd();
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      this.store.focusNextNode(event.shiftKey);
      return;
    }

    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight'
    ) {
      event.preventDefault();
      const dirMap = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      } as const;
      if (event.altKey) {
        this.store.focusDirectionalNode(dirMap[event.key]);
      } else {
        const step = event.shiftKey ? 4 : 16;
        const dx =
          event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0;
        const dy =
          event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0;
        if (!this.store.nudgeSelectedNodes(dx, dy)) {
          this.store.focusDirectionalNode(dirMap[event.key]);
        }
      }
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      this.store.selectAll();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        this.store.redo();
      } else {
        this.store.undo();
      }
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.store.redo();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      if (this.store.selectedNodes().length > 0) {
        event.preventDefault();
        this.store.copySelected();
      }
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') {
      if (this.store.hasClipboard()) {
        event.preventDefault();
        this.store.paste();
      }
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
      if (this.store.selectedNodes().length > 0) {
        event.preventDefault();
        this.store.duplicateSelected();
      }
      return;
    }

    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      this.store.zoomIn();
      return;
    }

    if (event.key === '-') {
      event.preventDefault();
      this.store.zoomOut();
      return;
    }

    if (event.key === '0') {
      event.preventDefault();
      this.fitView();
    }
  }

  private setupBrowserListeners(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const host = this.elementRef.nativeElement;
    this.updateContainerBounds();

    const onWheel = (event: WheelEvent) => {
      if (!this.zoomOnScroll()) {
        return;
      }
      event.preventDefault();
      this.updateContainerBounds();

      const origin = this.store.containerOrigin();
      const anchorLocal: NFlowPoint = {
        x: event.clientX - origin.x,
        y: event.clientY - origin.y,
      };
      const intensity = event.ctrlKey ? 0.008 : 0.0018;
      const factor = Math.exp(-event.deltaY * intensity);
      this.store.zoomTo(this.store.viewport().zoom * factor, anchorLocal);
    };

    host.addEventListener('wheel', onWheel, { passive: false });
    this.destroyRef.onDestroy(() => host.removeEventListener('wheel', onWheel));

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        this.updateContainerBounds();
        if (this.fitViewOnInit() && !this.initialFitApplied) {
          this.initialFitApplied = true;
          this.store.fitView();
        }
      });
      observer.observe(host);
      this.destroyRef.onDestroy(() => observer.disconnect());
    }

    if (this.fitViewOnInit() && !this.initialFitApplied) {
      const size = this.store.containerSize();
      if (size.width > 0 && size.height > 0) {
        this.initialFitApplied = true;
        queueMicrotask(() => this.store.fitView());
      }
    }
  }

  private updateContainerBounds(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const rect = this.elementRef.nativeElement.getBoundingClientRect();
    this.store.setContainerBounds(
      { x: rect.left, y: rect.top },
      { width: rect.width, height: rect.height },
    );
  }
}
