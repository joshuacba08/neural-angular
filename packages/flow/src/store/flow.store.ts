import {
  Injectable,
  computed,
  inject,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import {
  DEFAULT_LOD_THRESHOLDS,
  addEdge,
  appendExecutionEvent,
  applyCollabOperation,
  buildHandleSpatialIndex,
  buildNodeSpatialIndex,
  calculateFitViewViewport,
  clamp,
  clampChildPositionToParent,
  cloneSubgraph,
  computeExpandedParentBounds,
  computeGroupBoundsForNodes,
  createCodeModuleRegistry,
  createCodeNodeFromModule,
  createEmptyExecutionState,
  createExecutionTrace,
  createInMemoryDeduplicationStore,
  deleteNodesAndReconnect,
  diffWorkflowGraphs,
  estimatePayloadBytes,
  executeIntegrationStep,
  exportFlowToJsonSchema,
  exportFlowToMermaid,
  exportFlowToSvg,
  extractSubflowFromSelection,
  findDirectionalNeighborNode,
  findNearestMagneticHandle,
  findProximityConnection,
  findVisibleCollapsedAncestor,
  flowToScreenPosition,
  formatPayloadPreview,
  getAccessibleNodeLabel,
  getEdgePath,
  getEffectiveHiddenNodeIds,
  getHandleAnchorPoint,
  getShapeAnchor,
  getKeyboardSelectionCycle,
  getNodeDimensions,
  getNodesBounds,
  getSmartPath,
  getVisibleFlowRect,
  getWaypointPath,
  importMermaidToFlow,
  insertNodeOnEdge,
  instantiateSubflow,
  layoutWorkflowGraph,
  previewHttpIntegrationRequest,
  queryVisibleNodeIds,
  rearrangeBranchPreservingPinned,
  reconstructExecutionStateAt,
  rectsIntersect,
  resolveAbsolutePositions,
  resolveHelperLines,
  resolveLodLevel,
  runCodeModuleTests,
  runCodeModuleWithValidation,
  screenToFlowPosition,
  snapPositionToGrid,
  sortNodesForRendering,
  summarizeExecutionState,
  zoomAtPoint,
  type NFlowCollabAdapter,
  type NFlowCollabOp,
  type NFlowCodeExecutionResult,
  type NFlowCodeModuleVersion,
  type NFlowCodeNodeData,
  type NFlowCodeRunner,
  type NFlowCodeTestSuiteResult,
  type NFlowConnection,
  type NFlowConnectionDropEvent,
  type NFlowConnectionState,
  type NFlowDefaultEdgeOptions,
  type NFlowDeduplicationRecord,
  type NFlowDiffOptions,
  type NFlowDiffStatus,
  type NFlowDimensions,
  type NFlowDirection,
  type NFlowEdge,
  type NFlowEdgeAnimation,
  type NFlowEdgeDiff,
  type NFlowEdgeExecutionTelemetry,
  type NFlowEdgeType,
  type NFlowExecutionEvent,
  type NFlowExecutionState,
  type NFlowExecutionStatus,
  type NFlowExecutionSummary,
  type NFlowExecutionTrace,
  type NFlowFitViewOptions,
  type NFlowGraphDiff,
  type NFlowHandleBounds,
  type NFlowHandleType,
  type NFlowHelperLine,
  type NFlowHttpIntegrationConfig,
  type NFlowHttpRequestPreview,
  type NFlowIntegrationExecutionResult,
  type NFlowIntegrationHost,
  type NFlowLayoutOptions,
  type NFlowLodLevel,
  type NFlowLodThresholds,
  type NFlowMarkerConfig,
  type NFlowMarkerInput,
  type NFlowMermaidExportOptions,
  type NFlowNode,
  type NFlowNodeDiff,
  type NFlowNodeExecutionTelemetry,
  type NFlowPerformanceStats,
  type NFlowPoint,
  type NFlowPosition,
  type NFlowProximityCandidate,
  type NFlowQuickAddItem,
  type NFlowRect,
  type NFlowRemotePeer,
  type NFlowSnapshot,
  type NFlowSnapTarget,
  type NFlowSubflowDefinition,
  type NFlowSubflowInstanceData,
  type NFlowSvgExportOptions,
  type NFlowTriggerConfig,
  type NFlowValidConnectionFn,
  type NFlowViewport,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../i18n/flow-messages.provider.js';

export interface NFlowResolvedEdge {
  readonly edge: NFlowEdge;
  readonly path: string;
  readonly labelX: number;
  readonly labelY: number;
  readonly sourceX: number;
  readonly sourceY: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly waypoints: readonly NFlowPoint[];
  readonly animation: NFlowEdgeAnimation;
  readonly pulseColor: string;
  readonly pulseDuration: number;
  readonly strokeColor: string;
  readonly strokeWidth: number;
  readonly selected: boolean;
  readonly hovered: boolean;
  readonly markerStartId: string | null;
  readonly markerEndId: string | null;
  readonly execution?: NFlowEdgeExecutionTelemetry;
  readonly diffStatus?: NFlowDiffStatus;
}

export interface NFlowResolvedMarker {
  readonly id: string;
  readonly type: 'arrow' | 'arrowclosed';
  readonly color: string;
  readonly width: number;
  readonly height: number;
  readonly strokeWidth: number;
}

export interface NFlowResolvedConnectionLine {
  readonly path: string;
  readonly fromPoint: NFlowPoint;
  readonly toPoint: NFlowPoint;
  readonly snapTarget: NFlowSnapTarget | null;
}

export interface NFlowResolvedProximityLine {
  readonly path: string;
  readonly candidate: NFlowProximityCandidate;
}

interface NFlowHistoryEntry {
  readonly nodes: NFlowNode[];
  readonly edges: NFlowEdge[];
}

const MAX_HISTORY_ENTRIES = 50;

/** Keyboard moves closer than this, in milliseconds, are one step to undo. */
const NUDGE_STEP_MS = 800;
const COLLAPSED_GROUP_SIZE: Readonly<NFlowDimensions> = {
  width: 248,
  height: 52,
};

const OPPOSITE_POSITION: Record<NFlowPosition, NFlowPosition> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

function makeHandleKey(
  nodeId: string,
  type: NFlowHandleType,
  id: string | null | undefined,
): string {
  return `${nodeId}::${type}::${id ?? ''}`;
}

function normalizeMarker(
  input: NFlowMarkerInput | undefined,
  fallbackColor: string,
): NFlowMarkerConfig | null {
  if (!input) {
    return null;
  }
  if (typeof input === 'string') {
    return {
      type: input,
      color: fallbackColor,
      width: 14,
      height: 14,
      strokeWidth: 1.75,
    };
  }
  return {
    type: input.type,
    color: input.color ?? fallbackColor,
    width: input.width ?? 14,
    height: input.height ?? 14,
    strokeWidth: input.strokeWidth ?? 1.75,
  };
}

function makeMarkerId(prefix: string, marker: NFlowMarkerConfig): string {
  const safeColor = (marker.color ?? 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${prefix}-${marker.type}-${safeColor}-${marker.width ?? 14}x${marker.height ?? 14}`;
}

function cloneGraphState(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
): NFlowHistoryEntry {
  return {
    nodes: nodes.map((node) => ({
      ...node,
      position: { ...node.position },
      data: { ...node.data },
    })),
    edges: edges.map((edge) => ({
      ...edge,
      waypoints: edge.waypoints?.map((pt) => ({ ...pt })),
      data: edge.data ? { ...edge.data } : undefined,
    })),
  };
}

/**
 * A state signal of `NFlowStore`. Read it like any signal. `set()` and
 * `update()` still work, but are deprecated: change the state through the
 * store's actions, such as `configure()`, `setNodes()` or `setViewport()`.
 * The next major version exposes these signals as read-only `Signal<T>`.
 */
export interface NFlowStoreSignal<T> extends Signal<T> {
  /**
   * @deprecated Writing a store signal directly skips the store's actions.
   * Use `configure()`, `setNodes()`, `setEdges()`, `setViewport()` or
   * another action. Removed in the next major version.
   */
  set(value: T): void;
  /**
   * @deprecated Writing a store signal directly skips the store's actions.
   * Use `configure()`, `setNodes()`, `setEdges()`, `setViewport()` or
   * another action. Removed in the next major version.
   */
  update(updateFn: (value: T) => T): void;
}

/** A handle that the keyboard can connect to. */
interface KeyboardTarget {
  point: NFlowPoint;
  snapTarget: NFlowSnapTarget;
}

/** Options of an `n-flow` that `NFlowStore.configure()` accepts. `<n-flow>` sets them from its inputs. */
export interface NFlowStoreConfig {
  minZoom: number;
  maxZoom: number;
  snapToGrid: boolean;
  snapGrid: readonly [number, number];
  enableHelperLines: boolean;
  helperLineThreshold: number;
  connectionRadius: number;
  connectionLineType: NFlowEdgeType;
  connectionMode: 'strict' | 'loose';
  allowSelfConnections: boolean;
  reconnectableEdges: boolean;
  deleteEdgeOnReconnectDrop: boolean;
  editableWaypoints: boolean;
  proximityConnect: boolean;
  proximityRadius: number;
  onlyRenderVisibleElements: boolean;
  viewportOverscan: number;
  lodEnabled: boolean;
  lodThresholds: NFlowLodThresholds;
  canvasEdgeLayer: boolean;
  showExecutionTelemetry: boolean;
  defaultEdgeOptions: NFlowDefaultEdgeOptions;
  isValidConnection: NFlowValidConnectionFn | undefined;
  interactive: boolean;
  autoConnect: boolean;
  autoPan: boolean;
}

// Until the next major version the public signal is the private writable one,
// typed so that writing it is deprecated. Then it becomes `state.asReadonly()`.
function exposeState<T>(state: WritableSignal<T>): NFlowStoreSignal<T> {
  return state;
}

let storeInstanceCounter = 0;

/** State and actions of an `n-flow`: nodes, edges, selection, viewport, history and execution. Inject it in a child of the flow. */
@Injectable()
export class NFlowStore {
  private readonly t = injectNFlowMessages();
  readonly instanceId = `nf-${++storeInstanceCounter}`;

  // Core reactive state
  private readonly nodesState = signal<NFlowNode[]>([]);
  readonly nodes = exposeState(this.nodesState);
  private readonly edgesState = signal<NFlowEdge[]>([]);
  readonly edges = exposeState(this.edgesState);
  private readonly viewportState = signal<NFlowViewport>({ x: 0, y: 0, zoom: 1 });
  readonly viewport = exposeState(this.viewportState);
  private readonly containerSizeState = signal<NFlowDimensions>({ width: 0, height: 0 });
  readonly containerSize = exposeState(this.containerSizeState);
  private readonly containerOriginState = signal<NFlowPoint>({ x: 0, y: 0 });
  readonly containerOrigin = exposeState(this.containerOriginState);

  // Configuration signals synced from <n-flow>
  private readonly minZoomState = signal(0.1);
  readonly minZoom = exposeState(this.minZoomState);
  private readonly maxZoomState = signal(3);
  readonly maxZoom = exposeState(this.maxZoomState);
  private readonly snapToGridState = signal(false);
  readonly snapToGrid = exposeState(this.snapToGridState);
  private readonly snapGridState = signal<readonly [number, number]>([16, 16]);
  readonly snapGrid = exposeState(this.snapGridState);
  private readonly enableHelperLinesState = signal(true);
  readonly enableHelperLines = exposeState(this.enableHelperLinesState);
  private readonly helperLineThresholdState = signal(7);
  readonly helperLineThreshold = exposeState(this.helperLineThresholdState);
  private readonly connectionRadiusState = signal(38);
  readonly connectionRadius = exposeState(this.connectionRadiusState);
  private readonly connectionLineTypeState = signal<NFlowEdgeType>('bezier');
  readonly connectionLineType = exposeState(this.connectionLineTypeState);
  private readonly connectionModeState = signal<'strict' | 'loose'>('strict');
  readonly connectionMode = exposeState(this.connectionModeState);
  private readonly allowSelfConnectionsState = signal(false);
  readonly allowSelfConnections = exposeState(this.allowSelfConnectionsState);
  private readonly reconnectableEdgesState = signal(true);
  readonly reconnectableEdges = exposeState(this.reconnectableEdgesState);
  private readonly deleteEdgeOnReconnectDropState = signal(true);
  readonly deleteEdgeOnReconnectDrop = exposeState(this.deleteEdgeOnReconnectDropState);
  private readonly editableWaypointsState = signal(true);
  readonly editableWaypoints = exposeState(this.editableWaypointsState);
  private readonly proximityConnectState = signal(false);
  readonly proximityConnect = exposeState(this.proximityConnectState);
  private readonly proximityRadiusState = signal(130);
  readonly proximityRadius = exposeState(this.proximityRadiusState);
  private readonly onlyRenderVisibleElementsState = signal(false);
  readonly onlyRenderVisibleElements = exposeState(this.onlyRenderVisibleElementsState);
  private readonly viewportOverscanState = signal(240);
  readonly viewportOverscan = exposeState(this.viewportOverscanState);
  private readonly lodEnabledState = signal(false);
  readonly lodEnabled = exposeState(this.lodEnabledState);
  private readonly lodThresholdsState = signal<NFlowLodThresholds>({
    ...DEFAULT_LOD_THRESHOLDS,
  });
  readonly lodThresholds = exposeState(this.lodThresholdsState);
  private readonly canvasEdgeLayerState = signal(false);
  readonly canvasEdgeLayer = exposeState(this.canvasEdgeLayerState);
  private readonly defaultEdgeOptionsState = signal<NFlowDefaultEdgeOptions>({});
  readonly defaultEdgeOptions = exposeState(this.defaultEdgeOptionsState);
  private readonly isValidConnectionState = signal<NFlowValidConnectionFn | undefined>(
    undefined,
  );
  readonly isValidConnection = exposeState(this.isValidConnectionState);
  private readonly interactiveState = signal(true);
  readonly interactive = exposeState(this.interactiveState);
  private readonly autoConnectState = signal(true);
  readonly autoConnect = exposeState(this.autoConnectState);
  private readonly autoPanState = signal(true);
  readonly autoPan = exposeState(this.autoPanState);

  // Runtime interaction state
  private readonly nodeMeasurementsState = signal<ReadonlyMap<string, NFlowDimensions>>(
    new Map(),
  );
  readonly nodeMeasurements = exposeState(this.nodeMeasurementsState);
  private readonly handlesState = signal<ReadonlyMap<string, NFlowHandleBounds>>(new Map());
  readonly handles = exposeState(this.handlesState);
  private readonly draggingNodeIdsState = signal<ReadonlySet<string>>(new Set());
  readonly draggingNodeIds = exposeState(this.draggingNodeIdsState);
  private readonly connectionStateState = signal<NFlowConnectionState | null>(null);
  readonly connectionState = exposeState(this.connectionStateState);
  private readonly helperLinesState = signal<NFlowHelperLine[]>([]);
  readonly helperLines = exposeState(this.helperLinesState);
  private readonly proximityCandidateState = signal<NFlowProximityCandidate | null>(null);
  readonly proximityCandidate = exposeState(this.proximityCandidateState);
  private readonly selectionBoxState = signal<NFlowRect | null>(null);
  readonly selectionBox = exposeState(this.selectionBoxState);
  private readonly hoveredEdgeIdState = signal<string | null>(null);
  readonly hoveredEdgeId = exposeState(this.hoveredEdgeIdState);
  private readonly isPanningState = signal(false);
  readonly isPanning = exposeState(this.isPanningState);

  // v0.4.0 Execution Telemetry, Time-Travel Replay & Visual Graph Diff
  private readonly showExecutionTelemetryState = signal(true);
  readonly showExecutionTelemetry = exposeState(this.showExecutionTelemetryState);
  private readonly executionStateState = signal<NFlowExecutionState>(
    createEmptyExecutionState(),
  );
  readonly executionState = exposeState(this.executionStateState);
  private readonly activeTraceState = signal<NFlowExecutionTrace | null>(null);
  readonly activeTrace = exposeState(this.activeTraceState);
  private readonly isReplayingState = signal(false);
  readonly isReplaying = exposeState(this.isReplayingState);
  private readonly inspectedTargetState = signal<{
    kind: 'node' | 'edge';
    id: string;
  } | null>(null);
  readonly inspectedTarget = exposeState(this.inspectedTargetState);
  private readonly graphDiffState = signal<NFlowGraphDiff | null>(null);
  readonly graphDiff = exposeState(this.graphDiffState);

  readonly executionSummary = computed<NFlowExecutionSummary>(() =>
    summarizeExecutionState(this.executionState()),
  );
  readonly hasExecutionData = computed(() => {
    const st = this.executionState();
    return (
      st.runId !== null ||
      Object.keys(st.nodeTelemetry).length > 0 ||
      Object.keys(st.edgeTelemetry).length > 0
    );
  });
  readonly replayStepIndex = computed(() => this.executionState().stepIndex);
  readonly replayTotalSteps = computed(
    () => this.activeTrace()?.events.length ?? this.executionState().totalSteps,
  );

  // v0.5.0 Quick-Add Command Palette, Multiplayer Collab & WCAG 2.2 AA A11y
  private readonly quickAddPaletteState = signal<{
    open: boolean;
    screenPosition: NFlowPoint;
    flowPosition: NFlowPoint;
    dropEvent: NFlowConnectionDropEvent | null;
  } | null>(null);
  readonly quickAddState = exposeState(this.quickAddPaletteState);

  private readonly remotePeersState = signal<ReadonlyMap<string, NFlowRemotePeer>>(
    new Map(),
  );
  readonly remotePeers = exposeState(this.remotePeersState);
  private readonly localPeerState = signal<Omit<NFlowRemotePeer, 'lastSeen'> | null>(null);
  readonly localPeer = exposeState(this.localPeerState);
  private readonly ariaAnnouncementState = signal('');
  readonly ariaAnnouncement = exposeState(this.ariaAnnouncementState);

  readonly remotePeerList = computed(() => [...this.remotePeers().values()]);
  readonly remoteSelectedPeerByNodeId = computed(() => {
    const map = new Map<string, NFlowRemotePeer>();
    for (const peer of this.remotePeers().values()) {
      for (const nodeId of peer.selectedNodeIds ?? []) {
        if (!map.has(nodeId)) {
          map.set(nodeId, peer);
        }
      }
    }
    return map;
  });

  private collabAdapter: NFlowCollabAdapter | null = null;
  private collabTick = 0;
  private quickAddCounter = 0;
  private quickAddHosts = 0;
  private keyboardTargets: KeyboardTarget[] = [];
  private keyboardTargetIndex = -1;
  private edgeFocusNodeId: string | null = null;
  private lastNudge: { key: string; nodes: NFlowNode[]; time: number } | null =
    null;

  // v0.6.0 Reusable Subflow Library
  private readonly savedSubflowsState = signal<NFlowSubflowDefinition[]>([]);
  readonly savedSubflows = exposeState(this.savedSubflowsState);
  private subflowCounter = 0;
  private subflowInstanceCounts = new Map<string, number>();

  // v0.7.0 Triggers, Field Mapping, Retries & Deduplication
  private readonly deduplicationLogState = signal<NFlowDeduplicationRecord[]>([]);
  readonly deduplicationLog = exposeState(this.deduplicationLogState);
  private readonly dedupStore = createInMemoryDeduplicationStore();
  private integrationRunCounter = 0;

  // v0.8.0 Versioned Executable Code Modules & Fixture Tests
  private readonly codeModulesState = signal<NFlowCodeModuleVersion[]>([]);
  readonly codeModules = exposeState(this.codeModulesState);
  private readonly codeTestResultsState = signal<Record<string, NFlowCodeTestSuiteResult>>(
    {},
  );
  readonly codeTestResults = exposeState(this.codeTestResultsState);
  private readonly codeRegistry = createCodeModuleRegistry();
  private codeNodeCounter = 0;

  // Remember expanded group sizes when collapsing/expanding
  private readonly expandedGroupSizes = new Map<string, NFlowDimensions>();

  // Transactional Undo/Redo & Clipboard state
  private readonly past = signal<NFlowHistoryEntry[]>([]);
  private readonly future = signal<NFlowHistoryEntry[]>([]);
  private readonly clipboard = signal<NFlowHistoryEntry | null>(null);
  private pasteCounter = 0;
  private traceCounter = 0;

  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
  readonly hasClipboard = computed(
    () => (this.clipboard()?.nodes.length ?? 0) > 0,
  );

  // External host sync hooks wired by <n-flow>
  private onNodesCommit?: (nodes: NFlowNode[]) => void;
  private onEdgesCommit?: (edges: NFlowEdge[]) => void;
  private onViewportCommit?: (viewport: NFlowViewport) => void;
  private onSelectionCommit?: (selection: {
    nodes: NFlowNode[];
    edges: NFlowEdge[];
  }) => void;
  private onConnectCommit?: (connection: NFlowConnection) => void;
  private onEdgeReconnectCommit?: (event: {
    oldEdge: NFlowEdge;
    newConnection: NFlowConnection;
  }) => void;
  private onConnectStartCommit?: (origin: {
    nodeId: string;
    handleId: string | null;
    handleType: NFlowHandleType;
  }) => void;
  private onConnectEndCommit?: (
    connection: NFlowConnection | null,
  ) => void;
  private onConnectDropOnPaneCommit?: (
    event: NFlowConnectionDropEvent,
  ) => void;

  // Derived signals (hierarchy-aware!)
  readonly nodesById = computed(() => {
    const map = new Map<string, NFlowNode>();
    for (const node of this.nodes()) {
      map.set(node.id, node);
    }
    return map;
  });

  readonly absolutePositions = computed(() =>
    resolveAbsolutePositions(this.nodes()),
  );

  readonly effectiveHiddenNodeIds = computed(() =>
    getEffectiveHiddenNodeIds(this.nodes()),
  );

  readonly visibleNodes = computed(() => {
    const hidden = this.effectiveHiddenNodeIds();
    const visible = this.nodes().filter((node) => !hidden.has(node.id));
    return sortNodesForRendering(visible);
  });

  // High-scale Quadtree spatial indexes (O(log n) culling, marquee & snapping)
  readonly nodeSpatialIndex = computed(() =>
    buildNodeSpatialIndex(
      this.nodes(),
      this.absolutePositions(),
      this.nodeMeasurements(),
      this.effectiveHiddenNodeIds(),
    ),
  );

  readonly handleSpatialIndex = computed(() =>
    buildHandleSpatialIndex(
      this.handles().values(),
      this.nodesById(),
      this.absolutePositions(),
      this.effectiveHiddenNodeIds(),
    ),
  );

  readonly visibleFlowRect = computed(() =>
    getVisibleFlowRect(
      this.viewport(),
      this.containerSize(),
      this.viewportOverscan(),
    ),
  );

  readonly lodLevel = computed<NFlowLodLevel>(() =>
    this.lodEnabled()
      ? resolveLodLevel(this.viewport().zoom, this.lodThresholds())
      : 'full',
  );

  /** Node of the current connection, whose handle has the pointer. */
  private readonly connectingNodeId = computed(
    () => this.connectionState()?.fromNodeId ?? null,
  );

  readonly renderedNodeIdSet = computed<ReadonlySet<string> | null>(() => {
    if (!this.onlyRenderVisibleElements()) {
      return null;
    }
    const size = this.containerSize();
    if (size.width <= 0 || size.height <= 0) {
      return null;
    }

    const pinned = new Set<string>();
    for (const id of this.draggingNodeIds()) {
      pinned.add(id);
    }
    for (const node of this.selectedNodes()) {
      pinned.add(node.id);
    }
    const connectingNodeId = this.connectingNodeId();
    if (connectingNodeId) {
      pinned.add(connectingNodeId);
    }

    const visibleSet = queryVisibleNodeIds(
      this.nodeSpatialIndex(),
      this.visibleFlowRect(),
      pinned,
    );

    // Ensure parent groups of visible children remain mounted
    const nodesMap = this.nodesById();
    for (const id of [...visibleSet]) {
      let parentId = nodesMap.get(id)?.parentId;
      const seen = new Set<string>([id]);
      while (parentId && !seen.has(parentId)) {
        seen.add(parentId);
        visibleSet.add(parentId);
        parentId = nodesMap.get(parentId)?.parentId;
      }
    }

    return visibleSet;
  });

  readonly renderedNodes = computed(() => {
    const idSet = this.renderedNodeIdSet();
    const allVisible = this.visibleNodes();
    if (!idSet) {
      return allVisible;
    }
    return allVisible.filter((node) => idSet.has(node.id));
  });

  readonly selectedNodes = computed(() =>
    this.nodes().filter((node) => node.selected),
  );

  readonly selectedEdges = computed(() =>
    this.edges().filter((edge) => edge.selected),
  );

  readonly nodesBounds = computed(() =>
    getNodesBounds(this.nodes(), this.nodeMeasurements(), {
      absolutePositions: this.absolutePositions(),
      hiddenNodeIds: this.effectiveHiddenNodeIds(),
    }),
  );

  readonly resolvedEdgesAndMarkers = computed(() => {
    const nodesMap = this.nodesById();
    const absMap = this.absolutePositions();
    const hiddenIds = this.effectiveHiddenNodeIds();
    const renderedIds = this.renderedNodeIdSet();
    const viewRect = renderedIds ? this.visibleFlowRect() : null;
    const measured = this.nodeMeasurements();
    const handleMap = this.handles();
    const defaults = this.defaultEdgeOptions();
    const hoveredId = this.hoveredEdgeId();
    const reconnectingId = this.connectionState()?.reconnectingEdgeId;
    const markerMap = new Map<string, NFlowResolvedMarker>();
    const resolved: NFlowResolvedEdge[] = [];

    // Precompute obstacle rectangles once for any 'smart' routed edge
    const hasSmartEdge =
      defaults.type === 'smart' ||
      this.edges().some((e) => e.type === 'smart');
    const obstacleRectsById = new Map<string, NFlowRect>();
    if (hasSmartEdge) {
      for (const node of this.visibleNodes()) {
        if (node.type === 'group' && !node.collapsed) {
          continue;
        }
        const abs = absMap.get(node.id) ?? node.position;
        const dims = this.getEffectiveNodeDimensions(node, measured);
        obstacleRectsById.set(node.id, {
          x: abs.x,
          y: abs.y,
          width: dims.width,
          height: dims.height,
        });
      }
    }

    for (const edge of this.edges()) {
      if (edge.hidden || edge.id === reconnectingId) {
        continue;
      }

      const rawSource = nodesMap.get(edge.source);
      const rawTarget = nodesMap.get(edge.target);
      if (!rawSource || !rawTarget) {
        continue;
      }

      const sourceNode = hiddenIds.has(rawSource.id)
        ? findVisibleCollapsedAncestor(rawSource.id, nodesMap, hiddenIds)
        : rawSource;
      const targetNode = hiddenIds.has(rawTarget.id)
        ? findVisibleCollapsedAncestor(rawTarget.id, nodesMap, hiddenIds)
        : rawTarget;

      if (!sourceNode || !targetNode) {
        continue;
      }

      // Skip internal edges when both endpoints collapsed into the same group
      if (
        sourceNode.id === targetNode.id &&
        (sourceNode.id !== rawSource.id || targetNode.id !== rawTarget.id)
      ) {
        continue;
      }

      const sourceReanchored = sourceNode.id !== rawSource.id;
      const targetReanchored = targetNode.id !== rawTarget.id;

      // Viewport culling for edges when virtualization is enabled
      if (renderedIds && viewRect && !edge.selected) {
        const endpointVisible =
          renderedIds.has(sourceNode.id) || renderedIds.has(targetNode.id);
        if (!endpointVisible) {
          const sPos = absMap.get(sourceNode.id) ?? sourceNode.position;
          const tPos = absMap.get(targetNode.id) ?? targetNode.position;
          const edgeBBox: NFlowRect = {
            x: Math.min(sPos.x, tPos.x),
            y: Math.min(sPos.y, tPos.y),
            width: Math.abs(tPos.x - sPos.x) + 220,
            height: Math.abs(tPos.y - sPos.y) + 90,
          };
          if (!rectsIntersect(viewRect, edgeBBox)) {
            continue;
          }
        }
      }

      const sourceAbs = absMap.get(sourceNode.id) ?? sourceNode.position;
      const targetAbs = absMap.get(targetNode.id) ?? targetNode.position;
      const sourceDims = this.getEffectiveNodeDimensions(sourceNode, measured);
      const targetDims = this.getEffectiveNodeDimensions(targetNode, measured);

      const sourceHandle = sourceReanchored
        ? undefined
        : this.findHandleForEdge(
            handleMap,
            edge.source,
            'source',
            edge.sourceHandle,
          );
      const targetHandle = targetReanchored
        ? undefined
        : this.findHandleForEdge(
            handleMap,
            edge.target,
            'target',
            edge.targetHandle,
          );

      const sourcePosition: NFlowPosition =
        sourceHandle?.position ?? sourceNode.sourcePosition ?? 'right';
      const targetPosition: NFlowPosition =
        targetHandle?.position ?? targetNode.targetPosition ?? 'left';

      const sourcePoint = getShapeAnchor(sourceNode, sourceAbs, sourceDims, 'source', edge.sourceHandle) ?? getHandleAnchorPoint(
        sourceAbs,
        sourceDims,
        sourcePosition,
        sourceHandle,
      );
      const targetPoint = getShapeAnchor(targetNode, targetAbs, targetDims, 'target', edge.targetHandle) ?? getHandleAnchorPoint(
        targetAbs,
        targetDims,
        targetPosition,
        targetHandle,
      );

      const edgeType: NFlowEdgeType = edge.type ?? defaults.type ?? 'bezier';
      const waypoints = edge.waypoints ?? [];

      let pathResult;
      if (waypoints.length > 0) {
        pathResult = getWaypointPath(
          sourcePoint,
          targetPoint,
          waypoints,
          edge.borderRadius ?? defaults.borderRadius ?? 12,
        );
      } else if (edgeType === 'smart') {
        const obstacles: NFlowRect[] = [];
        for (const [obsId, rect] of obstacleRectsById) {
          if (obsId !== sourceNode.id && obsId !== targetNode.id) {
            obstacles.push(rect);
          }
        }
        pathResult = getSmartPath({
          sourceX: sourcePoint.x,
          sourceY: sourcePoint.y,
          sourcePosition,
          targetX: targetPoint.x,
          targetY: targetPoint.y,
          targetPosition,
          borderRadius: edge.borderRadius ?? defaults.borderRadius,
          offset: edge.pathOffset ?? defaults.pathOffset,
          obstacles,
        });
      } else {
        pathResult = getEdgePath(edgeType, {
          sourceX: sourcePoint.x,
          sourceY: sourcePoint.y,
          sourcePosition,
          targetX: targetPoint.x,
          targetY: targetPoint.y,
          targetPosition,
          curvature: edge.curvature ?? defaults.curvature,
          borderRadius: edge.borderRadius ?? defaults.borderRadius,
          offset: edge.pathOffset ?? defaults.pathOffset,
        });
      }

      const selected = Boolean(edge.selected);
      const hovered = hoveredId === edge.id;
      const exec = this.executionState().edgeTelemetry[edge.id];
      const diffStatus = this.graphDiff()?.edges[edge.id]?.status;

      const baseColor =
        edge.strokeColor ??
        defaults.strokeColor ??
        'var(--nf-edge-stroke, rgba(138, 180, 248, 0.48))';

      let semanticColor = baseColor;
      if (diffStatus === 'added') {
        semanticColor = 'var(--nf-diff-added, #34d399)';
      } else if (diffStatus === 'modified') {
        semanticColor = 'var(--nf-diff-modified, #fbbf24)';
      } else if (diffStatus === 'removed') {
        semanticColor = 'var(--nf-diff-removed, #f87171)';
      } else if (exec?.status === 'error') {
        semanticColor = 'var(--nf-status-error, #f87171)';
      } else if (exec?.active || exec?.status === 'running') {
        semanticColor = 'var(--nf-status-running, #38bdf8)';
      } else if (exec?.status === 'success') {
        semanticColor = 'var(--nf-status-success, #34d399)';
      }

      const activeColor = selected
        ? 'var(--nf-edge-stroke-selected, #669df6)'
        : hovered
          ? 'var(--nf-edge-stroke-hover, #8ab4f8)'
          : semanticColor;

      const baseAnimation: NFlowEdgeAnimation =
        edge.animation ??
        defaults.animation ??
        (edge.animated || defaults.animated ? 'dash' : 'none');
      const animation: NFlowEdgeAnimation =
        exec?.active || exec?.status === 'running' ? 'both' : baseAnimation;

      const markerStartConfig = normalizeMarker(
        edge.markerStart ?? defaults.markerStart,
        activeColor,
      );
      const markerEndConfig = normalizeMarker(
        edge.markerEnd ?? defaults.markerEnd,
        activeColor,
      );

      let markerStartId: string | null = null;
      if (markerStartConfig) {
        markerStartId = makeMarkerId(this.instanceId, markerStartConfig);
        if (!markerMap.has(markerStartId)) {
          markerMap.set(markerStartId, {
            id: markerStartId,
            type: markerStartConfig.type,
            color: markerStartConfig.color ?? activeColor,
            width: markerStartConfig.width ?? 14,
            height: markerStartConfig.height ?? 14,
            strokeWidth: markerStartConfig.strokeWidth ?? 1.75,
          });
        }
      }

      let markerEndId: string | null = null;
      if (markerEndConfig) {
        markerEndId = makeMarkerId(this.instanceId, markerEndConfig);
        if (!markerMap.has(markerEndId)) {
          markerMap.set(markerEndId, {
            id: markerEndId,
            type: markerEndConfig.type,
            color: markerEndConfig.color ?? activeColor,
            width: markerEndConfig.width ?? 14,
            height: markerEndConfig.height ?? 14,
            strokeWidth: markerEndConfig.strokeWidth ?? 1.75,
          });
        }
      }

      resolved.push({
        edge,
        path: pathResult.path,
        labelX: pathResult.labelX,
        labelY: pathResult.labelY,
        sourceX: sourcePoint.x,
        sourceY: sourcePoint.y,
        targetX: targetPoint.x,
        targetY: targetPoint.y,
        waypoints,
        animation,
        pulseColor:
          exec?.active || exec?.status === 'running'
            ? 'var(--nf-status-running, #38bdf8)'
            : edge.pulseColor ??
              defaults.pulseColor ??
              'var(--nf-edge-pulse-color, #669df6)',
        pulseDuration:
          exec?.active || exec?.status === 'running'
            ? 1.05
            : edge.pulseDuration ?? defaults.pulseDuration ?? 2.2,
        strokeColor: activeColor,
        strokeWidth:
          exec?.active || exec?.status === 'running'
            ? Math.max(2.5, edge.strokeWidth ?? defaults.strokeWidth ?? 2)
            : edge.strokeWidth ?? defaults.strokeWidth ?? 2,
        selected,
        hovered,
        markerStartId,
        markerEndId,
        execution: exec,
        diffStatus,
      });
    }

    return {
      edges: resolved,
      markers: [...markerMap.values()],
    };
  });

  readonly resolvedEdges = computed(
    () => this.resolvedEdgesAndMarkers().edges,
  );

  readonly performanceStats = computed<NFlowPerformanceStats>(() => {
    const totalNodes = this.visibleNodes().length;
    const renderedNodesCount = this.renderedNodes().length;
    return {
      totalNodes,
      renderedNodes: renderedNodesCount,
      culledNodes: Math.max(0, totalNodes - renderedNodesCount),
      totalEdges: this.edges().filter((e) => !e.hidden).length,
      renderedEdges: this.resolvedEdges().length,
      lodLevel: this.lodLevel(),
      edgeRenderer: this.canvasEdgeLayer() ? 'canvas' : 'svg',
    };
  });

  readonly resolvedMarkers = computed(
    () => this.resolvedEdgesAndMarkers().markers,
  );

  readonly resolvedConnectionLine =
    computed<NFlowResolvedConnectionLine | null>(() => {
      const state = this.connectionState();
      if (!state) {
        return null;
      }

      const endPoint = state.snapTarget ? state.snapTarget.point : state.toPoint;
      const endPosition = state.snapTarget
        ? state.snapTarget.position
        : OPPOSITE_POSITION[state.fromPosition];

      const isFromSource = state.fromHandleType === 'source';
      const sourceX = isFromSource ? state.fromPoint.x : endPoint.x;
      const sourceY = isFromSource ? state.fromPoint.y : endPoint.y;
      const sourcePosition = isFromSource ? state.fromPosition : endPosition;
      const targetX = isFromSource ? endPoint.x : state.fromPoint.x;
      const targetY = isFromSource ? endPoint.y : state.fromPoint.y;
      const targetPosition = isFromSource ? endPosition : state.fromPosition;

      const { path } = getEdgePath(this.connectionLineType(), {
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
      });

      return {
        path,
        fromPoint: state.fromPoint,
        toPoint: endPoint,
        snapTarget: state.snapTarget,
      };
    });

  readonly resolvedProximityLine =
    computed<NFlowResolvedProximityLine | null>(() => {
      const candidate = this.proximityCandidate();
      if (!candidate) {
        return null;
      }
      const { path } = getEdgePath(this.connectionLineType(), {
        sourceX: candidate.sourcePoint.x,
        sourceY: candidate.sourcePoint.y,
        sourcePosition: candidate.sourcePosition,
        targetX: candidate.targetPoint.x,
        targetY: candidate.targetPoint.y,
        targetPosition: candidate.targetPosition,
      });
      return { path, candidate };
    });

  /** Id of the element of a node on the page. */
  nodeDomId(nodeId: string): string {
    return `${this.instanceId}-node-${encodeURIComponent(nodeId)}`;
  }

  /** @internal */
  bindHostCallbacks(callbacks: {
    onNodesCommit?: (nodes: NFlowNode[]) => void;
    onEdgesCommit?: (edges: NFlowEdge[]) => void;
    onViewportCommit?: (viewport: NFlowViewport) => void;
    onSelectionCommit?: (selection: {
      nodes: NFlowNode[];
      edges: NFlowEdge[];
    }) => void;
    onConnectCommit?: (connection: NFlowConnection) => void;
    onEdgeReconnectCommit?: (event: {
      oldEdge: NFlowEdge;
      newConnection: NFlowConnection;
    }) => void;
    onConnectStartCommit?: (origin: {
      nodeId: string;
      handleId: string | null;
      handleType: NFlowHandleType;
    }) => void;
    onConnectEndCommit?: (connection: NFlowConnection | null) => void;
    onConnectDropOnPaneCommit?: (event: NFlowConnectionDropEvent) => void;
  }): void {
    this.onNodesCommit = callbacks.onNodesCommit;
    this.onEdgesCommit = callbacks.onEdgesCommit;
    this.onViewportCommit = callbacks.onViewportCommit;
    this.onSelectionCommit = callbacks.onSelectionCommit;
    this.onConnectCommit = callbacks.onConnectCommit;
    this.onEdgeReconnectCommit = callbacks.onEdgeReconnectCommit;
    this.onConnectStartCommit = callbacks.onConnectStartCommit;
    this.onConnectEndCommit = callbacks.onConnectEndCommit;
    this.onConnectDropOnPaneCommit = callbacks.onConnectDropOnPaneCommit;
  }

  /**
   * Changes the options of the flow. Only the options given change. `<n-flow>`
   * calls it with its inputs; call it yourself only for a store without a
   * component, such as in a test.
   */
  configure(config: Partial<NFlowStoreConfig>): void {
    const states: {
      [K in keyof NFlowStoreConfig]: WritableSignal<NFlowStoreConfig[K]>;
    } = {
      minZoom: this.minZoomState,
      maxZoom: this.maxZoomState,
      snapToGrid: this.snapToGridState,
      snapGrid: this.snapGridState,
      enableHelperLines: this.enableHelperLinesState,
      helperLineThreshold: this.helperLineThresholdState,
      connectionRadius: this.connectionRadiusState,
      connectionLineType: this.connectionLineTypeState,
      connectionMode: this.connectionModeState,
      allowSelfConnections: this.allowSelfConnectionsState,
      reconnectableEdges: this.reconnectableEdgesState,
      deleteEdgeOnReconnectDrop: this.deleteEdgeOnReconnectDropState,
      editableWaypoints: this.editableWaypointsState,
      proximityConnect: this.proximityConnectState,
      proximityRadius: this.proximityRadiusState,
      onlyRenderVisibleElements: this.onlyRenderVisibleElementsState,
      viewportOverscan: this.viewportOverscanState,
      lodEnabled: this.lodEnabledState,
      lodThresholds: this.lodThresholdsState,
      canvasEdgeLayer: this.canvasEdgeLayerState,
      showExecutionTelemetry: this.showExecutionTelemetryState,
      defaultEdgeOptions: this.defaultEdgeOptionsState,
      isValidConnection: this.isValidConnectionState,
      interactive: this.interactiveState,
      autoConnect: this.autoConnectState,
      autoPan: this.autoPanState,
    };
    for (const key of Object.keys(config) as (keyof NFlowStoreConfig)[]) {
      if (!(key in states)) continue;
      const value = config[key];
      // `isValidConnection: undefined` clears the validator; for every other
      // option `undefined` means "leave it as it is".
      if (value === undefined && key !== 'isValidConnection') continue;
      (states[key] as WritableSignal<NFlowStoreConfig[typeof key]>).set(value);
    }
  }

  /**
   * Stores where the flow's container is on screen and how big it is. The
   * viewport math and the culling of off-screen elements use it.
   */
  setContainerBounds(origin: NFlowPoint, size: NFlowDimensions): void {
    this.containerOriginState.set(origin);
    this.containerSizeState.set(size);
  }

  /** @internal Marks whether the user is panning the pane. */
  setPanning(panning: boolean): void {
    this.isPanningState.set(panning);
  }

  /** @internal The marquee rectangle in container coordinates, or `null` when there is none. */
  setSelectionBox(rect: NFlowRect | null): void {
    this.selectionBoxState.set(rect);
  }

  /** @internal The edge under the pointer, or `null`. */
  hoverEdge(edgeId: string | null): void {
    this.hoveredEdgeIdState.set(edgeId);
  }

  /** @internal */
  syncExternalNodes(nodes: NFlowNode[]): void {
    if (this.nodes() !== nodes) {
      this.nodesState.set(nodes);
    }
  }

  /** @internal */
  syncExternalEdges(edges: NFlowEdge[]): void {
    if (this.edges() !== edges) {
      this.edgesState.set(edges);
    }
  }

  // Transactional Undo / Redo
  recordHistorySnapshot(): void {
    const snapshot = cloneGraphState(this.nodes(), this.edges());
    this.past.update((stack) => {
      const next = [...stack, snapshot];
      return next.length > MAX_HISTORY_ENTRIES
        ? next.slice(next.length - MAX_HISTORY_ENTRIES)
        : next;
    });
    this.future.set([]);
  }

  undo(): boolean {
    const stack = this.past();
    if (stack.length === 0) {
      return false;
    }
    const previous = stack[stack.length - 1];
    const current = cloneGraphState(this.nodes(), this.edges());
    this.past.set(stack.slice(0, -1));
    this.future.update((f) => [...f, current]);
    this.helperLinesState.set([]);
    this.proximityCandidateState.set(null);
    this.setNodes(previous.nodes);
    this.setEdges(previous.edges);
    this.emitSelection();
    this.lastNudge = null;
    this.announce(this.t.undone);
    return true;
  }

  redo(): boolean {
    const stack = this.future();
    if (stack.length === 0) {
      return false;
    }
    const nextEntry = stack[stack.length - 1];
    const current = cloneGraphState(this.nodes(), this.edges());
    this.future.set(stack.slice(0, -1));
    this.past.update((p) => [...p, current]);
    this.helperLinesState.set([]);
    this.proximityCandidateState.set(null);
    this.setNodes(nextEntry.nodes);
    this.setEdges(nextEntry.edges);
    this.emitSelection();
    this.lastNudge = null;
    this.announce(this.t.redone);
    return true;
  }

  clearHistory(): void {
    this.past.set([]);
    this.future.set([]);
  }

  // Subflows & Collapsible Groups
  toggleGroupCollapse(groupId: string): void {
    const group = this.nodesById().get(groupId);
    if (!group) {
      return;
    }
    this.recordHistorySnapshot();
    const collapsing = !group.collapsed;

    if (collapsing) {
      const dims = getNodeDimensions(group, this.nodeMeasurements());
      this.expandedGroupSizes.set(groupId, dims);
      this.setNodes(
        this.nodes().map((n) =>
          n.id === groupId
            ? {
                ...n,
                collapsed: true,
                width: COLLAPSED_GROUP_SIZE.width,
                height: COLLAPSED_GROUP_SIZE.height,
              }
            : n,
        ),
      );
      this.updateNodeDimensions(groupId, COLLAPSED_GROUP_SIZE);
    } else {
      const restored = this.expandedGroupSizes.get(groupId) ?? {
        width: 380,
        height: 260,
      };
      this.setNodes(
        this.nodes().map((n) =>
          n.id === groupId
            ? {
                ...n,
                collapsed: false,
                width: restored.width,
                height: restored.height,
              }
            : n,
        ),
      );
      this.updateNodeDimensions(groupId, restored);
    }
  }

  groupSelectedNodes(options: { label?: string; id?: string } = {}): NFlowNode | null {
    if (!this.interactive()) {
      return null;
    }
    const candidates = this.selectedNodes().filter(
      (n) => !n.parentId && n.type !== 'group',
    );
    if (candidates.length === 0) {
      return null;
    }

    this.recordHistorySnapshot();
    const absMap = this.absolutePositions();
    const bounds = computeGroupBoundsForNodes(
      candidates,
      absMap,
      this.nodeMeasurements(),
    );

    const existingIds = new Set(this.nodes().map((n) => n.id));
    let groupId = options.id ?? `group-${existingIds.size + 1}`;
    let counter = 1;
    while (existingIds.has(groupId)) {
      groupId = `group-${existingIds.size + ++counter}`;
    }

    const groupNode: NFlowNode = {
      id: groupId,
      type: 'group',
      position: { x: bounds.x, y: bounds.y },
      width: bounds.width,
      height: bounds.height,
      selected: true,
      data: {
        label: options.label ?? 'Subflow Group',
        subtitle: `${candidates.length} grouped steps`,
      },
    };

    const candidateIds = new Set(candidates.map((n) => n.id));
    const updatedNodes = this.nodes().map((node) => {
      if (!candidateIds.has(node.id)) {
        return node.selected ? { ...node, selected: false } : node;
      }
      const abs = absMap.get(node.id) ?? node.position;
      return {
        ...node,
        parentId: groupId,
        extent: 'parent' as const,
        expandParent: true,
        selected: false,
        position: {
          x: Math.round(abs.x - bounds.x),
          y: Math.round(abs.y - bounds.y),
        },
      };
    });

    this.setNodes([groupNode, ...updatedNodes]);
    this.emitSelection();
    return groupNode;
  }

  ungroupNode(groupId: string): void {
    if (!this.interactive()) {
      return;
    }
    const group = this.nodesById().get(groupId);
    if (!group) {
      return;
    }
    this.recordHistorySnapshot();
    const absMap = this.absolutePositions();

    const nextNodes = this.nodes()
      .filter((n) => n.id !== groupId)
      .map((node) => {
        if (node.parentId !== groupId) {
          return node;
        }
        const abs = absMap.get(node.id) ?? node.position;
        return {
          ...node,
          parentId: group.parentId,
          extent: null,
          position: { x: Math.round(abs.x), y: Math.round(abs.y) },
        };
      });

    this.setNodes(nextNodes);
    this.emitSelection();
  }

  // Editable Edge Waypoints
  addEdgeWaypoint(
    edgeId: string,
    point: NFlowPoint,
    insertIndex?: number,
  ): void {
    if (!this.interactive() || !this.editableWaypoints()) {
      return;
    }
    const edge = this.edges().find((e) => e.id === edgeId);
    if (!edge) {
      return;
    }
    this.recordHistorySnapshot();
    const current = [...(edge.waypoints ?? [])];
    const cleanPt = { x: Math.round(point.x), y: Math.round(point.y) };
    if (
      typeof insertIndex === 'number' &&
      insertIndex >= 0 &&
      insertIndex <= current.length
    ) {
      current.splice(insertIndex, 0, cleanPt);
    } else {
      current.push(cleanPt);
    }
    this.setEdges(
      this.edges().map((e) =>
        e.id === edgeId ? { ...e, waypoints: current, selected: true } : e,
      ),
    );
  }

  moveEdgeWaypoint(edgeId: string, index: number, point: NFlowPoint): void {
    const snap = this.snapToGrid();
    const nextPt = snap
      ? snapPositionToGrid(point, this.snapGrid())
      : { x: Math.round(point.x), y: Math.round(point.y) };

    this.setEdges(
      this.edges().map((edge) => {
        if (edge.id !== edgeId || !edge.waypoints || !edge.waypoints[index]) {
          return edge;
        }
        const nextWaypoints = edge.waypoints.map((pt, i) =>
          i === index ? nextPt : pt,
        );
        return { ...edge, waypoints: nextWaypoints };
      }),
    );
  }

  removeEdgeWaypoint(edgeId: string, index: number): void {
    if (!this.interactive()) {
      return;
    }
    const edge = this.edges().find((e) => e.id === edgeId);
    if (!edge?.waypoints || !edge.waypoints[index]) {
      return;
    }
    this.recordHistorySnapshot();
    const remaining = edge.waypoints.filter((_, i) => i !== index);
    this.setEdges(
      this.edges().map((e) =>
        e.id === edgeId
          ? { ...e, waypoints: remaining.length > 0 ? remaining : undefined }
          : e,
      ),
    );
  }

  clearEdgeWaypoints(edgeId: string): void {
    const edge = this.edges().find((e) => e.id === edgeId);
    if (!edge?.waypoints?.length) {
      return;
    }
    this.recordHistorySnapshot();
    this.setEdges(
      this.edges().map((e) =>
        e.id === edgeId ? { ...e, waypoints: undefined } : e,
      ),
    );
  }

  // Clipboard: Copy / Paste / Duplicate
  copySelected(): number {
    const selected = this.selectedNodes();
    if (selected.length === 0) {
      return 0;
    }
    const selectedIds = new Set(selected.map((n) => n.id));
    const internalEdges = this.edges().filter(
      (e) => selectedIds.has(e.source) && selectedIds.has(e.target),
    );
    this.clipboard.set(cloneGraphState(selected, internalEdges));
    this.pasteCounter = 0;
    this.announce(this.t.copiedNodes(selected.length));
    return selected.length;
  }

  /** Copies the selected nodes and removes them. Returns how many. */
  cutSelected(): number {
    if (!this.interactive()) {
      return 0;
    }
    const count = this.copySelected();
    if (count > 0) {
      this.deleteSelected();
    }
    return count;
  }

  paste(offsetStep = 40): NFlowNode[] {
    if (!this.interactive()) {
      return [];
    }
    const clip = this.clipboard();
    if (!clip || clip.nodes.length === 0) {
      return [];
    }

    this.recordHistorySnapshot();
    this.pasteCounter += 1;
    const shift = offsetStep * this.pasteCounter;

    const cloned = cloneSubgraph(clip.nodes, clip.edges, {
      offset: { x: shift, y: shift },
      existingNodeIds: new Set(this.nodes().map((n) => n.id)),
      existingEdgeIds: new Set(this.edges().map((e) => e.id)),
      selectCloned: true,
    });

    const clearedNodes = this.nodes().map((n) =>
      n.selected ? { ...n, selected: false } : n,
    );
    const clearedEdges = this.edges().map((e) =>
      e.selected ? { ...e, selected: false } : e,
    );

    this.setNodes([...clearedNodes, ...cloned.nodes]);
    this.setEdges([...clearedEdges, ...cloned.edges]);
    this.emitSelection();
    this.announce(this.t.pastedNodes(cloned.nodes.length));
    return cloned.nodes;
  }

  duplicateSelected(offset: NFlowPoint = { x: 40, y: 40 }): NFlowNode[] {
    if (!this.interactive()) {
      return [];
    }
    const selected = this.selectedNodes();
    if (selected.length === 0) {
      return [];
    }

    this.recordHistorySnapshot();
    const cloned = cloneSubgraph(selected, this.edges(), {
      offset,
      existingNodeIds: new Set(this.nodes().map((n) => n.id)),
      existingEdgeIds: new Set(this.edges().map((e) => e.id)),
      selectCloned: true,
    });

    const clearedNodes = this.nodes().map((n) =>
      n.selected ? { ...n, selected: false } : n,
    );
    const clearedEdges = this.edges().map((e) =>
      e.selected ? { ...e, selected: false } : e,
    );

    this.setNodes([...clearedNodes, ...cloned.nodes]);
    this.setEdges([...clearedEdges, ...cloned.edges]);
    this.emitSelection();
    return cloned.nodes;
  }

  duplicateNode(
    nodeId: string,
    offset: NFlowPoint = { x: 40, y: 40 },
  ): NFlowNode | null {
    const node = this.nodesById().get(nodeId);
    if (!node || !this.interactive()) {
      return null;
    }
    this.recordHistorySnapshot();
    const cloned = cloneSubgraph([node], [], {
      offset,
      existingNodeIds: new Set(this.nodes().map((n) => n.id)),
      existingEdgeIds: new Set(this.edges().map((e) => e.id)),
      selectCloned: true,
    });
    const cleared = this.nodes().map((n) =>
      n.selected ? { ...n, selected: false } : n,
    );
    this.setNodes([...cleared, ...cloned.nodes]);
    this.emitSelection();
    return cloned.nodes[0] ?? null;
  }

  deleteNode(nodeId: string): void {
    if (!this.interactive() || !this.nodesById().has(nodeId)) {
      return;
    }
    this.recordHistorySnapshot();
    this.setNodes(
      this.nodes().filter((n) => n.id !== nodeId && n.parentId !== nodeId),
    );
    const remainingIds = new Set(this.nodes().map((n) => n.id));
    this.setEdges(
      this.edges().filter(
        (e) => remainingIds.has(e.source) && remainingIds.has(e.target),
      ),
    );
    this.emitSelection();
  }

  // Zero-dependency DAG Auto-Layout (root-level preserving subflow children cleanly)
  autoLayout(options: NFlowLayoutOptions = {}, fitAfter = true): void {
    if (this.nodes().length === 0) {
      return;
    }
    this.recordHistorySnapshot();
    const rootNodes = this.nodes().filter((n) => !n.parentId);
    const childNodes = this.nodes().filter((n) => Boolean(n.parentId));
    const rootIds = new Set(rootNodes.map((n) => n.id));

    // Project edges up to root ancestors so grouped subflows participate accurately in ranking
    const nodesMap = this.nodesById();
    const rootOf = (id: string): string => {
      let cur = nodesMap.get(id);
      const seen = new Set<string>([id]);
      while (cur?.parentId && !seen.has(cur.parentId)) {
        seen.add(cur.parentId);
        const parent = nodesMap.get(cur.parentId);
        if (!parent) break;
        cur = parent;
      }
      return cur?.id ?? id;
    };

    const projectedEdges: NFlowEdge[] = [];
    for (const edge of this.edges()) {
      const s = rootOf(edge.source);
      const t = rootOf(edge.target);
      if (s !== t && rootIds.has(s) && rootIds.has(t)) {
        projectedEdges.push({ ...edge, source: s, target: t });
      }
    }

    const laidOutRoots = layoutWorkflowGraph(
      rootNodes,
      projectedEdges,
      this.nodeMeasurements(),
      options,
    ).map((laidOut) => {
      const orig = nodesMap.get(laidOut.id);
      return orig?.pinned ? orig : laidOut;
    });
    this.setNodes([...laidOutRoots, ...childNodes]);
    if (fitAfter) {
      this.fitView();
    }
  }

  setNodes(nodes: NFlowNode[]): void {
    this.nodesState.set(nodes);
    this.onNodesCommit?.(nodes);
  }

  setEdges(edges: NFlowEdge[]): void {
    this.edgesState.set(edges);
    this.onEdgesCommit?.(edges);
  }

  addNodes(newNodes: readonly NFlowNode[]): void {
    if (newNodes.length === 0) {
      return;
    }
    const existingIds = new Set(this.nodes().map((n) => n.id));
    const filtered = newNodes.filter((n) => !existingIds.has(n.id));
    if (filtered.length > 0) {
      this.recordHistorySnapshot();
      this.setNodes([...this.nodes(), ...filtered]);
    }
  }

  addEdges(
    newEdges: readonly (NFlowConnection | NFlowEdge)[],
    recordHistory = true,
  ): void {
    let next = this.edges();
    const defaults = this.defaultEdgeOptions();
    for (const edge of newEdges) {
      next = addEdge(edge, next, defaults);
    }
    if (next !== this.edges()) {
      if (recordHistory) {
        this.recordHistorySnapshot();
      }
      this.setEdges(next);
    }
  }

  updateNodeData<TData = Record<string, unknown>>(
    nodeId: string,
    patch: Partial<TData> | ((prev: TData) => TData),
  ): void {
    const next = this.nodes().map((node) => {
      if (node.id !== nodeId) {
        return node;
      }
      const prevData = node.data as TData;
      const nextData =
        typeof patch === 'function'
          ? (patch as (prev: TData) => TData)(prevData)
          : ({ ...prevData, ...patch } as TData);
      return { ...node, data: nextData as Record<string, unknown> };
    });
    this.setNodes(next);
  }

  setNodeStatus(nodeId: string, status: NFlowExecutionStatus): void {
    const next = this.nodes().map((node) =>
      node.id === nodeId ? { ...node, status } : node,
    );
    this.setNodes(next);
  }

  resetNodeStatuses(): void {
    const next = this.nodes().map((node) =>
      node.status && node.status !== 'idle'
        ? { ...node, status: 'idle' as NFlowExecutionStatus }
        : node,
    );
    this.setNodes(next);
  }

  resizeNode(nodeId: string, rect: NFlowRect): void {
    const width = Math.max(40, Math.round(rect.width));
    const height = Math.max(32, Math.round(rect.height));
    const next = this.nodes().map((node) =>
      node.id === nodeId
        ? {
            ...node,
            position: { x: Math.round(rect.x), y: Math.round(rect.y) },
            width,
            height,
          }
        : node,
    );
    this.updateNodeDimensions(nodeId, { width, height });
    this.setNodes(next);
  }

  updateNodeDimensions(nodeId: string, dims: NFlowDimensions): void {
    if (dims.width <= 0 || dims.height <= 0) {
      return;
    }
    const prev = this.nodeMeasurements().get(nodeId);
    if (
      prev &&
      Math.abs(prev.width - dims.width) < 0.5 &&
      Math.abs(prev.height - dims.height) < 0.5
    ) {
      return;
    }
    const next = new Map(this.nodeMeasurements());
    next.set(nodeId, dims);
    this.nodeMeasurementsState.set(next);
  }

  removeNodeMeasurement(nodeId: string): void {
    if (!this.nodeMeasurements().has(nodeId)) {
      return;
    }
    const next = new Map(this.nodeMeasurements());
    next.delete(nodeId);
    this.nodeMeasurementsState.set(next);
  }

  registerHandle(bounds: NFlowHandleBounds): void {
    const key = makeHandleKey(bounds.nodeId, bounds.type, bounds.id);
    const prev = this.handles().get(key);
    if (
      prev &&
      prev.position === bounds.position &&
      prev.portType === bounds.portType &&
      prev.isConnectable === bounds.isConnectable &&
      Math.abs(prev.x - bounds.x) < 0.5 &&
      Math.abs(prev.y - bounds.y) < 0.5 &&
      Math.abs(prev.width - bounds.width) < 0.5 &&
      Math.abs(prev.height - bounds.height) < 0.5
    ) {
      return;
    }
    const next = new Map(this.handles());
    next.set(key, bounds);
    this.handlesState.set(next);
  }

  unregisterHandle(
    nodeId: string,
    type: NFlowHandleType,
    id: string | null,
  ): void {
    const key = makeHandleKey(nodeId, type, id);
    if (!this.handles().has(key)) {
      return;
    }
    const next = new Map(this.handles());
    next.delete(key);
    this.handlesState.set(next);
  }

  setViewport(next: NFlowViewport): void {
    const clamped: NFlowViewport = {
      x: next.x,
      y: next.y,
      zoom: clamp(next.zoom, this.minZoom(), this.maxZoom()),
    };
    this.viewportState.set(clamped);
    this.onViewportCommit?.(clamped);
  }

  panBy(deltaX: number, deltaY: number): void {
    const current = this.viewport();
    this.setViewport({
      x: current.x + deltaX,
      y: current.y + deltaY,
      zoom: current.zoom,
    });
  }

  zoomTo(targetZoom: number, anchorLocalPoint?: NFlowPoint): void {
    const size = this.containerSize();
    const anchor = anchorLocalPoint ?? {
      x: size.width / 2,
      y: size.height / 2,
    };
    const next = zoomAtPoint(
      this.viewport(),
      targetZoom,
      anchor,
      this.minZoom(),
      this.maxZoom(),
    );
    if (next !== this.viewport()) {
      this.setViewport(next);
    }
  }

  zoomIn(step = 1.2): void {
    this.zoomTo(this.viewport().zoom * step);
  }

  zoomOut(step = 1.2): void {
    this.zoomTo(this.viewport().zoom / step);
  }

  fitView(options: NFlowFitViewOptions = {}): void {
    const size = this.containerSize();
    if (size.width <= 0 || size.height <= 0) {
      return;
    }
    const bounds = getNodesBounds(this.nodes(), this.nodeMeasurements(), {
      includeHiddenNodes: options.includeHiddenNodes,
      absolutePositions: this.absolutePositions(),
      hiddenNodeIds: this.effectiveHiddenNodeIds(),
    });
    if (bounds.width <= 0 && bounds.height <= 0) {
      this.setViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }
    const next = calculateFitViewViewport(bounds, size, {
      padding: options.padding ?? 0.14,
      minZoom: options.minZoom ?? this.minZoom(),
      maxZoom: options.maxZoom ?? Math.min(1.35, this.maxZoom()),
    });
    this.setViewport(next);
  }

  screenToFlowPosition(screenPoint: NFlowPoint): NFlowPoint {
    return screenToFlowPosition(
      screenPoint,
      this.viewport(),
      this.containerOrigin(),
    );
  }

  flowToScreenPosition(flowPoint: NFlowPoint): NFlowPoint {
    return flowToScreenPosition(
      flowPoint,
      this.viewport(),
      this.containerOrigin(),
    );
  }

  toggleInteractive(): void {
    this.interactiveState.update((value) => !value);
    this.announce(
      this.interactive() ? this.t.canvasUnlocked : this.t.canvasLocked,
    );
  }

  /** Moves the viewport the least needed to show a node. */
  revealNode(nodeId: string, margin = 32): void {
    const node = this.nodesById().get(nodeId);
    const size = this.containerSize();
    if (!node || size.width <= 0 || size.height <= 0) {
      return;
    }
    const { x, y, zoom } = this.viewport();
    const position = this.absolutePositions().get(nodeId) ?? node.position;
    const dims = this.getEffectiveNodeDimensions(node, this.nodeMeasurements());
    const shift = (start: number, length: number, room: number): number => {
      if (start >= margin && start + length <= room - margin) {
        return 0;
      }
      // A node bigger than the canvas shows its start.
      return start < margin || length > room - margin * 2
        ? margin - start
        : room - margin - start - length;
    };
    const dx = shift(position.x * zoom + x, dims.width * zoom, size.width);
    const dy = shift(position.y * zoom + y, dims.height * zoom, size.height);
    if (dx !== 0 || dy !== 0) {
      this.setViewport({ x: x + dx, y: y + dy, zoom });
    }
  }

  // Selection operations
  selectNode(nodeId: string, additive = false): void {
    const nextNodes = this.nodes().map((node) => {
      if (node.selectable === false) {
        return node;
      }
      if (node.id === nodeId) {
        return { ...node, selected: additive ? !node.selected : true };
      }
      return additive ? node : node.selected ? { ...node, selected: false } : node;
    });

    const nextEdges = additive
      ? this.edges()
      : this.edges().map((edge) =>
          edge.selected ? { ...edge, selected: false } : edge,
        );

    this.setNodes(nextNodes);
    if (!additive) {
      this.setEdges(nextEdges);
    }
    this.emitSelection();
  }

  selectEdge(edgeId: string, additive = false): void {
    const nextEdges = this.edges().map((edge) => {
      if (edge.selectable === false) {
        return edge;
      }
      if (edge.id === edgeId) {
        return { ...edge, selected: additive ? !edge.selected : true };
      }
      return additive ? edge : edge.selected ? { ...edge, selected: false } : edge;
    });

    const nextNodes = additive
      ? this.nodes()
      : this.nodes().map((node) =>
          node.selected ? { ...node, selected: false } : node,
        );

    this.setEdges(nextEdges);
    if (!additive) {
      this.setNodes(nextNodes);
    }
    this.emitSelection();
  }

  selectNodesInFlowRect(flowRect: NFlowRect): void {
    const hitIds = new Set(
      this.nodeSpatialIndex()
        .queryRect(flowRect)
        .map((entry) => entry.id),
    );
    const nextNodes = this.nodes().map((node) => {
      if (node.selectable === false) {
        return node;
      }
      const intersects = hitIds.has(node.id);
      return node.selected === intersects
        ? node
        : { ...node, selected: intersects };
    });

    const nextEdges = this.edges().map((edge) =>
      edge.selected ? { ...edge, selected: false } : edge,
    );

    this.setNodes(nextNodes);
    this.setEdges(nextEdges);
    this.emitSelection();
  }

  selectAll(): void {
    const hiddenIds = this.effectiveHiddenNodeIds();
    this.setNodes(
      this.nodes().map((node) =>
        node.selectable === false || hiddenIds.has(node.id)
          ? node
          : { ...node, selected: true },
      ),
    );
    this.setEdges(
      this.edges().map((edge) =>
        edge.selectable === false || edge.hidden
          ? edge
          : { ...edge, selected: true },
      ),
    );
    this.emitSelection();
  }

  clearSelection(): void {
    const hadNodeSelection = this.nodes().some((n) => n.selected);
    const hadEdgeSelection = this.edges().some((e) => e.selected);
    if (!hadNodeSelection && !hadEdgeSelection) {
      return;
    }
    if (hadNodeSelection) {
      this.setNodes(
        this.nodes().map((node) =>
          node.selected ? { ...node, selected: false } : node,
        ),
      );
    }
    if (hadEdgeSelection) {
      this.setEdges(
        this.edges().map((edge) =>
          edge.selected ? { ...edge, selected: false } : edge,
        ),
      );
    }
    this.emitSelection();
  }

  deleteSelected(): void {
    if (!this.interactive()) {
      return;
    }
    const removedNodeIds = new Set(
      this.nodes()
        .filter((n) => n.selected)
        .map((n) => n.id),
    );
    // Cascade delete the content of removed groups, at any depth and order
    let found = removedNodeIds.size > 0;
    while (found) {
      found = false;
      for (const node of this.nodes()) {
        if (
          node.parentId &&
          removedNodeIds.has(node.parentId) &&
          !removedNodeIds.has(node.id)
        ) {
          removedNodeIds.add(node.id);
          found = true;
        }
      }
    }

    const removedEdgeIds = new Set(
      this.edges()
        .filter((e) => e.selected)
        .map((e) => e.id),
    );

    if (removedNodeIds.size === 0 && removedEdgeIds.size === 0) {
      return;
    }

    this.recordHistorySnapshot();

    if (removedNodeIds.size > 0) {
      this.setNodes(this.nodes().filter((n) => !removedNodeIds.has(n.id)));
    }
    const edgesBefore = this.edges().length;
    this.setEdges(
      this.edges().filter(
        (e) =>
          !removedEdgeIds.has(e.id) &&
          !removedNodeIds.has(e.source) &&
          !removedNodeIds.has(e.target),
      ),
    );
    this.emitSelection();
    this.announce(
      this.t.deleted(removedNodeIds.size, edgesBefore - this.edges().length),
    );
  }

  // Node dragging with Hierarchy Extent/ExpandParent, Helper Lines & Proximity Auto-Connect
  moveNodesByStartPositions(
    startPositions: ReadonlyMap<string, NFlowPoint>,
    deltaFlowX: number,
    deltaFlowY: number,
    primaryNodeId?: string,
  ): void {
    const snap = this.snapToGrid();
    const grid = this.snapGrid();
    const measured = this.nodeMeasurements();
    const nodesMap = this.nodesById();
    const absMap = this.absolutePositions();

    let adjustedDeltaX = deltaFlowX;
    let adjustedDeltaY = deltaFlowY;

    const anchorId = primaryNodeId ?? startPositions.keys().next().value;
    if (
      !snap &&
      this.enableHelperLines() &&
      anchorId &&
      startPositions.has(anchorId)
    ) {
      const anchorOrigin = startPositions.get(anchorId)!;
      const anchorNode = nodesMap.get(anchorId);
      if (anchorNode) {
        const parentAbs = anchorNode.parentId
          ? (absMap.get(anchorNode.parentId) ?? { x: 0, y: 0 })
          : { x: 0, y: 0 };
        const dims = this.getEffectiveNodeDimensions(anchorNode, measured);
        const movingSet = new Set(startPositions.keys());
        const candidateAbs: NFlowPoint = {
          x: parentAbs.x + anchorOrigin.x + deltaFlowX,
          y: parentAbs.y + anchorOrigin.y + deltaFlowY,
        };
        const helper = resolveHelperLines(
          anchorId,
          candidateAbs,
          dims,
          this.visibleNodes(),
          measured,
          movingSet,
          this.helperLineThreshold(),
          absMap,
        );
        adjustedDeltaX = helper.snappedPosition.x - parentAbs.x - anchorOrigin.x;
        adjustedDeltaY = helper.snappedPosition.y - parentAbs.y - anchorOrigin.y;
        this.helperLinesState.set(helper.lines);
      }
    } else if (this.helperLines().length > 0) {
      this.helperLinesState.set([]);
    }

    // Track optional parent auto-expansion when dragging child nodes
    const parentExpansions = new Map<
      string,
      { rect: NFlowRect; childShift: NFlowPoint }
    >();

    let nextNodes = this.nodes().map((node) => {
      const origin = startPositions.get(node.id);
      if (!origin) {
        return node;
      }
      // If this node's parent is also moving, relative position stays constant
      if (node.parentId && startPositions.has(node.parentId)) {
        return node;
      }

      const rawPoint: NFlowPoint = {
        x: origin.x + adjustedDeltaX,
        y: origin.y + adjustedDeltaY,
      };
      let position = snap ? snapPositionToGrid(rawPoint, grid) : rawPoint;

      if (node.parentId) {
        const parent = nodesMap.get(node.parentId);
        if (parent) {
          const parentDims = this.getEffectiveNodeDimensions(parent, measured);
          const childDims = this.getEffectiveNodeDimensions(node, measured);

          if (node.expandParent) {
            const expanded = computeExpandedParentBounds(
              parent,
              parentDims,
              position,
              childDims,
            );
            if (expanded) {
              parentExpansions.set(parent.id, {
                rect: expanded.parentRect,
                childShift: expanded.childShift,
              });
            }
          } else if (node.extent === 'parent') {
            position = clampChildPositionToParent(
              position,
              childDims,
              parentDims,
            );
          }
        }
      }

      return { ...node, position };
    });

    if (parentExpansions.size > 0) {
      nextNodes = nextNodes.map((node) => {
        const exp = parentExpansions.get(node.id);
        if (exp) {
          this.updateNodeDimensions(node.id, {
            width: exp.rect.width,
            height: exp.rect.height,
          });
          return {
            ...node,
            position: { x: exp.rect.x, y: exp.rect.y },
            width: exp.rect.width,
            height: exp.rect.height,
          };
        }
        if (node.parentId && parentExpansions.has(node.parentId)) {
          const shift = parentExpansions.get(node.parentId)!.childShift;
          if (shift.x !== 0 || shift.y !== 0) {
            return {
              ...node,
              position: {
                x: node.position.x + shift.x,
                y: node.position.y + shift.y,
              },
            };
          }
        }
        return node;
      });
    }

    this.setNodes(nextNodes);

    // Update proximity auto-connect preview when dragging a single node
    if (this.proximityConnect() && anchorId && startPositions.size === 1) {
      const candidate = findProximityConnection(
        anchorId,
        this.nodesById(),
        this.handles().values(),
        {
          proximityRadius: this.proximityRadius(),
          existingEdges: this.edges(),
          isValidConnection: this.isValidConnection(),
          absolutePositions: this.absolutePositions(),
          hiddenNodeIds: this.effectiveHiddenNodeIds(),
        },
      );
      this.proximityCandidateState.set(candidate);
    } else if (this.proximityCandidate()) {
      this.proximityCandidateState.set(null);
    }
  }

  commitProximityConnection(): NFlowConnection | null {
    const candidate = this.proximityCandidate();
    this.proximityCandidateState.set(null);
    if (!candidate) {
      return null;
    }
    this.addEdges([candidate.connection], true);
    this.onConnectCommit?.(candidate.connection);
    return candidate.connection;
  }

  clearHelperLines(): void {
    if (this.helperLines().length > 0) {
      this.helperLinesState.set([]);
    }
  }

  setDraggingNodeIds(ids: Iterable<string>): void {
    this.draggingNodeIdsState.set(new Set(ids));
  }

  // Magnetic connection, Edge Reconnection & Drop-to-Add lifecycle
  startConnection(
    nodeId: string,
    handleId: string | null,
    handleType: NFlowHandleType,
    position: NFlowPosition,
    portType?: string,
  ): void {
    if (!this.interactive()) {
      return;
    }
    const node = this.nodesById().get(nodeId);
    if (!node || node.connectable === false) {
      return;
    }

    const abs = this.absolutePositions().get(nodeId) ?? node.position;
    const dims = this.getEffectiveNodeDimensions(node, this.nodeMeasurements());
    const handle = this.handles().get(makeHandleKey(nodeId, handleType, handleId));
    const fromPoint = getHandleAnchorPoint(
      abs,
      dims,
      handle?.position ?? position,
      handle,
    );

    this.connectionStateState.set({
      fromNodeId: nodeId,
      fromHandleId: handleId,
      fromHandleType: handleType,
      fromPortType: handle?.portType ?? portType,
      fromPosition: handle?.position ?? position,
      fromPoint,
      toPoint: fromPoint,
      snapTarget: null,
    });

    this.onConnectStartCommit?.({
      nodeId,
      handleId,
      handleType,
    });
  }

  startEdgeReconnect(edgeId: string, draggingEnd: 'source' | 'target'): void {
    if (!this.interactive() || !this.reconnectableEdges()) {
      return;
    }
    const edge = this.edges().find((e) => e.id === edgeId);
    if (!edge) {
      return;
    }

    const anchorType: NFlowHandleType =
      draggingEnd === 'target' ? 'source' : 'target';
    const anchorNodeId = draggingEnd === 'target' ? edge.source : edge.target;
    const anchorHandleId =
      draggingEnd === 'target'
        ? (edge.sourceHandle ?? null)
        : (edge.targetHandle ?? null);

    const anchorNode = this.nodesById().get(anchorNodeId);
    if (!anchorNode) {
      return;
    }
    const abs = this.absolutePositions().get(anchorNodeId) ?? anchorNode.position;
    const dims = this.getEffectiveNodeDimensions(
      anchorNode,
      this.nodeMeasurements(),
    );
    const handle = this.findHandleForEdge(
      this.handles(),
      anchorNodeId,
      anchorType,
      anchorHandleId,
    );
    const anchorPosition: NFlowPosition =
      handle?.position ??
      (anchorType === 'source'
        ? (anchorNode.sourcePosition ?? 'right')
        : (anchorNode.targetPosition ?? 'left'));
    const fromPoint = getHandleAnchorPoint(abs, dims, anchorPosition, handle);

    this.connectionStateState.set({
      fromNodeId: anchorNodeId,
      fromHandleId: anchorHandleId,
      fromHandleType: anchorType,
      fromPortType: handle?.portType,
      fromPosition: anchorPosition,
      fromPoint,
      toPoint: fromPoint,
      snapTarget: null,
      reconnectingEdgeId: edgeId,
      reconnectingEnd: draggingEnd,
    });

    this.onConnectStartCommit?.({
      nodeId: anchorNodeId,
      handleId: anchorHandleId,
      handleType: anchorType,
    });
  }

  updateConnection(cursorFlowPoint: NFlowPoint): void {
    const current = this.connectionState();
    if (!current) {
      return;
    }

    const handleMap = this.handles();
    const searchCandidates =
      handleMap.size > 48
        ? this.handleSpatialIndex()
            .queryRadius(cursorFlowPoint, this.connectionRadius() + 24)
            .map((entry) => entry.value)
        : handleMap.values();

    const snapTarget = findNearestMagneticHandle(
      cursorFlowPoint,
      {
        nodeId: current.fromNodeId,
        handleId: current.fromHandleId,
        handleType: current.fromHandleType,
        portType: current.fromPortType,
      },
      this.nodesById(),
      searchCandidates,
      {
        connectionRadius: this.connectionRadius(),
        allowSelfConnections: this.allowSelfConnections(),
        connectionMode: this.connectionMode(),
        isValidConnection: this.isValidConnection(),
        absolutePositions: this.absolutePositions(),
        hiddenNodeIds: this.effectiveHiddenNodeIds(),
      },
    );

    this.connectionStateState.set({
      ...current,
      toPoint: cursorFlowPoint,
      snapTarget,
    });
  }

  completeConnection(dropScreenPoint?: NFlowPoint): NFlowConnection | null {
    const current = this.connectionState();
    this.connectionStateState.set(null);
    this.keyboardTargets = [];

    if (!current) {
      return null;
    }

    const target = current.snapTarget;

    // Existing edge reconnection flow
    if (current.reconnectingEdgeId) {
      const oldEdge = this.edges().find(
        (e) => e.id === current.reconnectingEdgeId,
      );
      if (!oldEdge) {
        this.onConnectEndCommit?.(null);
        return null;
      }

      if (target && target.valid) {
        this.recordHistorySnapshot();
        const newConnection = target.connection;
        const updatedEdges = this.edges().map((e) =>
          e.id === oldEdge.id
            ? {
                ...e,
                source: newConnection.source,
                sourceHandle: newConnection.sourceHandle ?? null,
                target: newConnection.target,
                targetHandle: newConnection.targetHandle ?? null,
              }
            : e,
        );
        this.setEdges(updatedEdges);
        this.onEdgeReconnectCommit?.({ oldEdge, newConnection });
        this.onConnectEndCommit?.(newConnection);
        return newConnection;
      }

      if (this.deleteEdgeOnReconnectDrop()) {
        this.recordHistorySnapshot();
        this.setEdges(this.edges().filter((e) => e.id !== oldEdge.id));
        this.emitSelection();
      }
      this.onConnectEndCommit?.(null);
      return null;
    }

    // Drop on open canvas -> notify host for Drop-to-Add Node Menu!
    if (!target) {
      const dragDist = Math.hypot(
        current.toPoint.x - current.fromPoint.x,
        current.toPoint.y - current.fromPoint.y,
      );
      if (dragDist >= 18) {
        this.onConnectDropOnPaneCommit?.({
          fromNodeId: current.fromNodeId,
          fromHandleId: current.fromHandleId,
          fromHandleType: current.fromHandleType,
          fromPortType: current.fromPortType,
          flowPosition: { ...current.toPoint },
          screenPosition:
            dropScreenPoint ?? this.flowToScreenPosition(current.toPoint),
        });
      }
      this.onConnectEndCommit?.(null);
      return null;
    }

    if (!target.valid) {
      this.onConnectEndCommit?.(null);
      return null;
    }

    const connection = target.connection;
    if (this.autoConnect()) {
      this.addEdges([connection], true);
    }
    this.announce(
      this.t.connected(
        this.nodeLabel(connection.source),
        this.nodeLabel(connection.target),
      ),
    );
    this.onConnectCommit?.(connection);
    this.onConnectEndCommit?.(connection);
    return connection;
  }

  cancelConnection(): void {
    if (this.connectionState()) {
      this.connectionStateState.set(null);
      this.keyboardTargets = [];
      this.onConnectEndCommit?.(null);
    }
  }

  /** Whether a connection started with the keyboard waits for its target. */
  get isConnectingWithKeyboard(): boolean {
    return this.connectionState() !== null && this.keyboardTargets.length > 0;
  }

  /**
   * Starts a connection from the selected node, for people who do not use a
   * pointer. Called again, it starts from the next handle of the node. Returns
   * whether there is something to connect to.
   */
  startKeyboardConnection(): boolean {
    const node = this.selectedNodes()[0];
    if (!node || !this.interactive() || node.connectable === false) {
      return false;
    }
    const handles = [...this.handles().values()].filter(
      (handle) => handle.nodeId === node.id && handle.isConnectable,
    );
    const sources = handles.filter((handle) => handle.type === 'source');
    const origins = sources.length > 0 ? sources : handles;
    const current = this.isConnectingWithKeyboard ? this.connectionState() : null;
    const first = current
      ? origins.findIndex(
          (handle) =>
            handle.id === current.fromHandleId &&
            handle.type === current.fromHandleType,
        ) + 1
      : 0;
    for (let i = 0; i < origins.length; i++) {
      const origin = origins[(first + i) % origins.length];
      const targets = this.findKeyboardTargets(origin);
      if (targets.length > 0) {
        this.cancelConnection();
        this.startConnection(
          node.id,
          origin.id,
          origin.type,
          origin.position,
          origin.portType,
        );
        this.keyboardTargets = targets;
        this.keyboardTargetIndex = -1;
        this.moveKeyboardConnection(1);
        return true;
      }
    }
    this.announce(this.t.noConnectionTargets(getAccessibleNodeLabel(node)));
    return false;
  }

  /** Points the keyboard connection at the next or previous handle. */
  moveKeyboardConnection(step: 1 | -1): void {
    const current = this.connectionState();
    const total = this.keyboardTargets.length;
    if (!current || total === 0) {
      return;
    }
    this.keyboardTargetIndex =
      this.keyboardTargetIndex < 0
        ? 0
        : (this.keyboardTargetIndex + step + total) % total;
    const { point, snapTarget } = this.keyboardTargets[this.keyboardTargetIndex];
    this.connectionStateState.set({ ...current, toPoint: point, snapTarget });
    this.revealNode(snapTarget.nodeId);
    const handle = snapTarget.handleId ? ` (${snapTarget.handleId})` : '';
    this.announce(
      this.t.connectFrom(
        this.nodeLabel(current.fromNodeId),
        this.nodeLabel(snapTarget.nodeId) + handle,
        this.keyboardTargetIndex + 1,
        total,
      ),
    );
  }

  /**
   * Selects the next connection of the selected node, or of the whole graph
   * when no node is selected.
   */
  focusNextEdge(reverse = false): NFlowEdge | null {
    const selectedEdge = this.selectedEdges()[0];
    const selectedNode = this.selectedNodes()[0];
    if (selectedNode) {
      this.edgeFocusNodeId = selectedNode.id;
    } else if (
      !selectedEdge ||
      (selectedEdge.source !== this.edgeFocusNodeId &&
        selectedEdge.target !== this.edgeFocusNodeId)
    ) {
      this.edgeFocusNodeId = null;
    }
    const nodeId = this.edgeFocusNodeId;
    const candidates = this.resolvedEdges()
      .map((item) => item.edge)
      .filter(
        (edge) =>
          edge.selectable !== false &&
          (!nodeId || edge.source === nodeId || edge.target === nodeId),
      );
    if (candidates.length === 0) {
      this.announce(this.t.noEdges);
      return null;
    }
    const index = selectedEdge
      ? candidates.findIndex((edge) => edge.id === selectedEdge.id)
      : -1;
    const next =
      index < 0
        ? reverse
          ? candidates.length - 1
          : 0
        : (index + (reverse ? -1 : 1) + candidates.length) % candidates.length;
    const edge = candidates[next];
    this.selectEdge(edge.id);
    this.revealNode(edge.source === nodeId ? edge.target : edge.source);
    this.announce(
      this.t.selectedEdge(this.edgeLabel(edge), next + 1, candidates.length),
    );
    return edge;
  }

  /** Text that names an edge: its own label, or the nodes that it joins. */
  edgeLabel(edge: NFlowEdge): string {
    const nodes = this.t.edge(
      this.nodeLabel(edge.source),
      this.nodeLabel(edge.target),
    );
    return edge.ariaLabel ?? (edge.label ? `${edge.label}: ${nodes}` : nodes);
  }

  /** Text that names a node: its accessible name, its title or its id. */
  nodeLabel(nodeId: string): string {
    const node = this.nodesById().get(nodeId);
    return node ? getAccessibleNodeLabel(node) : nodeId;
  }

  // =========================================================================
  // v0.4.0 Execution Telemetry, Time-Travel Replay & Visual Graph Diff
  // =========================================================================

  getNodeExecution(nodeId: string): NFlowNodeExecutionTelemetry | undefined {
    return this.executionState().nodeTelemetry[nodeId];
  }

  getEdgeExecution(edgeId: string): NFlowEdgeExecutionTelemetry | undefined {
    return this.executionState().edgeTelemetry[edgeId];
  }

  getNodeDiff(nodeId: string): NFlowNodeDiff | undefined {
    return this.graphDiff()?.nodes[nodeId];
  }

  getEdgeDiff(edgeId: string): NFlowEdgeDiff | undefined {
    return this.graphDiff()?.edges[edgeId];
  }

  startExecutionTrace(runId: string, name?: string): NFlowExecutionTrace {
    const trace = createExecutionTrace(runId, name);
    this.activeTraceState.set(trace);
    this.isReplayingState.set(false);
    this.executionStateState.set({
      runId,
      status: 'running',
      nodeTelemetry: {},
      edgeTelemetry: {},
      stepIndex: -1,
      totalSteps: 0,
      activeEvent: null,
    });
    return trace;
  }

  recordExecutionEvent(event: NFlowExecutionEvent): void {
    const existing =
      this.activeTrace() ??
      createExecutionTrace(`${this.instanceId}-run-${++this.traceCounter}`);
    const nextTrace = appendExecutionEvent(existing, event);
    this.activeTraceState.set(nextTrace);
    if (!this.isReplaying()) {
      this.executionStateState.set(
        reconstructExecutionStateAt(nextTrace, nextTrace.events.length - 1),
      );
    }
  }

  setNodeExecution(
    nodeId: string,
    patch: Partial<NFlowNodeExecutionTelemetry> & {
      status: NFlowExecutionStatus;
    },
  ): void {
    this.executionStateState.update((state) => ({
      ...state,
      nodeTelemetry: {
        ...state.nodeTelemetry,
        [nodeId]: {
          ...state.nodeTelemetry[nodeId],
          ...patch,
          nodeId,
        },
      },
    }));
  }

  setEdgeExecution(
    edgeId: string,
    patch: Partial<NFlowEdgeExecutionTelemetry> & {
      status: NFlowExecutionStatus;
    },
  ): void {
    this.executionStateState.update((state) => {
      const prev = state.edgeTelemetry[edgeId];
      const payload =
        patch.payload !== undefined ? patch.payload : prev?.payload;
      return {
        ...state,
        edgeTelemetry: {
          ...state.edgeTelemetry,
          [edgeId]: {
            ...prev,
            ...patch,
            edgeId,
            payload,
            payloadLabel:
              patch.payloadLabel ??
              prev?.payloadLabel ??
              (payload !== undefined
                ? formatPayloadPreview(payload, 28)
                : undefined),
            bytes:
              payload !== undefined
                ? estimatePayloadBytes(payload)
                : prev?.bytes,
          },
        },
      };
    });
  }

  loadExecutionTrace(trace: NFlowExecutionTrace, stepIndex?: number): void {
    this.activeTraceState.set(trace);
    const targetStep =
      stepIndex !== undefined
        ? stepIndex
        : Math.max(0, trace.events.length - 1);
    this.isReplayingState.set(
      trace.events.length > 0 && targetStep < trace.events.length - 1,
    );
    this.executionStateState.set(reconstructExecutionStateAt(trace, targetStep));
  }

  seekExecutionStep(stepIndex: number): void {
    const trace = this.activeTrace();
    if (!trace || trace.events.length === 0) {
      return;
    }
    const clamped = Math.max(0, Math.min(stepIndex, trace.events.length - 1));
    this.isReplayingState.set(true);
    this.executionStateState.set(reconstructExecutionStateAt(trace, clamped));
  }

  exitReplay(): void {
    const trace = this.activeTrace();
    this.isReplayingState.set(false);
    if (trace && trace.events.length > 0) {
      this.executionStateState.set(
        reconstructExecutionStateAt(trace, trace.events.length - 1),
      );
    }
  }

  clearExecution(): void {
    this.activeTraceState.set(null);
    this.isReplayingState.set(false);
    this.inspectedTargetState.set(null);
    this.executionStateState.set(createEmptyExecutionState());
  }

  inspectNode(nodeId: string): void {
    this.inspectedTargetState.set({ kind: 'node', id: nodeId });
  }

  inspectEdge(edgeId: string): void {
    this.inspectedTargetState.set({ kind: 'edge', id: edgeId });
  }

  clearInspection(): void {
    this.inspectedTargetState.set(null);
  }

  compareWithSnapshot(
    base: Pick<NFlowSnapshot, 'nodes' | 'edges'>,
    options?: NFlowDiffOptions,
  ): NFlowGraphDiff {
    const diff = diffWorkflowGraphs(
      base,
      { nodes: this.nodes(), edges: this.edges() },
      options,
    );
    this.graphDiffState.set(diff);
    return diff;
  }

  setGraphDiff(diff: NFlowGraphDiff | null): void {
    this.graphDiffState.set(diff);
  }

  clearGraphDiff(): void {
    this.graphDiffState.set(null);
  }

  // =========================================================================
  // v0.5.0 Quick-Add Command Palette, Multiplayer Collab, Export & A11y
  // =========================================================================

  announce(message: string): void {
    // Screen readers skip a text that does not change, such as a second move.
    this.ariaAnnouncementState.update((current) =>
      current === message ? `${message}\u00a0` : message,
    );
  }

  /** @internal Tells the store that a component shows the quick add state. */
  registerQuickAdd(): () => void {
    this.quickAddHosts++;
    return () => this.quickAddHosts--;
  }

  /** @internal */
  get hasQuickAdd(): boolean {
    return this.quickAddHosts > 0;
  }

  openQuickAdd(
    flowPosition?: NFlowPoint,
    screenPosition?: NFlowPoint,
    dropEvent: NFlowConnectionDropEvent | null = null,
  ): void {
    if (!this.interactive()) {
      return;
    }
    const size = this.containerSize();
    const defaultScreen: NFlowPoint = screenPosition ?? {
      x: Math.max(24, (size.width || 640) / 2 - 140),
      y: Math.max(24, (size.height || 420) / 3),
    };
    const defaultFlow: NFlowPoint =
      flowPosition ?? this.screenToFlowPosition(defaultScreen);
    this.quickAddPaletteState.set({
      open: true,
      screenPosition: defaultScreen,
      flowPosition: defaultFlow,
      dropEvent,
    });
  }

  closeQuickAdd(): void {
    this.quickAddPaletteState.set(null);
  }

  spawnQuickAddItem(item: NFlowQuickAddItem): NFlowNode {
    const state = this.quickAddState();
    const flowPos = state?.flowPosition ?? { x: 180, y: 140 };
    const dropEvent = state?.dropEvent ?? null;
    this.closeQuickAdd();

    const id = `${item.id}-${++this.quickAddCounter}`;
    const newNode: NFlowNode = {
      id,
      type: item.type ?? 'default',
      position: {
        x: Math.round(flowPos.x - (item.width ?? 180) / 4),
        y: Math.round(flowPos.y - 36),
      },
      width: item.width,
      height: item.height,
      data: { ...item.defaultData },
      selected: true,
    };

    this.addNodes([newNode]);
    this.selectNode(id);

    if (dropEvent) {
      const connection: NFlowConnection =
        dropEvent.fromHandleType === 'source'
          ? {
              source: dropEvent.fromNodeId,
              sourceHandle: dropEvent.fromHandleId,
              target: id,
              targetHandle: null,
            }
          : {
              source: id,
              sourceHandle: null,
              target: dropEvent.fromNodeId,
              targetHandle: dropEvent.fromHandleId,
            };
      this.addEdges([connection], false);
    }

    this.announce(this.t.addedNode(item.label));
    this.sendCollabOp({
      type: 'node-add',
      peerId: this.localPeer()?.peerId ?? this.instanceId,
      node: newNode,
      timestamp: ++this.collabTick,
    });
    return newNode;
  }

  /**
   * Selects the next node in reading order. With `wrap` in `false` it returns
   * `null` after the last one, so the focus can leave the canvas.
   */
  focusNextNode(reverse = false, wrap = true): NFlowNode | null {
    const selected = this.selectedNodes();
    const currentId = selected.length > 0 ? selected[0].id : null;
    if (!wrap) {
      const end = getKeyboardSelectionCycle(
        this.visibleNodes(),
        this.absolutePositions(),
        null,
        !reverse,
      );
      if (currentId ? currentId === end?.id : reverse) {
        return null;
      }
    }
    const next = getKeyboardSelectionCycle(
      this.visibleNodes(),
      this.absolutePositions(),
      currentId,
      reverse,
    );
    if (next) {
      this.selectNode(next.id, false);
      this.revealNode(next.id);
      this.announce(this.t.selectedNode(getAccessibleNodeLabel(next)));
    }
    return next;
  }

  focusDirectionalNode(direction: NFlowDirection): NFlowNode | null {
    const selected = this.selectedNodes();
    if (selected.length === 0) {
      return this.focusNextNode(false);
    }
    const next = findDirectionalNeighborNode(
      selected[0].id,
      direction,
      this.visibleNodes(),
      this.absolutePositions(),
    );
    if (next) {
      this.selectNode(next.id, false);
      this.revealNode(next.id);
      this.announce(
        this.t.movedFocus(direction, getAccessibleNodeLabel(next)),
      );
    }
    return next;
  }

  nudgeSelectedNodes(dx: number, dy: number): boolean {
    if (!this.interactive()) {
      return false;
    }
    const selected = this.selectedNodes().filter((n) => n.draggable !== false);
    if (selected.length === 0) {
      return false;
    }
    const selectedSet = new Set(selected.map((n) => n.id));
    const nodesMap = this.nodesById();
    const measured = this.nodeMeasurements();
    const movesWithParent = (node: NFlowNode): boolean => {
      const seen = new Set<string>();
      let parentId = node.parentId;
      while (parentId && !seen.has(parentId)) {
        if (selectedSet.has(parentId)) {
          return true;
        }
        seen.add(parentId);
        parentId = nodesMap.get(parentId)?.parentId;
      }
      return false;
    };
    // Holding an arrow key is one step to undo, not one for each pixel.
    const now = Date.now();
    const key = [...selectedSet].join('\n');
    const last = this.lastNudge;
    if (
      !last ||
      last.key !== key ||
      last.nodes !== this.nodes() ||
      now - last.time > NUDGE_STEP_MS
    ) {
      this.recordHistorySnapshot();
    }
    const nextNodes = this.nodes().map((node) => {
      // The content of a group moves with it.
      if (!selectedSet.has(node.id) || movesWithParent(node)) {
        return node;
      }
      let nextPos: NFlowPoint = {
        x: Math.round(node.position.x + dx),
        y: Math.round(node.position.y + dy),
      };
      const parent = node.parentId ? nodesMap.get(node.parentId) : undefined;
      if (parent && node.extent === 'parent') {
        nextPos = clampChildPositionToParent(
          nextPos,
          this.getEffectiveNodeDimensions(node, measured),
          this.getEffectiveNodeDimensions(parent, measured),
        );
      }
      this.sendCollabOp({
        type: 'node-move',
        peerId: this.localPeer()?.peerId ?? this.instanceId,
        nodeId: node.id,
        position: nextPos,
        timestamp: ++this.collabTick,
      });
      return { ...node, position: nextPos };
    });
    this.setNodes(nextNodes);
    this.lastNudge = { key, nodes: nextNodes, time: now };
    this.revealNode(selected[0].id);
    const label =
      selected.length === 1
        ? getAccessibleNodeLabel(selected[0])
        : this.t.nodeCount(selected.length);
    this.announce(this.t.movedBy(label, dx, dy));
    return true;
  }

  connectCollab(
    adapter: NFlowCollabAdapter,
    peer: Omit<NFlowRemotePeer, 'lastSeen'>,
  ): void {
    this.disconnectCollab();
    this.collabAdapter = adapter;
    this.localPeerState.set(peer);

    adapter.connect((op) => {
      this.applyRemoteCollabOp(op);
    });

    this.sendCollabOp({
      type: 'peer-presence',
      peer: {
        ...peer,
        selectedNodeIds: this.selectedNodes().map((n) => n.id),
        lastSeen: ++this.collabTick,
      },
      timestamp: this.collabTick,
    });
  }

  disconnectCollab(): void {
    const local = this.localPeer();
    if (this.collabAdapter && local) {
      this.collabAdapter.send({
        type: 'peer-leave',
        peerId: local.peerId,
        timestamp: ++this.collabTick,
      });
    }
    this.collabAdapter?.disconnect();
    this.collabAdapter = null;
    this.localPeerState.set(null);
    this.remotePeersState.set(new Map());
  }

  broadcastCursor(flowPosition: NFlowPoint): void {
    const local = this.localPeer();
    if (!this.collabAdapter || !local) {
      return;
    }
    this.sendCollabOp({
      type: 'peer-presence',
      peer: {
        ...local,
        cursor: flowPosition,
        selectedNodeIds: this.selectedNodes().map((n) => n.id),
        lastSeen: ++this.collabTick,
      },
      timestamp: this.collabTick,
    });
  }

  upsertRemotePeer(peer: NFlowRemotePeer): void {
    const next = new Map(this.remotePeers());
    next.set(peer.peerId, { ...peer });
    this.remotePeersState.set(next);
  }

  removeRemotePeer(peerId: string): void {
    if (!this.remotePeers().has(peerId)) {
      return;
    }
    const next = new Map(this.remotePeers());
    next.delete(peerId);
    this.remotePeersState.set(next);
  }

  exportMermaid(options?: NFlowMermaidExportOptions): string {
    return exportFlowToMermaid(this.nodes(), this.edges(), options);
  }

  importMermaid(source: string): { nodes: NFlowNode[]; edges: NFlowEdge[] } {
    const parsed = importMermaidToFlow(source);
    this.recordHistorySnapshot();
    this.setNodes(parsed.nodes);
    this.setEdges(parsed.edges);
    this.announce(
      this.t.importedDiagram(parsed.nodes.length, parsed.edges.length),
    );
    return { nodes: parsed.nodes, edges: parsed.edges };
  }

  exportSvg(options?: NFlowSvgExportOptions): string {
    return exportFlowToSvg(this.nodes(), this.edges(), options);
  }

  exportJsonSchema(): Record<string, unknown> {
    return exportFlowToJsonSchema(this.nodes(), this.edges());
  }

  // =========================================================================
  // v0.6.0 Visual Editing (Wire Insert, Heal Delete, Pinned Branch) & Subflows
  // =========================================================================

  setNodePinned(nodeId: string, pinned: boolean): void {
    const next = this.nodes().map((n) =>
      n.id === nodeId ? { ...n, pinned } : n,
    );
    this.setNodes(next);
    this.announce(this.t.pinnedNode(this.nodeLabel(nodeId), pinned));
  }

  togglePinNode(nodeId: string): boolean {
    const target = this.nodesById().get(nodeId);
    if (!target) {
      return false;
    }
    const nextPinned = !target.pinned;
    this.setNodePinned(nodeId, nextPinned);
    return nextPinned;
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
    if (!this.interactive() || !this.edges().some((e) => e.id === edgeId)) {
      return null;
    }
    this.recordHistorySnapshot();
    const result = insertNodeOnEdge(
      this.nodes(),
      this.edges(),
      edgeId,
      newNode,
      options,
    );
    this.setNodes(result.nodes);
    this.setEdges(result.edges);
    this.selectNode(result.insertedNode.id, false);
    this.announce(
      this.t.insertedNode(getAccessibleNodeLabel(result.insertedNode)),
    );
    return result.insertedNode;
  }

  deleteNodesAndReconnect(nodeIds: Iterable<string>): NFlowEdge[] {
    if (!this.interactive()) {
      return [];
    }
    const ids = [...nodeIds];
    if (ids.length === 0) {
      return [];
    }
    this.recordHistorySnapshot();
    const result = deleteNodesAndReconnect(this.nodes(), this.edges(), ids);
    this.setNodes(result.nodes);
    this.setEdges(result.edges);
    this.emitSelection();
    this.announce(
      this.t.deletedAndReconnected(ids.length, result.reconnectedEdges.length),
    );
    return result.reconnectedEdges;
  }

  deleteSelectedAndReconnect(): NFlowEdge[] {
    const selectedIds = this.selectedNodes().map((n) => n.id);
    if (selectedIds.length === 0) {
      return [];
    }
    return this.deleteNodesAndReconnect(selectedIds);
  }

  rearrangeBranch(
    rootNodeId: string | null = null,
    options: NFlowLayoutOptions = {},
  ): void {
    if (!this.interactive() || this.nodes().length === 0) {
      return;
    }
    const effectiveRoot =
      rootNodeId ?? this.selectedNodes()[0]?.id ?? null;
    this.recordHistorySnapshot();
    const nextNodes = rearrangeBranchPreservingPinned(
      this.nodes(),
      this.edges(),
      effectiveRoot,
      this.nodeMeasurements(),
      options,
    );
    this.setNodes(nextNodes);
    this.announce(this.t.rearranged);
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
    if (!this.interactive()) {
      return null;
    }
    const ids = options.nodeIds
      ? [...options.nodeIds]
      : this.selectedNodes().map((n) => n.id);
    if (ids.length === 0) {
      return null;
    }

    const subflowId = options.id ?? `subflow-${++this.subflowCounter}`;
    const result = extractSubflowFromSelection(this.nodes(), this.edges(), ids, {
      id: subflowId,
      name: options.name,
      description: options.description,
      instanceId: `${subflowId}-inst-1`,
    });
    if (!result) {
      return null;
    }

    // Single transactional undo entry so one undo() reverts the entire extraction!
    this.recordHistorySnapshot();
    this.subflowInstanceCounts.set(subflowId, 1);
    this.savedSubflowsState.update((list) => [
      ...list.filter((d) => d.id !== subflowId),
      result.definition,
    ]);
    this.setNodes(result.nodes);
    this.setEdges(result.edges);
    this.emitSelection();
    this.announce(
      this.t.extractedSubflow(
        options.name,
        result.definition.inputs.length,
        result.definition.outputs.length,
      ),
    );
    return {
      definition: result.definition,
      instanceNode: result.instanceNode,
    };
  }

  instantiateSavedSubflow(
    subflowId: string,
    position?: NFlowPoint,
  ): NFlowNode<NFlowSubflowInstanceData> | null {
    if (!this.interactive()) {
      return null;
    }
    const def = this.savedSubflows().find((d) => d.id === subflowId);
    if (!def) {
      return null;
    }
    const nextIdx = (this.subflowInstanceCounts.get(subflowId) ?? 0) + 1;
    this.subflowInstanceCounts.set(subflowId, nextIdx);

    const pos = position ?? {
      x: 240 + (nextIdx - 1) * 60,
      y: 260 + (nextIdx - 1) * 140,
    };

    const instanceNode = instantiateSubflow(
      def,
      pos,
      `${subflowId}-inst-${nextIdx}`,
      nextIdx,
    );

    this.recordHistorySnapshot();
    const cleared = this.nodes().map((n) =>
      n.selected ? { ...n, selected: false } : n,
    );
    this.setNodes([...cleared, instanceNode]);
    this.emitSelection();
    this.announce(this.t.addedSubflow(def.name, nextIdx));
    return instanceNode;
  }

  expandSubflowInstance(instanceNodeId: string): boolean {
    if (!this.interactive()) {
      return false;
    }
    const instance = this.nodesById().get(instanceNodeId);
    if (!instance || instance.type !== 'subflow') {
      return false;
    }
    const data = instance.data as Partial<NFlowSubflowInstanceData>;
    const def = this.savedSubflows().find((d) => d.id === data.subflowId);
    if (!def) {
      return false;
    }

    this.recordHistorySnapshot();
    const prefix = `${instance.id}__`;
    const idMap = new Map<string, string>();

    const unpackedNodes: NFlowNode[] = def.nodes.map((n) => {
      const nextId = `${prefix}${n.id}`;
      idMap.set(n.id, nextId);
      return {
        ...n,
        id: nextId,
        selected: true,
        position: {
          x: Math.round(instance.position.x + n.position.x),
          y: Math.round(instance.position.y + n.position.y),
        },
        data: { ...n.data },
      };
    });

    const unpackedEdges: NFlowEdge[] = def.edges.map((e, idx) => ({
      ...e,
      id: `${prefix}${e.id}_${idx}`,
      source: idMap.get(e.source) ?? e.source,
      target: idMap.get(e.target) ?? e.target,
    }));

    const inputPortById = new Map(def.inputs.map((p) => [p.id, p]));
    const outputPortById = new Map(def.outputs.map((p) => [p.id, p]));

    const rewiredEdges: NFlowEdge[] = this.edges().map((e) => {
      let next = e;
      if (next.target === instance.id) {
        const port =
          (next.targetHandle ? inputPortById.get(next.targetHandle) : undefined) ??
          def.inputs[0];
        if (port) {
          next = {
            ...next,
            target: idMap.get(port.internalNodeId) ?? next.target,
            targetHandle: port.internalHandleId ?? null,
          };
        }
      }
      if (next.source === instance.id) {
        const port =
          (next.sourceHandle ? outputPortById.get(next.sourceHandle) : undefined) ??
          def.outputs[0];
        if (port) {
          next = {
            ...next,
            source: idMap.get(port.internalNodeId) ?? next.source,
            sourceHandle: port.internalHandleId ?? null,
          };
        }
      }
      return next;
    });

    const remainingNodes = this.nodes().filter((n) => n.id !== instance.id);
    this.setNodes([...remainingNodes, ...unpackedNodes]);
    this.setEdges([...rewiredEdges, ...unpackedEdges]);
    this.emitSelection();
    this.announce(this.t.unpackedSubflow(def.name, unpackedNodes.length));
    return true;
  }

  // =========================================================================
  // v0.7.0 Triggers, Field Mapping Previews, Retries & Deduplication Runtime
  // =========================================================================

  resetDeduplicationStore(): void {
    this.dedupStore.clear();
    this.deduplicationLogState.set([]);
  }

  previewIntegrationNode(
    nodeId: string,
    samplePayload?: unknown,
  ): NFlowHttpRequestPreview | null {
    const node = this.nodesById().get(nodeId);
    if (!node || (node.type !== 'http' && node.type !== 'integration')) {
      return null;
    }
    const config = node.data as unknown as NFlowHttpIntegrationConfig;
    let payload = samplePayload;
    if (payload === undefined) {
      const triggerNode = this.nodes().find((n) => n.type === 'trigger');
      payload =
        (triggerNode?.data as Partial<NFlowTriggerConfig> | undefined)
          ?.samplePayload ?? {};
    }
    return previewHttpIntegrationRequest(config, payload);
  }

  async runTriggerIntegrationFlow(
    triggerNodeId: string,
    incomingPayload: Record<string, unknown>,
    host: NFlowIntegrationHost,
  ): Promise<{
    runId: string;
    results: Array<{ nodeId: string; result: NFlowIntegrationExecutionResult }>;
  }> {
    const runSeq = ++this.integrationRunCounter;
    const runId = `${this.instanceId}-trig-${runSeq}`;
    const triggerNode = this.nodesById().get(triggerNodeId);
    const triggerName =
      (triggerNode?.data as Partial<NFlowTriggerConfig> | undefined)?.name ??
      triggerNodeId;

    this.startExecutionTrace(runId, `Trigger · ${triggerName}`);
    let stepTick = runSeq * 1000;

    this.recordExecutionEvent({
      id: `${runId}-start`,
      timestamp: ++stepTick,
      kind: 'run-start',
      label: `Triggered ${triggerName}`,
    });

    this.recordExecutionEvent({
      id: `${runId}-trig-ok`,
      timestamp: ++stepTick,
      kind: 'node-status',
      nodeId: triggerNodeId,
      status: 'success',
      latencyMs: 6,
      outputPayload: incomingPayload,
      label: `${triggerName} received payload`,
    });

    const effectiveHost: NFlowIntegrationHost = {
      ...host,
      dedupStore: host.dedupStore ?? this.dedupStore,
    };

    const visited = new Set<string>([triggerNodeId]);
    const queue: Array<{ nodeId: string; payload: unknown }> = [
      { nodeId: triggerNodeId, payload: incomingPayload },
    ];
    const results: Array<{
      nodeId: string;
      result: NFlowIntegrationExecutionResult;
    }> = [];
    let hadError = false;

    while (queue.length > 0) {
      const current = queue.shift()!;
      const outEdges = this.edges().filter((e) => e.source === current.nodeId);

      for (const edge of outEdges) {
        this.recordExecutionEvent({
          id: `${runId}-edge-${edge.id}-${++stepTick}`,
          timestamp: stepTick,
          kind: 'edge-transfer',
          edgeId: edge.id,
          status: 'success',
          latencyMs: 4,
          payload: current.payload,
          payloadLabel: edge.label ?? 'payload',
          label: `Dispatched payload along ${edge.id}`,
        });

        if (visited.has(edge.target)) {
          continue;
        }
        visited.add(edge.target);

        const targetNode = this.nodesById().get(edge.target);
        if (!targetNode) {
          continue;
        }

        if (targetNode.type === 'http' || targetNode.type === 'integration') {
          const config =
            targetNode.data as unknown as NFlowHttpIntegrationConfig;
          const result = await executeIntegrationStep(
            config,
            current.payload,
            effectiveHost,
          );
          results.push({ nodeId: targetNode.id, result });

          if (result.status === 'deduplicated') {
            this.recordExecutionEvent({
              id: `${runId}-node-${targetNode.id}-${++stepTick}`,
              timestamp: stepTick,
              kind: 'node-status',
              nodeId: targetNode.id,
              status: 'skipped',
              latencyMs: 2,
              inputPayload: result.requestPreview,
              outputPayload: {
                deduplicated: true,
                key: result.deduplicationKey,
                cachedResponse: result.response,
              },
              label: `${config.name} skipped duplicate (${result.deduplicationKey})`,
            });
            this.deduplicationLogState.update((log) => [
              {
                key: result.deduplicationKey ?? 'unknown',
                nodeId: targetNode.id,
                status: 'deduplicated',
                attempts: 0,
                statusCode: 200,
                timestamp: stepTick,
              },
              ...log,
            ]);
          } else if (result.status === 'success') {
            this.recordExecutionEvent({
              id: `${runId}-node-${targetNode.id}-${++stepTick}`,
              timestamp: stepTick,
              kind: 'node-status',
              nodeId: targetNode.id,
              status: 'success',
              latencyMs: 38 * result.attempts,
              inputPayload: result.requestPreview,
              outputPayload: result.response,
              label: `${config.name} succeeded (${result.attempts} attempt${result.attempts > 1 ? 's' : ''})`,
            });
            const recId =
              result.response &&
              typeof result.response === 'object' &&
              'recordId' in result.response
                ? String((result.response as Record<string, unknown>)['recordId'])
                : undefined;
            this.deduplicationLogState.update((log) => [
              {
                key: result.deduplicationKey ?? 'none',
                nodeId: targetNode.id,
                status: 'created',
                attempts: result.attempts,
                statusCode: result.statusCode,
                recordId: recId,
                timestamp: stepTick,
              },
              ...log,
            ]);
            queue.push({
              nodeId: targetNode.id,
              payload: result.response ?? current.payload,
            });
          } else {
            hadError = true;
            this.recordExecutionEvent({
              id: `${runId}-node-${targetNode.id}-${++stepTick}`,
              timestamp: stepTick,
              kind: 'node-status',
              nodeId: targetNode.id,
              status: 'error',
              latencyMs: 40 * Math.max(1, result.attempts),
              inputPayload: result.requestPreview,
              error: result.error,
              label: `${config.name} failed: ${result.error}`,
            });
            this.deduplicationLogState.update((log) => [
              {
                key: result.deduplicationKey ?? 'none',
                nodeId: targetNode.id,
                status: 'failed',
                attempts: result.attempts,
                statusCode: result.statusCode,
                timestamp: stepTick,
              },
              ...log,
            ]);
          }
        } else {
          this.recordExecutionEvent({
            id: `${runId}-node-${targetNode.id}-${++stepTick}`,
            timestamp: stepTick,
            kind: 'node-status',
            nodeId: targetNode.id,
            status: 'success',
            latencyMs: 12,
            inputPayload: current.payload,
            outputPayload: current.payload,
            label: `${getAccessibleNodeLabel(targetNode)} processed payload`,
          });
          queue.push({ nodeId: targetNode.id, payload: current.payload });
        }
      }
    }

    this.recordExecutionEvent({
      id: `${runId}-end`,
      timestamp: ++stepTick,
      kind: hadError ? 'run-error' : 'run-complete',
      status: hadError ? 'error' : 'success',
      label: hadError
        ? 'Integration run completed with error'
        : 'Integration run completed',
    });

    return { runId, results };
  }

  // =========================================================================
  // v0.8.0 Executable Code Nodes, Version Pinning & Fixture Test Runner
  // =========================================================================

  publishCodeModule(module: NFlowCodeModuleVersion): NFlowCodeModuleVersion {
    const stored = this.codeRegistry.publish(module);
    this.syncCodeModulesSignal();
    return stored;
  }

  getCodeModule(
    moduleId: string,
    version?: string,
  ): NFlowCodeModuleVersion | null {
    return this.codeRegistry.get(moduleId, version);
  }

  listCodeModuleVersions(moduleId: string): NFlowCodeModuleVersion[] {
    return this.codeRegistry.listVersions(moduleId);
  }

  pinCodeModuleVersion(
    moduleId: string,
    version: string,
  ): NFlowCodeModuleVersion | null {
    const pinned = this.codeRegistry.pinVersion(moduleId, version);
    if (!pinned) {
      return null;
    }
    this.syncCodeModulesSignal();
    this.setNodes(
      this.nodes().map((node) => {
        if (node.type !== 'code') return node;
        const data = node.data as Partial<NFlowCodeNodeData>;
        if (data.moduleId !== moduleId) return node;
        return {
          ...node,
          data: {
            ...node.data,
            version: pinned.version,
            pinnedVersion: pinned.version,
          },
        };
      }),
    );
    this.announce(this.t.pinnedModule(`${moduleId}@${version}`));
    return pinned;
  }

  async runCodeNodeTests(
    nodeId: string,
    runner: NFlowCodeRunner,
  ): Promise<NFlowCodeTestSuiteResult | null> {
    const node = this.nodesById().get(nodeId);
    if (!node || node.type !== 'code') {
      return null;
    }
    const data = node.data as unknown as NFlowCodeNodeData;
    const mod = this.codeRegistry.get(
      data.moduleId,
      data.pinnedVersion ?? data.version,
    );
    if (!mod) {
      return null;
    }

    const suite = await runCodeModuleTests(mod, runner);
    this.codeTestResultsState.update((curr) => ({ ...curr, [nodeId]: suite }));
    this.updateNodeData<NFlowCodeNodeData>(nodeId, {
      lastTestSummary: {
        passed: suite.passed,
        total: suite.total,
        version: suite.version,
      },
    });
    this.setNodeExecution(nodeId, {
      status: suite.allPassed ? 'success' : 'error',
      latencyMs: suite.results.reduce((s, r) => s + r.durationMs, 0),
      outputPayload: suite,
      error: suite.allPassed
        ? undefined
        : `${suite.failed} of ${suite.total} fixture test(s) failed`,
    });
    this.announce(
      this.t.testedModule(
        `${mod.name}@${mod.version}`,
        suite.passed,
        suite.total,
      ),
    );
    return suite;
  }

  async runCodeNode(
    nodeId: string,
    input: Record<string, unknown>,
    runner: NFlowCodeRunner,
  ): Promise<NFlowCodeExecutionResult | null> {
    const node = this.nodesById().get(nodeId);
    if (!node || node.type !== 'code') {
      return null;
    }
    const data = node.data as unknown as NFlowCodeNodeData;
    const mod = this.codeRegistry.get(
      data.moduleId,
      data.pinnedVersion ?? data.version,
    );
    if (!mod) {
      return null;
    }

    const result = await runCodeModuleWithValidation(mod, input, runner);
    this.setNodeExecution(nodeId, {
      status: result.status === 'success' ? 'success' : 'error',
      latencyMs: result.durationMs,
      inputPayload: input,
      outputPayload: result.output,
      error: result.error,
    });
    return result;
  }

  reuseCodeModuleInFlow(
    moduleId: string,
    version?: string,
    position: NFlowPoint = { x: 340, y: 140 },
    nodeId?: string,
  ): NFlowNode<NFlowCodeNodeData> | null {
    const mod = this.codeRegistry.get(moduleId, version);
    if (!mod) {
      return null;
    }
    const id = nodeId ?? `${moduleId}-node-${++this.codeNodeCounter}`;
    const node = createCodeNodeFromModule(mod, position, id, {
      pin: Boolean(mod.pinned || version),
    });
    this.addNodes([node]);
    this.announce(this.t.reusedModule(`${mod.moduleId}@${mod.version}`));
    return node;
  }

  private syncCodeModulesSignal(): void {
    const all: NFlowCodeModuleVersion[] = [];
    for (const latest of this.codeRegistry.listModules()) {
      all.push(...this.codeRegistry.listVersions(latest.moduleId));
    }
    this.codeModulesState.set(all);
  }

  private applyRemoteCollabOp(op: NFlowCollabOp): void {
    const localId = this.localPeer()?.peerId;
    const prevPeers = new Map(this.remotePeers());
    const next = applyCollabOperation(
      {
        nodes: this.nodes(),
        edges: this.edges(),
        peers: prevPeers,
      },
      op,
      localId,
    );
    if (next.peers !== prevPeers) {
      this.remotePeersState.set(next.peers);
    }
    if (next.nodes !== this.nodes()) {
      this.setNodes(next.nodes);
    }
    if (next.edges !== this.edges()) {
      this.setEdges(next.edges);
    }
  }

  private sendCollabOp(op: NFlowCollabOp): void {
    this.collabAdapter?.send(op);
  }

  toObject<
    TNodeData = Record<string, unknown>,
    TEdgeData = Record<string, unknown>,
  >(): NFlowSnapshot<TNodeData, TEdgeData> {
    return {
      nodes: this.nodes().map((node) => ({
        ...node,
        position: { ...node.position },
        data: { ...node.data } as TNodeData,
      })),
      edges: this.edges().map((edge) => ({
        ...edge,
        waypoints: edge.waypoints?.map((pt) => ({ ...pt })),
        data: edge.data ? ({ ...edge.data } as TEdgeData) : undefined,
      })),
      viewport: { ...this.viewport() },
    };
  }

  private getEffectiveNodeDimensions(
    node: NFlowNode,
    measured: ReadonlyMap<string, NFlowDimensions>,
  ): NFlowDimensions {
    if (node.collapsed) {
      return COLLAPSED_GROUP_SIZE;
    }
    return getNodeDimensions(node, measured);
  }

  /** Handles that accept a connection from `origin`, in reading order. */
  private findKeyboardTargets(origin: NFlowHandleBounds): KeyboardTarget[] {
    const positions = this.absolutePositions();
    const nodes = this.nodesById();
    const targets: KeyboardTarget[] = [];
    for (const handle of this.handles().values()) {
      const node = nodes.get(handle.nodeId);
      if (!node) {
        continue;
      }
      const position = positions.get(node.id) ?? node.position;
      const point = {
        x: position.x + handle.x + handle.width / 2,
        y: position.y + handle.y + handle.height / 2,
      };
      const snapTarget = findNearestMagneticHandle(
        point,
        {
          nodeId: origin.nodeId,
          handleId: origin.id,
          handleType: origin.type,
          portType: origin.portType,
        },
        nodes,
        [handle],
        {
          connectionRadius: Number.POSITIVE_INFINITY,
          allowSelfConnections: this.allowSelfConnections(),
          connectionMode: this.connectionMode(),
          isValidConnection: this.isValidConnection(),
          absolutePositions: positions,
          hiddenNodeIds: this.effectiveHiddenNodeIds(),
        },
      );
      if (snapTarget?.valid) {
        targets.push({ point, snapTarget });
      }
    }
    return targets.sort(
      (a, b) =>
        Math.round(a.point.y / 40) - Math.round(b.point.y / 40) ||
        a.point.x - b.point.x,
    );
  }

  private findHandleForEdge(
    handleMap: ReadonlyMap<string, NFlowHandleBounds>,
    nodeId: string,
    type: NFlowHandleType,
    handleId: string | null | undefined,
  ): NFlowHandleBounds | undefined {
    const exact = handleMap.get(makeHandleKey(nodeId, type, handleId));
    if (exact) {
      return exact;
    }
    if (!handleId) {
      for (const bounds of handleMap.values()) {
        if (bounds.nodeId === nodeId && bounds.type === type) {
          return bounds;
        }
      }
    }
    return undefined;
  }

  private emitSelection(): void {
    this.onSelectionCommit?.({
      nodes: this.selectedNodes(),
      edges: this.selectedEdges(),
    });
  }
}

/** Returns the store of the closest `n-flow`, in an injection context. */
export function injectNFlow(): NFlowStore {
  return inject(NFlowStore);
}
