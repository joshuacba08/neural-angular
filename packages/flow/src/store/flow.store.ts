import {
  DestroyRef,
  ErrorHandler,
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
  alignRects,
  appendExecutionEvent,
  applyCollabOperation,
  buildHandleSpatialIndex,
  buildNodeSpatialIndex,
  calculateFitViewViewport,
  changeLanes,
  changeRecord,
  findRecordField,
  clamp,
  clampChildPositionToParent,
  cloneSubgraph,
  DEFAULT_GROUP_HEADER_HEIGHT,
  DEFAULT_GROUP_PADDING,
  computeExpandedParentBounds,
  computeGroupBoundsForNodes,
  createCodeModuleRegistry,
  createCodeNodeFromModule,
  createEmptyExecutionState,
  createExecutionTrace,
  createInMemoryDeduplicationStore,
  deleteNodesAndReconnect,
  diffWorkflowGraphs,
  distributeRects,
  estimatePayloadBytes,
  getClosestPathPosition,
  getPathCoordinates,
  getPointOnEachCurve,
  getPointOnPath,
  getReachableNodeIds,
  isHorizontalSegment,
  isOrthogonalEdgeType,
  isSameConnection,
  moveRouteSegment,
  type NFlowApproveConnectionFn,
  executeIntegrationStep,
  exportFlowToJsonSchema,
  exportFlowToMermaid,
  exportFlowToSvg,
  N_FLOW_FORMAT_VERSION,
  parseFlow,
  extractSubflowFromSelection,
  findDirectionalNeighborNode,
  findLanesAt,
  findNearestMagneticHandle,
  findProximityConnection,
  flowToScreenPosition,
  formatPayloadPreview,
  getAccessibleNodeLabel,
  getEdgeLayer,
  getEdgePath,
  getEffectiveHiddenNodeIds,
  getLaneAt,
  getLanesLayout,
  getHandleAnchorPoint,
  getShapeAnchor,
  getShapeDefinition,
  getKeyboardSelectionCycle,
  getNodeDescendants,
  getNodeDimensions,
  getNodesBounds,
  getVisibleFlowRect,
  importMermaidToFlow,
  insertNodeOnEdge,
  instantiateSubflow,
  isContainerNode,
  layeredLayout,
  parseFlowFragment,
  previewHttpIntegrationRequest,
  queryVisibleNodeIds,
  rearrangeBranchPreservingPinned,
  reconstructExecutionStateAt,
  rectsIntersect,
  reorderNodes,
  resolveAbsolutePositions,
  resolveHelperLines,
  resolveLodLevel,
  resolveNodeLayers,
  scaleLanes,
  searchFlow,
  settleInLanes,
  runCodeModuleTests,
  runCodeModuleWithValidation,
  screenToFlowPosition,
  serializeFlowFragment,
  snapPositionToGrid,
  sortNodesForRendering,
  summarizeExecutionState,
  withDescendants,
  zoomAtPoint,
  type NFlowAlignment,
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
  type NFlowDimensions,
  type NFlowDirection,
  type NFlowDistribution,
  type NFlowEdge,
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
  type NFlowLanesChange,
  type NFlowRecordChange,
  type NFlowLayer,
  type NFlowLayout,
  type NFlowLayoutChoice,
  type NFlowLayoutGraph,
  type NFlowLayoutOptions,
  type NFlowLayoutResult,
  type NFlowLodLevel,
  type NFlowLodThresholds,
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
  type NFlowReorder,
  type NFlowSearchMatch,
  type NFlowShapeDefinition,
  type NFlowParseOptions,
  type NFlowParseResult,
  type NFlowSnapshot,
  type NFlowSnapTarget,
  type NFlowSubflowDefinition,
  type NFlowSubflowInstanceData,
  type NFlowSvgExportOptions,
  type NFlowTriggerConfig,
  type NFlowValidConnectionFn,
  type NFlowViewport,
} from '@neuralangular/angular-flow/core';

import {
  applyCommandChanges,
  createFlowCommands,
  type NFlowCommand,
  type NFlowCommandChange,
  type NFlowCommandContext,
  type NFlowCommandTarget,
} from '../commands/commands.js';
import { injectNFlowMessages } from '../i18n/flow-messages.provider.js';
import {
  NFlowEdgeRouter,
  findHandle,
  type NFlowResolvedEdge,
} from './edge-router.js';

export type {
  NFlowResolvedEdge,
  NFlowResolvedMarker,
} from './edge-router.js';

/** Something that people can move in the selected edge. */
export interface NFlowEdgePart {
  /**
   * `segment` is a horizontal or vertical part of the line, and `gap` a place
   * of a curve where a new point can go.
   */
  readonly kind:
    | 'point'
    | 'segment'
    | 'gap'
    | 'label'
    | 'startLabel'
    | 'endLabel';
  /** Position in the waypoints, in the parts of the line or in its curves. */
  readonly index: number;
  readonly x: number;
  readonly y: number;
  /** Whether the part of the line goes from side to side. */
  readonly horizontal: boolean;
}

/** One of the texts of an edge. */
export type NFlowEdgeLabelField = 'label' | 'startLabel' | 'endLabel';

/** Why two handles cannot be connected. */
export type NFlowConnectionIssue = 'limit' | 'cycle' | 'invalid';

/** A connection that waits for `approveConnection`. */
export interface NFlowPendingConnection {
  readonly connection: NFlowConnection;
  /** Edge that changes, if it is not a new one. */
  readonly edgeId?: string;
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
  readonly layers?: readonly NFlowLayer[];
}

interface NFlowClipboardEntry {
  /** The nodes as they are, for when their group is still here. */
  readonly graph: NFlowHistoryEntry;
  /** The same nodes out of the groups that were not copied. */
  readonly loose: NFlowHistoryEntry;
  /** What goes to the system clipboard, if the data can be written. */
  readonly text: string | null;
  /** Whether the system clipboard got the text. */
  shared: boolean;
}

/** Options of `paste()`. */
export interface NFlowPasteOptions {
  /** Point of the graph for the top left corner of what is pasted. */
  position?: NFlowPoint;
  /** Distance from the original when there is no `position`. It grows with each paste. Default: 40. */
  offset?: number;
  /** Data of a `paste` event. Without it, the browser can ask for permission to read the clipboard. */
  data?: DataTransfer | null;
}

/** Options of `load()`. */
export interface NFlowLoadOptions extends NFlowParseOptions {
  /** Goes to the place of the graph where it was saved. Default: `true`. */
  viewport?: boolean;
}

/** State of the context menu while it is open. */
export interface NFlowContextMenuState {
  readonly target: NFlowCommandTarget;
  readonly context: NFlowCommandContext;
  /** Where it opens, in coordinates of the window. */
  readonly clientPosition: NFlowPoint;
}

const MAX_HISTORY_ENTRIES = 50;

/** What `autoLayout()` arranges, and how. */
export interface NFlowAutoLayoutOptions extends NFlowLayoutOptions {
  /** By default, a level for each step of the flow. There are more in `@neuralangular/angular-flow/layouts`. */
  layout?: NFlowLayout;
  /** Arranges what is inside this group, and not the whole canvas. */
  groupId?: string;
  /** Brings the whole graph into view at the end. By default it does, except inside a group. */
  fitView?: boolean;
}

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

/** How much an arrow key moves a label along its line. */
const LABEL_STEP = 0.05;

/** Shortest parts of a line that can be moved: in the middle, and next to a node. */
const MIN_SEGMENT = 24;
const MIN_END_SEGMENT = 64;

function partKey(part: NFlowEdgePart & { edgeId: string }): string {
  return `${part.edgeId} ${part.kind} ${part.index}`;
}

function closestPart(
  parts: readonly NFlowEdgePart[],
  { x, y }: NFlowPoint,
): NFlowEdgePart | undefined {
  const distance = (part: NFlowEdgePart) => Math.hypot(part.x - x, part.y - y);
  return parts
    .filter((part) => part.kind === 'point')
    .sort((a, b) => distance(a) - distance(b))[0];
}

/** Finds what people can move in an edge, from its start to its end. */
function getEdgeParts(
  item: NFlowResolvedEdge,
  editsLine: boolean,
  editsLabels: boolean,
): NFlowEdgePart[] {
  const { edge, points, path, waypoints } = item;
  const parts: NFlowEdgePart[] = [];
  const label = edge.label ? { x: item.labelX, y: item.labelY } : null;
  const isUnderLabel = ({ x, y }: NFlowPoint) =>
    !!label && Math.abs(label.x - x) < 36 && Math.abs(label.y - y) < 20;
  if (editsLine) {
    waypoints.forEach(({ x, y }, index) =>
      parts.push({ kind: 'point', index, x, y, horizontal: false }),
    );
    if (points && isOrthogonalEdgeType(item.type)) {
      for (let index = 0; index < points.length - 1; index++) {
        const a = points[index];
        const b = points[index + 1];
        const horizontal = isHorizontalSegment(points, index);
        const atEnd = index === 0 || index === points.length - 2;
        const hasPoint = waypoints.some(
          ({ x, y }) =>
            x >= Math.min(a.x, b.x) - 1 &&
            x <= Math.max(a.x, b.x) + 1 &&
            y >= Math.min(a.y, b.y) - 1 &&
            y <= Math.max(a.y, b.y) + 1,
        );
        if (
          hasPoint ||
          Math.hypot(b.x - a.x, b.y - a.y) <
            (atEnd ? MIN_END_SEGMENT : MIN_SEGMENT)
        ) {
          continue;
        }
        const at = (t: number) => ({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        });
        const middle = at(0.5);
        const place = isUnderLabel(middle) ? at(0.25) : middle;
        parts.push({ kind: 'segment', index, ...place, horizontal });
      }
    } else {
      // A straight line with waypoints has round corners, which are not its parts.
      const ends = points ?? [];
      const places = (t: number) =>
        points
          ? ends.slice(1).map((b, i) => ({
              x: ends[i].x + (b.x - ends[i].x) * t,
              y: ends[i].y + (b.y - ends[i].y) * t,
            }))
          : getPointOnEachCurve(path, t);
      const aside = places(0.25);
      places(0.5).forEach((middle, index) =>
        parts.push({
          kind: 'gap',
          index,
          ...(isUnderLabel(middle) ? aside[index] : middle),
          horizontal: false,
        }),
      );
    }
  }
  if (editsLabels && label) {
    parts.push({ kind: 'label', index: 0, ...label, horizontal: false });
  }
  const place = new Map(
    parts.map((part) => [part, getClosestPathPosition(path, part)]),
  );
  parts.sort((a, b) => (place.get(a) ?? 0) - (place.get(b) ?? 0));
  if (editsLabels && edge.startLabel && item.startLabelPlace) {
    const { x, y } = item.startLabelPlace;
    parts.unshift({ kind: 'startLabel', index: 0, x, y, horizontal: false });
  }
  if (editsLabels && edge.endLabel && item.endLabelPlace) {
    const { x, y } = item.endLabelPlace;
    parts.push({ kind: 'endLabel', index: 0, x, y, horizontal: false });
  }
  return parts;
}

const NO_IDS: ReadonlySet<string> = new Set();

/** Smallest zoom at which people can read what a search finds, and the one that it goes to. */
const READABLE_ZOOM = 0.5;
const SEARCH_ZOOM = 0.8;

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
  editableLabels: boolean;
  allowCycles: boolean;
  approveConnection: NFlowApproveConnectionFn | undefined;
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
  shapes: readonly NFlowShapeDefinition[];
}

/** Where `NFlowStore.insertItem()` puts a node. */
export interface NFlowInsertOptions {
  /** Center of the node, in coordinates of the graph. By default, a free place in the middle of the view. */
  position?: NFlowPoint;
  /** Size of the node, instead of the one of the item. */
  size?: NFlowDimensions;
}

let storeInstanceCounter = 0;

/** Text of the system clipboard, or `null` if the browser does not let it be read. */
async function readClipboardText(): Promise<string | null> {
  try {
    return (await globalThis.navigator?.clipboard?.readText()) ?? null;
  } catch {
    return null;
  }
}

async function writeClipboardText(text: string): Promise<boolean> {
  try {
    const clipboard = globalThis.navigator?.clipboard;
    await clipboard?.writeText(text);
    return !!clipboard;
  } catch {
    return false;
  }
}

/** State and actions of an `n-flow`: nodes, edges, selection, viewport, history and execution. Inject it in a child of the flow. */
@Injectable()
export class NFlowStore {
  private readonly t = injectNFlowMessages();
  readonly instanceId = `nf-${++storeInstanceCounter}`;

  // Core reactive state
  private readonly nodesState = signal<NFlowNode[]>([]);
  readonly nodes = this.nodesState.asReadonly();
  private readonly edgesState = signal<NFlowEdge[]>([]);
  readonly edges = this.edgesState.asReadonly();
  private readonly viewportState = signal<NFlowViewport>({ x: 0, y: 0, zoom: 1 });
  readonly viewport = this.viewportState.asReadonly();
  private readonly containerSizeState = signal<NFlowDimensions>({ width: 0, height: 0 });
  readonly containerSize = this.containerSizeState.asReadonly();
  private readonly containerOriginState = signal<NFlowPoint>({ x: 0, y: 0 });
  readonly containerOrigin = this.containerOriginState.asReadonly();

  // Configuration signals synced from <n-flow>
  private readonly shapesState = signal<readonly NFlowShapeDefinition[]>([]);
  /** Symbols of the application, for the nodes of type `shape`. */
  readonly shapes = this.shapesState.asReadonly();
  private readonly minZoomState = signal(0.1);
  readonly minZoom = this.minZoomState.asReadonly();
  private readonly maxZoomState = signal(3);
  readonly maxZoom = this.maxZoomState.asReadonly();
  private readonly snapToGridState = signal(false);
  readonly snapToGrid = this.snapToGridState.asReadonly();
  private readonly snapGridState = signal<readonly [number, number]>([16, 16]);
  readonly snapGrid = this.snapGridState.asReadonly();
  private readonly enableHelperLinesState = signal(true);
  readonly enableHelperLines = this.enableHelperLinesState.asReadonly();
  private readonly helperLineThresholdState = signal(7);
  readonly helperLineThreshold = this.helperLineThresholdState.asReadonly();
  private readonly connectionRadiusState = signal(38);
  readonly connectionRadius = this.connectionRadiusState.asReadonly();
  private readonly connectionLineTypeState = signal<NFlowEdgeType>('bezier');
  readonly connectionLineType = this.connectionLineTypeState.asReadonly();
  private readonly connectionModeState = signal<'strict' | 'loose'>('strict');
  readonly connectionMode = this.connectionModeState.asReadonly();
  private readonly allowSelfConnectionsState = signal(false);
  readonly allowSelfConnections = this.allowSelfConnectionsState.asReadonly();
  private readonly reconnectableEdgesState = signal(true);
  readonly reconnectableEdges = this.reconnectableEdgesState.asReadonly();
  private readonly deleteEdgeOnReconnectDropState = signal(true);
  readonly deleteEdgeOnReconnectDrop = this.deleteEdgeOnReconnectDropState.asReadonly();
  private readonly editableWaypointsState = signal(true);
  readonly editableWaypoints = this.editableWaypointsState.asReadonly();
  private readonly editableLabelsState = signal(true);
  readonly editableLabels = this.editableLabelsState.asReadonly();
  private readonly allowCyclesState = signal(true);
  readonly allowCycles = this.allowCyclesState.asReadonly();
  private readonly approveConnectionState = signal<
    NFlowApproveConnectionFn | undefined
  >(undefined);
  private readonly pendingConnectionsState = signal<
    readonly NFlowPendingConnection[]
  >([]);
  /** Connections that wait for `approveConnection`. */
  readonly pendingConnections = this.pendingConnectionsState.asReadonly();
  private readonly activeEdgePartState = signal<{
    edgeId: string;
    kind: NFlowEdgePart['kind'];
    index: number;
  } | null>(null);
  private readonly editingEdgeLabelState = signal<{
    edgeId: string;
    field: NFlowEdgeLabelField;
  } | null>(null);
  /** Text of an edge that somebody is writing. */
  readonly editingEdgeLabel = this.editingEdgeLabelState.asReadonly();
  private readonly proximityConnectState = signal(false);
  readonly proximityConnect = this.proximityConnectState.asReadonly();
  private readonly proximityRadiusState = signal(130);
  readonly proximityRadius = this.proximityRadiusState.asReadonly();
  private readonly onlyRenderVisibleElementsState = signal(false);
  readonly onlyRenderVisibleElements = this.onlyRenderVisibleElementsState.asReadonly();
  private readonly viewportOverscanState = signal(240);
  readonly viewportOverscan = this.viewportOverscanState.asReadonly();
  private readonly lodEnabledState = signal(false);
  readonly lodEnabled = this.lodEnabledState.asReadonly();
  private readonly lodThresholdsState = signal<NFlowLodThresholds>({
    ...DEFAULT_LOD_THRESHOLDS,
  });
  readonly lodThresholds = this.lodThresholdsState.asReadonly();
  private readonly canvasEdgeLayerState = signal(false);
  readonly canvasEdgeLayer = computed(
    () => this.canvasEdgeLayerState() && !this.exportState(),
  );
  private readonly defaultEdgeOptionsState = signal<NFlowDefaultEdgeOptions>({});
  readonly defaultEdgeOptions = this.defaultEdgeOptionsState.asReadonly();
  private readonly isValidConnectionState = signal<NFlowValidConnectionFn | undefined>(
    undefined,
  );
  readonly isValidConnection = this.isValidConnectionState.asReadonly();
  private readonly interactiveState = signal(true);
  readonly interactive = this.interactiveState.asReadonly();
  private readonly autoConnectState = signal(true);
  readonly autoConnect = this.autoConnectState.asReadonly();
  private readonly autoPanState = signal(true);
  readonly autoPan = this.autoPanState.asReadonly();

  // Runtime interaction state
  // Each node that appears changes these two. A copy for each one of them takes
  // seconds in a graph with thousands, so the map is always the same one.
  private readonly nodeMeasurementsState = signal(
    new Map<string, NFlowDimensions>(),
    { equal: () => false },
  );
  readonly nodeMeasurements: Signal<ReadonlyMap<string, NFlowDimensions>> =
    this.nodeMeasurementsState.asReadonly();
  private readonly handlesState = signal(new Map<string, NFlowHandleBounds>(), {
    equal: () => false,
  });
  readonly handles: Signal<ReadonlyMap<string, NFlowHandleBounds>> =
    this.handlesState.asReadonly();
  private readonly draggingNodeIdsState = signal<ReadonlySet<string>>(new Set());
  readonly draggingNodeIds = this.draggingNodeIdsState.asReadonly();
  private readonly connectionStateState = signal<NFlowConnectionState | null>(null);
  readonly connectionState = this.connectionStateState.asReadonly();
  private readonly helperLinesState = signal<NFlowHelperLine[]>([]);
  readonly helperLines = this.helperLinesState.asReadonly();
  private readonly proximityCandidateState = signal<NFlowProximityCandidate | null>(null);
  readonly proximityCandidate = this.proximityCandidateState.asReadonly();
  private readonly selectionBoxState = signal<NFlowRect | null>(null);
  readonly selectionBox = this.selectionBoxState.asReadonly();
  private readonly hoveredEdgeIdState = signal<string | null>(null);
  readonly hoveredEdgeId = this.hoveredEdgeIdState.asReadonly();
  private readonly isPanningState = signal(false);
  readonly isPanning = this.isPanningState.asReadonly();

  // v0.4.0 Execution Telemetry, Time-Travel Replay & Visual Graph Diff
  private readonly showExecutionTelemetryState = signal(true);
  readonly showExecutionTelemetry = this.showExecutionTelemetryState.asReadonly();
  private readonly executionStateState = signal<NFlowExecutionState>(
    createEmptyExecutionState(),
  );
  readonly executionState = this.executionStateState.asReadonly();
  private readonly activeTraceState = signal<NFlowExecutionTrace | null>(null);
  readonly activeTrace = this.activeTraceState.asReadonly();
  private readonly isReplayingState = signal(false);
  readonly isReplaying = this.isReplayingState.asReadonly();
  private readonly inspectedTargetState = signal<{
    kind: 'node' | 'edge';
    id: string;
  } | null>(null);
  readonly inspectedTarget = this.inspectedTargetState.asReadonly();
  private readonly graphDiffState = signal<NFlowGraphDiff | null>(null);
  readonly graphDiff = this.graphDiffState.asReadonly();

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
  readonly quickAddState = this.quickAddPaletteState.asReadonly();

  private readonly remotePeersState = signal<ReadonlyMap<string, NFlowRemotePeer>>(
    new Map(),
  );
  readonly remotePeers = this.remotePeersState.asReadonly();
  private readonly localPeerState = signal<Omit<NFlowRemotePeer, 'lastSeen'> | null>(null);
  readonly localPeer = this.localPeerState.asReadonly();
  private readonly ariaAnnouncementState = signal('');
  readonly ariaAnnouncement = this.ariaAnnouncementState.asReadonly();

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
  private readonly drawingState = signal<NFlowQuickAddItem | null>(null);
  /** Kind of node that people are going to draw on the canvas, or `null`. */
  readonly drawing = this.drawingState.asReadonly();
  private quickAddHosts = 0;
  private keyboardTargets: KeyboardTarget[] = [];
  private keyboardTargetIndex = -1;
  private edgeFocusNodeId: string | null = null;
  private lastEdgeNudge: {
    key: string;
    edges: NFlowEdge[];
    time: number;
  } | null = null;
  private readonly errorHandler = inject(ErrorHandler, { optional: true });
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.layoutRun()?.abort();
    });
  }
  private lastNudge: { key: string; nodes: NFlowNode[]; time: number } | null =
    null;

  // v0.6.0 Reusable Subflow Library
  private readonly savedSubflowsState = signal<NFlowSubflowDefinition[]>([]);
  readonly savedSubflows = this.savedSubflowsState.asReadonly();
  private subflowCounter = 0;
  private subflowInstanceCounts = new Map<string, number>();

  // v0.7.0 Triggers, Field Mapping, Retries & Deduplication
  private readonly deduplicationLogState = signal<NFlowDeduplicationRecord[]>([]);
  readonly deduplicationLog = this.deduplicationLogState.asReadonly();
  private readonly dedupStore = createInMemoryDeduplicationStore();
  private integrationRunCounter = 0;

  // v0.8.0 Versioned Executable Code Modules & Fixture Tests
  private readonly codeModulesState = signal<NFlowCodeModuleVersion[]>([]);
  readonly codeModules = this.codeModulesState.asReadonly();
  private readonly codeTestResultsState = signal<Record<string, NFlowCodeTestSuiteResult>>(
    {},
  );
  readonly codeTestResults = this.codeTestResultsState.asReadonly();
  private readonly codeRegistry = createCodeModuleRegistry();
  private codeNodeCounter = 0;

  /** What `drawForExport()` draws. Without ids, it is everything. */
  private readonly exportState = signal<{
    readonly nodeIds: ReadonlySet<string> | null;
  } | null>(null);
  private lastExport: Promise<unknown> = Promise.resolve();

  // Transactional Undo/Redo & Clipboard state
  private readonly past = signal<NFlowHistoryEntry[]>([]);
  private readonly future = signal<NFlowHistoryEntry[]>([]);
  private readonly clipboard = signal<NFlowClipboardEntry | null>(null);
  private pasteCounter = 0;
  private lastForeignText: string | null = null;
  private gesture: {
    entry: NFlowHistoryEntry;
    future: NFlowHistoryEntry[];
    cancelled: () => void;
  } | null = null;
  private lastEdit: {
    key: string;
    nodes: NFlowNode[];
    edges: NFlowEdge[];
    time: number;
  } | null = null;
  private lastDataEdit: {
    nodeId: string;
    nodes: NFlowNode[];
    time: number;
  } | null = null;
  private traceCounter = 0;

  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
  readonly hasClipboard = computed(
    () => (this.clipboard()?.graph.nodes.length ?? 0) > 0,
  );

  // Commands and context menu
  private readonly commandChanges = signal<readonly NFlowCommandChange[]>([]);
  /** Actions that run from a key or from the context menu, with the changes of the application. */
  readonly commands = computed<readonly NFlowCommand[]>(() =>
    applyCommandChanges(
      [
        ...createFlowCommands(this.t).map((command) =>
          // The menu has the list of layouts in its place.
          command.id === 'auto-layout' && this.layouts().length > 0
            ? { ...command, menu: [] }
            : command,
        ),
        ...this.layoutCommands(),
        ...this.layerCommands(),
      ],
      this.commandChanges(),
    ),
  );
  private readonly layoutChoices = signal<readonly NFlowLayoutChoice[]>([]);
  /** Layouts that people can choose in the controls and in the context menu. */
  readonly layouts = this.layoutChoices.asReadonly();
  private readonly layoutRun = signal<AbortController | null>(null);
  /** Whether a layout is working. */
  readonly isArranging = computed(() => this.layoutRun() !== null);
  private readonly contextMenuHosts = signal(0);
  private readonly contextMenu = signal<NFlowContextMenuState | null>(null);
  /** The open context menu, or `null`. */
  readonly contextMenuState = this.contextMenu.asReadonly();
  /** @internal Whether there is a component that shows the context menu. */
  readonly hasContextMenu = computed(() => this.contextMenuHosts() > 0);

  // Search
  private readonly searchHosts = signal(0);
  private readonly searchOpenState = signal(false);
  private readonly searchQueryState = signal('');
  private readonly currentMatchState = signal<NFlowSearchMatch | null>(null);
  private readonly searchTextState = signal<
    ((node: NFlowNode) => string) | undefined
  >(undefined);
  /** @internal Whether there is a component that shows the search. */
  readonly hasSearch = computed(() => this.searchHosts() > 0);
  /** Whether the search is open. */
  readonly searchOpen = this.searchOpenState.asReadonly();
  readonly searchQuery = this.searchQueryState.asReadonly();
  /** What the search has found, in reading order. */
  readonly searchMatches = computed<readonly NFlowSearchMatch[]>(() =>
    this.searchQuery()
      ? searchFlow(this.nodes(), this.shownEdges(), this.searchQuery(), {
          absolutePositions: this.absolutePositions(),
          // The search opens the groups that are collapsed.
          hiddenNodeIds: getEffectiveHiddenNodeIds(this.nodes(), {
            layers: this.layers(),
            ignoreCollapsed: true,
          }),
          getNodeText: this.searchTextState(),
        })
      : [],
  );
  /** The match that people are on, or `null`. */
  readonly currentMatch = computed(() => {
    const current = this.currentMatchState();
    return (
      (current &&
        this.searchMatches().find(
          ({ kind, id }) => kind === current.kind && id === current.id,
        )) ??
      null
    );
  });
  /** @internal */
  readonly matchedNodeIds = computed<ReadonlySet<string>>(() => this.matchedIds('node'));
  /** @internal */
  readonly matchedEdgeIds = computed<ReadonlySet<string>>(() => this.matchedIds('edge'));

  private matchedIds(wanted: 'node' | 'edge'): ReadonlySet<string> {
    const matches = this.searchMatches();
    return matches.length === 0
      ? NO_IDS
      : new Set(matches.filter(({ kind }) => kind === wanted).map(({ id }) => id));
  }

  // External host sync hooks wired by <n-flow>
  private onNodesCommit?: (nodes: NFlowNode[]) => void;
  private onEdgesCommit?: (edges: NFlowEdge[]) => void;
  private onLayersCommit?: (layers: NFlowLayer[]) => void;
  private onViewportCommit?: (viewport: NFlowViewport) => void;
  private onMeasure?: () => void;
  private onDraw?: () => Promise<HTMLElement>;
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

  private readonly layersState = signal<readonly NFlowLayer[]>([]);
  /** Layers of the canvas, from the back to the front. */
  readonly layers = this.layersState.asReadonly();
  private readonly activeLayerId = signal<string | null>(null);
  /** Layer of the new nodes. It is `null` when they go in none. */
  readonly activeLayer = computed(
    () =>
      this.layers().find(
        (layer) =>
          layer.id === this.activeLayerId() &&
          layer.visible !== false &&
          !layer.locked,
      ) ?? null,
  );
  /** Layer of each node that is in one, also through its group. */
  readonly nodeLayers = computed(() =>
    resolveNodeLayers(this.nodes(), this.layers()),
  );
  private readonly lockedNodeIds = computed<ReadonlySet<string>>(() =>
    this.layers().some((layer) => layer.locked)
      ? new Set(
          [...this.nodeLayers()]
            .filter(([, layer]) => layer.locked)
            .map(([id]) => id),
        )
      : NO_IDS,
  );
  /** Edges without the ones of hidden layers. */
  private readonly shownEdges = computed(() => {
    const layers = this.layers();
    const edges = this.edges();
    return layers.some((layer) => layer.visible === false)
      ? edges.filter(
          (edge) =>
            getEdgeLayer(edge, this.nodeLayers(), layers)?.visible !== false,
        )
      : edges;
  });
  private readonly laneNodes = computed(
    () => this.nodes().filter((node) => node.lanes),
    { equal: (a, b) => a.length === 0 && b.length === 0 },
  );
  /** Lane under the node that people drag, which is the one that it goes into. */
  readonly dropLane = computed(
    () => {
      const [id] = this.draggingNodeIds();
      const node =
        id !== undefined && this.laneNodes().length > 0
          ? this.nodesById().get(id)
          : undefined;
      const parent = node?.parentId ? this.nodesById().get(node.parentId) : null;
      if (!node || node.lanes || (parent && !parent.lanes)) {
        return null;
      }
      const positions = this.absolutePositions();
      const { x, y } = positions.get(node.id) ?? node.position;
      const size = this.getEffectiveNodeDimensions(node, this.nodeMeasurements());
      const center = { x: x + size.width / 2, y: y + size.height / 2 };
      const target = findLanesAt(
        center,
        this.laneNodes(),
        positions,
        this.effectiveHiddenNodeIds(),
      );
      if (!target) {
        return null;
      }
      const from = positions.get(target.id) ?? target.position;
      const { lane, phase } = getLaneAt(target, {
        x: center.x - from.x,
        y: center.y - from.y,
      });
      return { nodeId: target.id, laneId: lane?.id, phaseId: phase?.id };
    },
    {
      equal: (a, b) =>
        a?.nodeId === b?.nodeId &&
        a?.laneId === b?.laneId &&
        a?.phaseId === b?.phaseId,
    },
  );

  readonly effectiveHiddenNodeIds = computed(() =>
    getEffectiveHiddenNodeIds(this.nodes(), { layers: this.layers() }),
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

  readonly visibleFlowRect = computed(() => {
    const size = this.containerSize();
    return getVisibleFlowRect(
      this.viewport(),
      // On a server and in the first frame there is no size. It is better to
      // guess one than to draw every node and take most of them away.
      size.width > 0 && size.height > 0 ? size : { width: 1280, height: 800 },
      this.viewportOverscan(),
    );
  });

  readonly lodLevel = computed<NFlowLodLevel>(() =>
    this.lodEnabled() && !this.exportState()
      ? resolveLodLevel(this.viewport().zoom, this.lodThresholds())
      : 'full',
  );

  /** Node of the current connection, whose handle has the pointer. */
  private readonly connectingNodeId = computed(
    () => this.connectionState()?.fromNodeId ?? null,
  );

  readonly renderedNodeIdSet = computed<ReadonlySet<string> | null>(() =>
    this.exportState() ? null : this.nodeIdsInView(),
  );

  private readonly nodeIdsInView = computed<ReadonlySet<string> | null>(() => {
    if (!this.onlyRenderVisibleElements()) {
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
    const idSet = this.nodeIdsInView();
    const allVisible = this.visibleNodes();
    const exported = this.exportState();
    if (exported) {
      const { nodeIds } = exported;
      // The ones in view stay, because they would lose what people write in them.
      return allVisible
        .filter(({ id }) => !nodeIds || nodeIds.has(id) || (idSet?.has(id) ?? true))
        .map((node) => (node.selected ? { ...node, selected: false } : node));
    }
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

  private readonly handlesByNode = computed(() => {
    const byNode = new Map<string, NFlowHandleBounds[]>();
    for (const handle of this.handles().values()) {
      const list = byNode.get(handle.nodeId);
      if (list) {
        list.push(handle);
      } else {
        byNode.set(handle.nodeId, [handle]);
      }
    }
    return byNode;
  });

  private readonly edgeRouter = new NFlowEdgeRouter(this.instanceId);

  readonly resolvedEdgesAndMarkers = computed(() => {
    const measured = this.nodeMeasurements();
    const renderedIds = this.renderedNodeIdSet();
    const diff = this.graphDiff()?.edges;
    const exported = this.exportState();
    return this.edgeRouter.route({
      edges: exported
        ? this.shownEdges()
            .filter(
              ({ source, target }) =>
                !exported.nodeIds ||
                (exported.nodeIds.has(source) && exported.nodeIds.has(target)),
            )
            .map((edge) => (edge.selected ? { ...edge, selected: false } : edge))
        : this.shownEdges(),
      nodesById: this.nodesById(),
      visibleNodes: this.visibleNodes(),
      positions: this.absolutePositions(),
      hiddenIds: this.effectiveHiddenNodeIds(),
      dimensionsOf: (node) => this.getEffectiveNodeDimensions(node, measured),
      handlesByNode: this.handlesByNode(),
      renderedIds,
      viewRect: renderedIds ? this.visibleFlowRect() : null,
      defaults: this.defaultEdgeOptions(),
      shapes: this.shapes(),
      hoveredId: exported ? null : this.hoveredEdgeId(),
      reconnectingId: this.reconnectingEdgeId(),
      telemetry: this.executionState().edgeTelemetry,
      diffStatusOf: (edgeId) => diff?.[edgeId]?.status,
    });
  });

  /** The pointer does not change it, so the lines are not calculated again. */
  private readonly reconnectingEdgeId = computed(
    () => this.connectionState()?.reconnectingEdgeId,
  );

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
      totalEdges: this.shownEdges().filter((e) => !e.hidden).length,
      renderedEdges: this.resolvedEdges().length,
      lodLevel: this.lodLevel(),
      edgeRenderer: this.canvasEdgeLayer() ? 'canvas' : 'svg',
    };
  });

  readonly resolvedMarkers = computed(
    () => this.resolvedEdgesAndMarkers().markers,
  );

  /** What people can move in each selected edge, from its start to its end. */
  readonly edgeParts = computed<ReadonlyMap<string, readonly NFlowEdgePart[]>>(
    () => {
      const parts = new Map<string, readonly NFlowEdgePart[]>();
      if (this.interactive()) {
        for (const item of this.resolvedEdges()) {
          if (item.selected) {
            parts.set(
              item.edge.id,
              getEdgeParts(item, this.editableWaypoints(), this.editableLabels()),
            );
          }
        }
      }
      return parts;
    },
  );

  /** The part of the selected edge that the arrow keys move. */
  readonly activeEdgePart = computed<
    (NFlowEdgePart & { readonly edgeId: string }) | null
  >(() => {
    const active = this.activeEdgePartState();
    const part =
      active &&
      this.edgeParts()
        .get(active.edgeId)
        ?.find((p) => p.kind === active.kind && p.index === active.index);
    return part ? { ...part, edgeId: active.edgeId } : null;
  });

  /** Lines of the connections that wait for `approveConnection`. */
  readonly resolvedPendingLines = computed(() =>
    this.pendingConnections().flatMap(({ connection }) => {
      const source = this.getConnectionEnd(connection, 'source');
      const target = this.getConnectionEnd(connection, 'target');
      return source && target
        ? [
            getEdgePath(this.connectionLineType(), {
              sourceX: source.point.x,
              sourceY: source.point.y,
              sourcePosition: source.position,
              targetX: target.point.x,
              targetY: target.point.y,
              targetPosition: target.position,
            }).path,
          ]
        : [];
    }),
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

  /** @internal Reads again where the canvas is, which changes when the page scrolls. */
  measureContainer(): void {
    this.onMeasure?.();
  }

  /** @internal */
  bindHostCallbacks(callbacks: {
    onMeasure?: () => void;
    onDraw?: () => Promise<HTMLElement>;
    onNodesCommit?: (nodes: NFlowNode[]) => void;
    onEdgesCommit?: (edges: NFlowEdge[]) => void;
    onLayersCommit?: (layers: NFlowLayer[]) => void;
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
    this.onMeasure = callbacks.onMeasure;
    this.onDraw = callbacks.onDraw;
    this.onNodesCommit = callbacks.onNodesCommit;
    this.onEdgesCommit = callbacks.onEdgesCommit;
    this.onLayersCommit = callbacks.onLayersCommit;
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
      editableLabels: this.editableLabelsState,
      allowCycles: this.allowCyclesState,
      approveConnection: this.approveConnectionState,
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
      shapes: this.shapesState,
    };
    for (const key of Object.keys(config) as (keyof NFlowStoreConfig)[]) {
      if (!(key in states)) continue;
      const value = config[key];
      // `undefined` takes away a function; for every other option it means
      // "leave it as it is".
      if (
        value === undefined &&
        key !== 'isValidConnection' &&
        key !== 'approveConnection'
      ) {
        continue;
      }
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

  /** @internal */
  syncExternalLayers(layers: readonly NFlowLayer[]): void {
    if (this.layers() !== layers) {
      this.layersState.set(layers);
      this.leaveUnreachable();
    }
  }

  private takeSnapshot(): NFlowHistoryEntry {
    return {
      ...cloneGraphState(this.nodes(), this.edges()),
      layers: this.layers(),
    };
  }

  private restoreSnapshot(entry: NFlowHistoryEntry): void {
    this.setNodes(entry.nodes);
    this.setEdges(entry.edges);
    const before = entry.layers ?? [];
    const now = new Map(this.layers().map((layer) => [layer.id, layer]));
    const isSame =
      before.length === now.size &&
      before.every(
        (layer, index) =>
          this.layers()[index].id === layer.id &&
          this.layers()[index].label === layer.label,
      );
    if (!isSame) {
      // To show or to lock a layer is not a step to undo.
      this.setLayers(
        before.map((layer) => {
          const { visible, locked } = now.get(layer.id) ?? layer;
          return { ...layer, visible, locked };
        }),
      );
    }
  }

  // Transactional Undo / Redo
  recordHistorySnapshot(): void {
    const snapshot = this.takeSnapshot();
    this.past.update((stack) => {
      const next = [...stack, snapshot];
      return next.length > MAX_HISTORY_ENTRIES
        ? next.slice(next.length - MAX_HISTORY_ENTRIES)
        : next;
    });
    this.future.set([]);
  }

  /**
   * @internal Starts a drag, which is one step to undo. `cancelled` runs if
   * Escape stops it.
   */
  startGesture(cancelled: () => void): void {
    this.cancelLayout();
    const future = this.future();
    this.recordHistorySnapshot();
    const past = this.past();
    this.gesture = { entry: past[past.length - 1], future, cancelled };
  }

  /** @internal */
  endGesture(): void {
    this.gesture = null;
  }

  /** Cancels the drag in course and puts everything back where it was. Returns whether there was one. */
  cancelGesture(): boolean {
    const gesture = this.gesture;
    if (!gesture) {
      return false;
    }
    this.gesture = null;
    const nodes = new Map(gesture.entry.nodes.map((n) => [n.id, n]));
    const edges = new Map(gesture.entry.edges.map((e) => [e.id, e]));
    // What changed for another reason, such as the status of a run, stays.
    this.setNodes(
      this.nodes().map((node) => {
        const before = nodes.get(node.id);
        if (!before) {
          return node;
        }
        const { position, width, height } = before;
        if (width && height) {
          this.updateNodeDimensions(node.id, { width, height });
        }
        return {
          ...node,
          position,
          width,
          height,
          ...(before.lanes ? { lanes: before.lanes } : {}),
        };
      }),
    );
    this.setEdges(
      this.edges().map((edge) => {
        const before = edges.get(edge.id);
        return before
          ? {
              ...edge,
              waypoints: before.waypoints,
              labelPosition: before.labelPosition,
            }
          : edge;
      }),
    );
    this.past.update((stack) => stack.filter((e) => e !== gesture.entry));
    if (this.future().length === 0) {
      this.future.set(gesture.future);
    }
    this.proximityCandidateState.set(null);
    this.clearHelperLines();
    gesture.cancelled();
    this.announce(this.t.dragCancelled);
    return true;
  }

  undo(): boolean {
    const stack = this.past();
    if (stack.length === 0) {
      return false;
    }
    this.cancelLayout();
    const previous = stack[stack.length - 1];
    const current = this.takeSnapshot();
    this.past.set(stack.slice(0, -1));
    this.future.update((f) => [...f, current]);
    this.helperLinesState.set([]);
    this.proximityCandidateState.set(null);
    this.restoreSnapshot(previous);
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
    const current = this.takeSnapshot();
    this.future.set(stack.slice(0, -1));
    this.past.update((p) => [...p, current]);
    this.helperLinesState.set([]);
    this.proximityCandidateState.set(null);
    this.restoreSnapshot(nextEntry);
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
  toggleGroupCollapse(
    groupId: string,
    options: { history?: boolean } = {},
  ): void {
    const group = this.nodesById().get(groupId);
    if (!group) {
      return;
    }
    if (options.history ?? true) {
      this.recordHistorySnapshot();
    }
    const collapsing = !group.collapsed;

    if (collapsing) {
      const expandedSize = getNodeDimensions(group, this.nodeMeasurements());
      this.setNodes(
        this.nodes().map((n) =>
          n.id === groupId
            ? {
                ...n,
                collapsed: true,
                expandedSize,
                width: COLLAPSED_GROUP_SIZE.width,
                height: COLLAPSED_GROUP_SIZE.height,
              }
            : n,
        ),
      );
      this.updateNodeDimensions(groupId, COLLAPSED_GROUP_SIZE);
    } else {
      const { expandedSize, width, height, ...open } = group;
      // A group that was closed from the start can have its own size.
      const ownSize =
        width && height && height !== COLLAPSED_GROUP_SIZE.height
          ? { width, height }
          : { width: 380, height: 260 };
      const restored = expandedSize ?? ownSize;
      this.setNodes(
        this.nodes().map((n) =>
          n.id === groupId ? { ...open, ...restored, collapsed: false } : n,
        ),
      );
      this.updateNodeDimensions(groupId, restored);
    }
  }

  /** @internal Whether a node can go in a new group: it is in none, or only in lanes. */
  canGroupNode(node: NFlowNode): boolean {
    const parent = node.parentId ? this.nodesById().get(node.parentId) : null;
    return node.type !== 'group' && !node.lanes && (!parent || !!parent.lanes);
  }

  groupSelectedNodes(options: { label?: string; id?: string } = {}): NFlowNode | null {
    if (!this.interactive()) {
      return null;
    }
    const candidates = this.selectedNodes().filter((n) => this.canGroupNode(n));
    if (candidates.length === 0) {
      return null;
    }
    // A group of nodes of the same lanes stays inside them.
    const [{ parentId }] = candidates;
    const parent = candidates.every((n) => n.parentId === parentId)
      ? parentId
      : undefined;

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

    const origin = (parent && absMap.get(parent)) || { x: 0, y: 0 };
    const groupNode: NFlowNode = {
      id: groupId,
      type: 'group',
      parentId: parent,
      position: { x: bounds.x - origin.x, y: bounds.y - origin.y },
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
    const parent = group.parentId ? this.nodesById().get(group.parentId) : null;
    const inGroup = !!parent && !parent.lanes;

    const nextNodes = this.nodes()
      .filter((n) => n.id !== groupId)
      .map((node) => {
        if (node.parentId !== groupId) {
          return node;
        }
        return {
          ...node,
          parentId: group.parentId,
          // Inside another group, the nodes keep their limits.
          extent: inGroup ? node.extent : null,
          expandParent: inGroup ? node.expandParent : undefined,
          position: {
            x: Math.round(group.position.x + node.position.x),
            y: Math.round(group.position.y + node.position.y),
          },
        };
      });

    this.setNodes(nextNodes);
    this.setEdges(
      this.edges().filter((e) => e.source !== groupId && e.target !== groupId),
    );
    this.emitSelection();
  }

  // Editable Edge Waypoints
  /** Adds a point to an edge. Without an index, it goes between the ones that it has next to it. */
  addEdgeWaypoint(
    edgeId: string,
    point: NFlowPoint,
    insertIndex?: number,
  ): void {
    const shown = this.findResolvedEdge(edgeId);
    if (
      !this.interactive() ||
      !this.editableWaypoints() ||
      (shown && this.isLocked(shown.edge))
    ) {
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
      const path = this.findResolvedEdge(edgeId)?.path;
      const placeOf = (pt: NFlowPoint) =>
        path ? getClosestPathPosition(path, pt) : 0;
      const place = placeOf(point);
      const next = current.findIndex((pt) => placeOf(pt) > place);
      current.splice(next < 0 ? current.length : next, 0, cleanPt);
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

  /**
   * Moves a horizontal part of an orthogonal edge up or down, or a vertical one
   * to the sides. The parts next to it follow, and the new route stays in the
   * waypoints. As with `moveEdgeWaypoint()`, call `recordHistorySnapshot()`
   * before it to make it a step to undo.
   *
   * @param index Position of the part in the line, from 0.
   * @param route Corners of the line before the move, if several calls are one drag.
   */
  moveEdgeSegment(
    edgeId: string,
    index: number,
    delta: number,
    route?: readonly NFlowPoint[],
  ): void {
    const item = this.findResolvedEdge(edgeId);
    const points = route ?? item?.points;
    if (
      !item ||
      !points?.[index + 1] ||
      !isOrthogonalEdgeType(item.type)
    ) {
      return;
    }
    const axis = isHorizontalSegment(points, index) ? 'y' : 'x';
    const start = points[index][axis];
    const grid = this.snapToGrid() ? this.snapGrid()[axis === 'x' ? 0 : 1] : 1;
    const end = Math.round((start + delta) / grid) * grid;
    this.patchEdge(edgeId, {
      waypoints: moveRouteSegment(points, index, end - start),
    });
  }

  /** Puts the label of an edge at a place of its line, from 0 (source) to 1 (target). */
  moveEdgeLabel(edgeId: string, position: number): void {
    this.patchEdge(edgeId, {
      labelPosition:
        Math.round(Math.min(1, Math.max(0, position)) * 1000) / 1000,
    });
  }

  /** Goes to the next part of the selected edge. Returns `null` after the last one. */
  focusNextEdgePart(reverse = false): NFlowEdgePart | null {
    const edge = this.selectedEdges()[0];
    if (!edge || this.selectedEdges().length > 1 || this.selectedNodes().length > 0) {
      return null;
    }
    const parts = this.edgeParts().get(edge.id) ?? [];
    const active = this.activeEdgePart();
    const index = active
      ? parts.findIndex((p) => p.kind === active.kind && p.index === active.index)
      : reverse
        ? parts.length
        : -1;
    const part = parts[index + (reverse ? -1 : 1)];
    if (!part) {
      this.activeEdgePartState.set(null);
      return null;
    }
    this.activateEdgePart(edge.id, part);
    return part;
  }

  /** Makes a part of an edge the one that the arrow keys move, and says it. */
  activateEdgePart(edgeId: string, part: NFlowEdgePart): void {
    this.activeEdgePartState.set({ edgeId, kind: part.kind, index: part.index });
    const parts = this.edgeParts().get(edgeId) ?? [];
    const edge = this.edges().find((e) => e.id === edgeId);
    const index = parts.findIndex(
      (p) => p.kind === part.kind && p.index === part.index,
    );
    const name =
      part.kind === 'segment'
        ? this.t.edgeParts[part.horizontal ? 'horizontal' : 'vertical']
        : part.kind === 'point' || part.kind === 'gap'
          ? this.t.edgeParts[part.kind]
          : this.t.edgeParts.text(edge?.[part.kind] ?? '');
    this.announce(this.t.edgePart(name, index + 1, parts.length));
  }

  /** Leaves the part of the edge that the arrow keys move. Returns whether there was one. */
  clearActiveEdgePart(): boolean {
    const active = this.activeEdgePart() !== null;
    this.activeEdgePartState.set(null);
    return active;
  }

  /** Moves the active part of the edge. Returns whether there is one. */
  moveActiveEdgePart(dx: number, dy: number): boolean {
    const part = this.activeEdgePart();
    const item = part && this.findResolvedEdge(part.edgeId);
    if (!part || !item) {
      return false;
    }
    const { edgeId, kind, index } = part;
    if (kind === 'startLabel' || kind === 'endLabel') {
      return true;
    }
    if (kind === 'label') {
      const place =
        item.edge.labelPosition ?? getClosestPathPosition(item.path, part);
      const [back, forward] = [-1, 1].map((sign) => {
        const at = Math.min(1, Math.max(0, place + sign * LABEL_STEP));
        const point = getPointOnPath(item.path, at);
        return { at, way: (point.x - part.x) * dx + (point.y - part.y) * dy };
      });
      const next = forward.way >= back.way ? forward : back;
      if (next.way > 0) {
        this.recordEdgeNudge(part);
        this.moveEdgeLabel(edgeId, next.at);
        this.finishEdgeNudge(part);
      }
      return true;
    }
    const delta = part.horizontal ? dy : dx;
    if (kind === 'segment' && delta === 0) {
      return true;
    }
    this.recordEdgeNudge(part);
    if (kind === 'segment') {
      this.moveEdgeSegment(edgeId, index, delta);
    } else if (kind === 'gap') {
      this.insertEdgeWaypoint(edgeId, index, { x: part.x + dx, y: part.y + dy });
    } else {
      this.moveEdgeWaypoint(edgeId, index, { x: part.x + dx, y: part.y + dy });
    }
    // What was a line or a gap has a point now.
    const target =
      kind === 'segment'
        ? {
            x: part.x + (part.horizontal ? 0 : dx),
            y: part.y + (part.horizontal ? dy : 0),
          }
        : { x: part.x + dx, y: part.y + dy };
    const moved = closestPart(this.edgeParts().get(edgeId) ?? [], target);
    if (moved) {
      this.activeEdgePartState.set({ edgeId, ...moved });
      this.finishEdgeNudge({ ...moved, edgeId });
    }
    this.announce(
      this.t.movedBy(
        this.t.edgeParts.point,
        kind === 'segment' && part.horizontal ? 0 : dx,
        kind === 'segment' && !part.horizontal ? 0 : dy,
      ),
    );
    return true;
  }

  /** Deletes the active part of the edge. Returns whether there is one. */
  removeActiveEdgePart(): boolean {
    const part = this.activeEdgePart();
    if (!part) {
      return false;
    }
    if (part.kind === 'point') {
      this.removeEdgeWaypoint(part.edgeId, part.index);
      this.activeEdgePartState.set(null);
      this.announce(this.t.edgePartRemoved);
    } else if (part.kind === 'segment' || part.kind === 'gap') {
      this.announce(this.t.edgePartFixed);
    } else {
      this.setEdgeLabel(part.edgeId, '', part.kind);
      this.activeEdgePartState.set(null);
    }
    return true;
  }

  /** Opens the field to write a text of an edge. */
  startEdgeLabelEdit(edgeId: string, field: NFlowEdgeLabelField = 'label'): boolean {
    const shown = this.findResolvedEdge(edgeId);
    if (
      !this.interactive() ||
      !this.editableLabels() ||
      !shown ||
      this.isLocked(shown.edge)
    ) {
      return false;
    }
    if (!this.edges().find((e) => e.id === edgeId)?.selected) {
      this.selectEdge(edgeId);
    }
    this.editingEdgeLabelState.set({ edgeId, field });
    return true;
  }

  /** Closes the field of a text of an edge, and saves it unless `text` is `null`. */
  finishEdgeLabelEdit(text: string | null): void {
    const editing = this.editingEdgeLabel();
    this.editingEdgeLabelState.set(null);
    if (editing && text !== null) {
      this.setEdgeLabel(editing.edgeId, text, editing.field);
    }
  }

  /** Changes a text of an edge, as a step to undo. An empty text takes it away. */
  setEdgeLabel(
    edgeId: string,
    text: string,
    field: NFlowEdgeLabelField = 'label',
  ): void {
    const edge = this.edges().find((e) => e.id === edgeId);
    const value = text.trim() || undefined;
    if (!this.interactive() || !edge || (edge[field] || undefined) === value) {
      return;
    }
    this.recordHistorySnapshot();
    this.patchEdge(edgeId, { [field]: value });
    this.announce(value ? this.t.edgeText(value) : this.t.edgeTextRemoved);
  }

  private patchEdge(edgeId: string, changes: Partial<NFlowEdge>): void {
    this.setEdges(
      this.edges().map((edge) =>
        edge.id === edgeId ? { ...edge, ...changes } : edge,
      ),
    );
  }

  /** @internal Puts a new point where a drag starts. */
  insertEdgeWaypoint(
    edgeId: string,
    index: number,
    point: NFlowPoint,
  ): void {
    const waypoints = [
      ...(this.edges().find((e) => e.id === edgeId)?.waypoints ?? []),
    ];
    waypoints.splice(index, 0, point);
    this.patchEdge(edgeId, { waypoints });
    this.moveEdgeWaypoint(edgeId, index, point);
  }

  /** Holding an arrow key is one step to undo. */
  private recordEdgeNudge(part: { edgeId: string } & NFlowEdgePart): void {
    const last = this.lastEdgeNudge;
    if (
      !last ||
      last.edges !== this.edges() ||
      last.key !== partKey(part) ||
      Date.now() - last.time > NUDGE_STEP_MS
    ) {
      this.recordHistorySnapshot();
    }
  }

  private finishEdgeNudge(part: { edgeId: string } & NFlowEdgePart): void {
    this.lastEdgeNudge = {
      key: partKey(part),
      edges: this.edges(),
      time: Date.now(),
    };
  }

  private findResolvedEdge(edgeId: string): NFlowResolvedEdge | undefined {
    return this.resolvedEdges().find((item) => item.edge.id === edgeId);
  }

  // Clipboard: Copy / Paste / Duplicate

  /**
   * Copies the selected nodes, with the content of the groups and the edges
   * between them. They also go to the system clipboard, so other canvases can
   * paste them. Returns how many nodes there are.
   *
   * With the `clipboardData` of a `copy` or `cut` event, the browser does not
   * need any permission.
   */
  copySelected(data?: DataTransfer | null): number {
    if (this.selectedNodes().length === 0) {
      return 0;
    }
    const nodes = withDescendants(
      this.selectedNodes().map((n) => n.id),
      this.nodes(),
    );
    const ids = new Set(nodes.map((n) => n.id));
    const edges = this.edges().filter(
      (e) => ids.has(e.source) && ids.has(e.target),
    );
    const graph = cloneGraphState(nodes, edges);
    const positions = this.absolutePositions();
    const loose: NFlowHistoryEntry = {
      edges: graph.edges,
      nodes: graph.nodes.map((node) => {
        if (!node.parentId || ids.has(node.parentId)) {
          return node;
        }
        const { parentId, extent, expandParent, ...rest } = node;
        return { ...rest, position: { ...positions.get(node.id)! } };
      }),
    };
    let text: string | null = null;
    try {
      text = serializeFlowFragment(loose);
    } catch {
      // Data that is not JSON, such as a cycle, stays in this canvas.
    }
    const entry: NFlowClipboardEntry = { graph, loose, text, shared: false };
    if (text !== null) {
      if (data) {
        data.setData('text/plain', text);
        entry.shared = true;
      } else {
        writeClipboardText(text).then((written) => (entry.shared = written));
      }
    }
    this.clipboard.set(entry);
    this.pasteCounter = 0;
    this.announce(this.t.copiedNodes(nodes.length));
    return nodes.length;
  }

  /** Copies the selected nodes and deletes them. Returns how many it copied. */
  cutSelected(data?: DataTransfer | null): number {
    if (!this.interactive()) {
      return 0;
    }
    const count = this.copySelected(data);
    if (count > 0) {
      this.deleteSelected();
    }
    return count;
  }

  /**
   * Pastes nodes from the system clipboard, which can come from another canvas
   * or another window. If the browser does not let it read the clipboard, it
   * pastes the last nodes copied in this canvas. Resolves to the new nodes.
   */
  async paste(options: NFlowPasteOptions = {}): Promise<NFlowNode[]> {
    const text = options.data
      ? options.data.getData('text/plain')
      : await readClipboardText();
    return this.pasteText(text, options);
  }

  /** @internal Pastes from a text of the clipboard, or `null` if it cannot be read. */
  pasteText(
    text: string | null,
    { position, offset = 40 }: NFlowPasteOptions = {},
  ): NFlowNode[] {
    if (!this.interactive()) {
      return [];
    }
    const own = this.clipboard();
    let source: NFlowHistoryEntry | null = null;
    if (text !== null && text !== own?.text) {
      source = parseFlowFragment(text);
      if (!source && own?.shared) {
        // People have copied something else after the nodes.
        return [];
      }
    }
    if (source && text !== this.lastForeignText) {
      this.lastForeignText = text;
      this.pasteCounter = 0;
    }
    if (!source && own) {
      const hasGroups = own.graph.nodes.every(
        (node) =>
          !node.parentId ||
          this.nodesById().has(node.parentId) ||
          own.graph.nodes.some((other) => other.id === node.parentId),
      );
      source = hasGroups && !position ? own.graph : own.loose;
    }
    if (!source || source.nodes.length === 0) {
      return [];
    }

    let shift: NFlowPoint;
    const roots = source.nodes.filter((n) => !n.parentId);
    if (position && roots.length > 0) {
      shift = {
        x: Math.round(position.x - Math.min(...roots.map((n) => n.position.x))),
        y: Math.round(position.y - Math.min(...roots.map((n) => n.position.y))),
      };
    } else {
      this.pasteCounter += 1;
      shift = { x: offset * this.pasteCounter, y: offset * this.pasteCounter };
    }
    const copies = this.insertCopy(source.nodes, source.edges, shift);
    this.announce(this.t.pastedNodes(copies.length));
    return copies;
  }

  /** Copies the selected nodes next to them, with the content of the groups. */
  duplicateSelected(offset: NFlowPoint = { x: 40, y: 40 }): NFlowNode[] {
    if (!this.interactive() || this.selectedNodes().length === 0) {
      return [];
    }
    return this.insertCopy(
      withDescendants(
        this.selectedNodes().map((n) => n.id),
        this.nodes(),
      ),
      this.edges(),
      offset,
    );
  }

  /** Adds a copy of these nodes and of the edges between them, and selects it. */
  private insertCopy(
    nodes: readonly NFlowNode[],
    edges: readonly NFlowEdge[],
    offset: NFlowPoint,
  ): NFlowNode[] {
    this.recordHistorySnapshot();
    const cloned = cloneSubgraph(nodes, edges, {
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
    const ids = new Set(cloned.nodes.map((n) => n.id));
    this.setNodes(
      settleInLanes(
        [...clearedNodes, ...cloned.nodes],
        ids,
        this.nodeMeasurements(),
        this.effectiveHiddenNodeIds(),
      ),
    );
    this.setEdges([...clearedEdges, ...cloned.edges]);
    this.emitSelection();
    return this.nodes().filter((n) => ids.has(n.id));
  }

  duplicateNode(
    nodeId: string,
    offset: NFlowPoint = { x: 40, y: 40 },
  ): NFlowNode | null {
    if (!this.nodesById().has(nodeId) || !this.interactive()) {
      return null;
    }
    const copies = this.insertCopy(
      withDescendants([nodeId], this.nodes()),
      this.edges(),
      offset,
    );
    return copies.find((n) => n.selected) ?? null;
  }

  deleteNode(nodeId: string): void {
    if (!this.interactive() || !this.nodesById().has(nodeId)) {
      return;
    }
    this.recordHistorySnapshot();
    const content = getNodeDescendants(nodeId, this.nodes());
    this.setNodes(
      this.nodes().filter((n) => n.id !== nodeId && !content.has(n.id)),
    );
    const remainingIds = new Set(this.nodes().map((n) => n.id));
    this.setEdges(
      this.edges().filter(
        (e) => remainingIds.has(e.source) && remainingIds.has(e.target),
      ),
    );
    this.emitSelection();
  }

  // Layouts

  /** Chooses the layouts of the controls and the context menu. `<n-flow>` calls it with its `layouts` input. */
  setLayouts(layouts: readonly NFlowLayoutChoice[]): void {
    this.layoutChoices.set(layouts);
  }

  private layoutCommands(): NFlowCommand[] {
    return this.layouts().map(({ id, label, layout, options }) => ({
      id: `layout-${id}`,
      label: label ?? this.t.layoutNames[id] ?? id,
      section: 'view',
      submenu: this.t.layoutMenu,
      menu: ['pane', 'node'],
      enabled: (s, { node }) => s.interactive() && s.canLayOut(node?.id),
      run: (s, { node }) =>
        void s.autoLayout({ ...options, layout, groupId: node?.id }),
    }));
  }

  /** @internal Whether a layout has something to arrange in a group or, without one, on the canvas. */
  canLayOut(groupId?: string | null): boolean {
    const group = groupId ? this.nodesById().get(groupId) : null;
    if (groupId && (group?.type !== 'group' || group.lanes || group.collapsed)) {
      return false;
    }
    return this.nodes().some((node) => (node.parentId ?? null) === (groupId ?? null));
  }

  /**
   * Arranges the nodes of the canvas, or the ones of `groupId`, as one step to
   * undo. Each group moves with what it has inside, and the pinned nodes stay
   * in their place. Returns whether it has done it: another layout, a drag,
   * Escape or `cancelLayout()` stop the one that is running.
   */
  async autoLayout(options: NFlowAutoLayoutOptions = {}): Promise<boolean> {
    const {
      layout = layeredLayout,
      groupId,
      fitView = !groupId,
      ...layoutOptions
    } = options;
    this.layoutRun()?.abort();
    this.layoutRun.set(null);
    if (!this.canLayOut(groupId)) {
      return false;
    }
    const graph = this.getLayoutGraph(groupId);
    if (graph.nodes.length === 0) {
      return false;
    }
    const run = new AbortController();
    const { signal } = run;
    let result: NFlowLayoutResult;
    try {
      const answer = layout(graph, layoutOptions, signal);
      if (answer instanceof Promise) {
        this.layoutRun.set(run);
        const stopped = new Promise<never>((_, reject) =>
          signal.addEventListener('abort', () => reject(signal.reason)),
        );
        result = await Promise.race([answer, stopped]);
      } else {
        result = answer;
      }
    } catch (error) {
      if (signal.aborted) {
        return false;
      }
      this.announce(this.t.layoutFailed);
      throw error;
    } finally {
      if (this.layoutRun() === run) {
        this.layoutRun.set(null);
      }
    }
    if (this.destroyed || !this.applyLayout(graph, result, options)) {
      return false;
    }
    if (fitView) {
      this.fitView();
    }
    this.announce(this.t.arranged(graph.nodes.length));
    return true;
  }

  /** Stops the layout that is running. Returns whether there was one. */
  cancelLayout(): boolean {
    const run = this.layoutRun();
    if (!run) {
      return false;
    }
    this.layoutRun.set(null);
    run.abort();
    this.announce(this.t.layoutCancelled);
    return true;
  }

  private getLayoutGraph(groupId: string | undefined): NFlowLayoutGraph {
    const measured = this.nodeMeasurements();
    const hidden = this.effectiveHiddenNodeIds();
    const nodes = this.nodes()
      .filter(
        (node) =>
          (node.parentId ?? null) === (groupId ?? null) && !hidden.has(node.id),
      )
      .map((node) => ({
        id: node.id,
        position: node.position,
        ...this.getEffectiveNodeDimensions(node, measured),
        pinned: !!node.pinned || this.isLocked(node),
        data: node.data,
      }));
    const ownerOf = this.getOwnerFinder(nodes);
    const edges = this.shownEdges().flatMap(({ id, source, target, hidden }) => {
      const [from, to] = [ownerOf(source), ownerOf(target)];
      return from && to && from !== to && !hidden
        ? [{ id, source: from, target: to }]
        : [];
    });
    return { nodes, edges };
  }

  /** Returns which of these nodes is a node, or has it inside. */
  private getOwnerFinder(
    nodes: readonly { readonly id: string }[],
  ): (id: string) => string | undefined {
    const owners = new Set(nodes.map(({ id }) => id));
    const all = this.nodesById();
    return (id) => {
      const seen = new Set<string>();
      let current: string | undefined = id;
      while (current && !owners.has(current) && !seen.has(current)) {
        seen.add(current);
        current = all.get(current)?.parentId;
      }
      return current && owners.has(current) ? current : undefined;
    };
  }

  private applyLayout(
    graph: NFlowLayoutGraph,
    { positions, sides, floating }: NFlowLayoutResult,
    { groupId, origin = { x: 40, y: 40 } }: NFlowAutoLayoutOptions,
  ): boolean {
    const byId = new Map(this.nodesById());
    const placed = graph.nodes.flatMap((node) => {
      const to = positions.get(node.id);
      // Somebody can delete a node while the layout works.
      return to && byId.has(node.id) ? [{ ...node, to }] : [];
    });
    if (placed.length === 0 || (groupId && !this.canLayOut(groupId))) {
      return false;
    }

    // The drawing goes around the nodes that stay, or to its corner.
    const fixed = placed.filter((node) => node.pinned);
    const corner = groupId
      ? { x: DEFAULT_GROUP_PADDING, y: DEFAULT_GROUP_HEADER_HEIGHT + 12 }
      : origin;
    const getShift = (axis: 'x' | 'y') =>
      fixed.length > 0
        ? fixed.reduce((sum, n) => sum + n.position[axis] - n.to[axis], 0) /
          fixed.length
        : corner[axis] - Math.min(...placed.map(({ to }) => to[axis]));
    const shift = { x: getShift('x'), y: getShift('y') };
    const moved = new Set<string>();
    for (const { id, to, pinned } of placed) {
      const node = byId.get(id)!;
      const position = pinned
        ? node.position
        : { x: Math.round(to.x + shift.x), y: Math.round(to.y + shift.y) };
      if (position.x !== node.position.x || position.y !== node.position.y) {
        moved.add(id);
      }
      byId.set(id, {
        ...node,
        position,
        ...(sides && {
          sourcePosition: sides.source,
          targetPosition: sides.target,
        }),
      });
    }
    this.recordHistorySnapshot();
    if (groupId) {
      this.fitGroup(byId, groupId, placed, fixed.length > 0);
    }
    this.setNodes(this.nodes().map((node) => byId.get(node.id)!));

    const ownerOf = this.getOwnerFinder(placed);
    let hasChanges = false;
    const edges = this.edges().map((edge) => {
      const [from, to] = [ownerOf(edge.source), ownerOf(edge.target)];
      if (from === to) {
        return edge;
      }
      const next = { ...edge };
      // The points that people put by hand were for the old places.
      if (edge.waypoints && [from, to].some((id) => id && moved.has(id))) {
        next.waypoints = undefined;
      }
      if (from && to && floating !== undefined && !!edge.floating !== !!floating) {
        next.floating = floating || undefined;
      } else if (from && to && floating) {
        next.floating = floating;
      }
      if (next.waypoints === edge.waypoints && next.floating === edge.floating) {
        return edge;
      }
      hasChanges = true;
      return next;
    });
    if (hasChanges) {
      this.setEdges(edges);
    }
    return true;
  }

  /** Gives a group the size of its content, and makes room in the groups around it. */
  private fitGroup(
    byId: Map<string, NFlowNode>,
    groupId: string,
    placed: readonly (NFlowDimensions & { readonly id: string })[],
    onlyGrows: boolean,
  ): void {
    const rects = placed.map(({ id, width, height }) => {
      const { x, y } = byId.get(id)!.position;
      return { x, y, right: x + width, bottom: y + height };
    });
    const x = Math.min(...rects.map((rect) => rect.x));
    const y = Math.min(...rects.map((rect) => rect.y));
    const right = Math.max(...rects.map((rect) => rect.right));
    const bottom = Math.max(...rects.map((rect) => rect.bottom));
    const resize = (node: NFlowNode, { x, y, width, height }: NFlowRect) => {
      this.updateNodeDimensions(node.id, { width, height });
      byId.set(node.id, { ...node, position: { x, y }, width, height });
    };
    const grow = (node: NFlowNode, at: NFlowPoint, size: NFlowDimensions) => {
      const dimensions = this.getEffectiveNodeDimensions(node, this.nodeMeasurements());
      const grown = computeExpandedParentBounds(node, dimensions, at, size);
      if (!grown) {
        return false;
      }
      for (const child of [...byId.values()]) {
        if (child.parentId === node.id) {
          const position = {
            x: child.position.x + grown.childShift.x,
            y: child.position.y + grown.childShift.y,
          };
          byId.set(child.id, { ...child, position });
        }
      }
      resize(node, grown.parentRect);
      return true;
    };

    let group = byId.get(groupId)!;
    if (onlyGrows) {
      grow(group, { x, y }, { width: right - x, height: bottom - y });
    } else {
      resize(group, {
        ...group.position,
        width: Math.max(180, Math.ceil(right) + DEFAULT_GROUP_PADDING),
        height: Math.ceil(bottom) + DEFAULT_GROUP_PADDING,
      });
    }
    for (let depth = 0; depth < byId.size; depth++) {
      group = byId.get(group.id)!;
      const parent = group.parentId ? byId.get(group.parentId) : undefined;
      const size = this.getEffectiveNodeDimensions(group, this.nodeMeasurements());
      if (!parent || !isContainerNode(parent) || parent.lanes || !grow(parent, group.position, size)) {
        break;
      }
      group = parent;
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

  private setLayers(layers: NFlowLayer[]): void {
    this.layersState.set(layers);
    this.onLayersCommit?.(layers);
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

  /**
   * Changes the data of a node. It is a step to undo, and the changes that
   * follow right after, such as the letters of a text, go in the same step.
   * Use `{ history: false }` for data that people do not edit.
   */
  updateNodeData<TData = Record<string, unknown>>(
    nodeId: string,
    patch: Partial<TData> | ((prev: TData) => TData),
    options: { history?: boolean } = {},
  ): void {
    if (!this.nodesById().has(nodeId)) {
      return;
    }
    const now = Date.now();
    const last = this.lastDataEdit;
    const continues =
      last?.nodeId === nodeId &&
      last.nodes === this.nodes() &&
      now - last.time <= NUDGE_STEP_MS;
    const history = options.history ?? true;
    if (history && !continues) {
      this.recordHistorySnapshot();
    }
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
    this.lastDataEdit = history ? { nodeId, nodes: next, time: now } : null;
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
    this.nodeMeasurementsState.update((all) => all.set(nodeId, dims));
  }

  removeNodeMeasurement(nodeId: string): void {
    if (!this.nodeMeasurements().has(nodeId)) {
      return;
    }
    this.nodeMeasurementsState.update((all) => {
      all.delete(nodeId);
      return all;
    });
  }

  registerHandle(bounds: NFlowHandleBounds): void {
    const key = makeHandleKey(bounds.nodeId, bounds.type, bounds.id);
    const prev = this.handles().get(key);
    if (
      prev &&
      prev.position === bounds.position &&
      prev.portType === bounds.portType &&
      prev.isConnectable === bounds.isConnectable &&
      prev.maxConnections === bounds.maxConnections &&
      Math.abs(prev.x - bounds.x) < 0.5 &&
      Math.abs(prev.y - bounds.y) < 0.5 &&
      Math.abs(prev.width - bounds.width) < 0.5 &&
      Math.abs(prev.height - bounds.height) < 0.5
    ) {
      return;
    }
    this.handlesState.update((all) => all.set(key, bounds));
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
    this.handlesState.update((all) => {
      all.delete(key);
      return all;
    });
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
    this.revealRect(this.rectOf(node), margin);
  }

  private rectOf(node: NFlowNode): NFlowRect {
    return {
      ...(this.absolutePositions().get(node.id) ?? node.position),
      ...this.getEffectiveNodeDimensions(node, this.nodeMeasurements()),
    };
  }

  private revealRect(rect: NFlowRect, margin: number): void {
    const size = this.containerSize();
    const { x, y, zoom } = this.viewport();
    const shift = (start: number, length: number, room: number): number => {
      if (start >= margin && start + length <= room - margin) {
        return 0;
      }
      // A node bigger than the canvas shows its start.
      return start < margin || length > room - margin * 2
        ? margin - start
        : room - margin - start - length;
    };
    const dx = shift(rect.x * zoom + x, rect.width * zoom, size.width);
    const dy = shift(rect.y * zoom + y, rect.height * zoom, size.height);
    if (dx !== 0 || dy !== 0) {
      this.setViewport({ x: x + dx, y: y + dy, zoom });
    }
  }

  // Selection operations
  /** Whether the layer of a node or an edge is locked. */
  isLocked(item: NFlowNode | NFlowEdge): boolean {
    return 'source' in item
      ? this.layers().some((layer) => layer.locked) &&
          !!getEdgeLayer(item, this.nodeLayers(), this.layers())?.locked
      : this.lockedNodeIds().has(item.id);
  }

  /** Whether people can select a node or an edge. */
  isSelectable(item: NFlowNode | NFlowEdge): boolean {
    return item.selectable !== false && !this.isLocked(item);
  }

  /** Whether people can move a node. */
  isMovable(node: NFlowNode): boolean {
    return node.draggable !== false && !this.isLocked(node);
  }

  selectNode(nodeId: string, additive = false): void {
    const nextNodes = this.nodes().map((node) => {
      if (!this.isSelectable(node)) {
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
      if (!this.isSelectable(edge)) {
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

  /** Selects the nodes that a rectangle touches, and the edges that are all inside it. */
  selectInFlowRect(flowRect: NFlowRect): void {
    const hitIds = new Set(
      this.nodeSpatialIndex()
        .queryRect(flowRect)
        .map((entry) => entry.id),
    );
    // Lanes take most of the canvas. To select them, all of them have to be inside.
    for (const node of this.laneNodes()) {
      const { x, y, width, height } = this.rectOf(node);
      if (
        x < flowRect.x ||
        y < flowRect.y ||
        x + width > flowRect.x + flowRect.width ||
        y + height > flowRect.y + flowRect.height
      ) {
        hitIds.delete(node.id);
      }
    }
    const nextNodes = this.nodes().map((node) => {
      if (!this.isSelectable(node)) {
        return node;
      }
      const intersects = hitIds.has(node.id);
      return node.selected === intersects
        ? node
        : { ...node, selected: intersects };
    });

    const right = flowRect.x + flowRect.width;
    const bottom = flowRect.y + flowRect.height;
    const inside = (x: number, y: number): boolean =>
      x >= flowRect.x && x <= right && y >= flowRect.y && y <= bottom;
    // An edge that only crosses the area belongs to other nodes.
    const edgeIds = new Set(
      this.resolvedEdges()
        .filter(
          (item) =>
            inside(item.sourceX, item.sourceY) &&
            inside(item.targetX, item.targetY) &&
            getPathCoordinates(item.path).every((p) => inside(p.x, p.y)),
        )
        .map((item) => item.edge.id),
    );
    const nextEdges = this.edges().map((edge) => {
      const selected = edgeIds.has(edge.id) && this.isSelectable(edge);
      return Boolean(edge.selected) === selected ? edge : { ...edge, selected };
    });

    this.setNodes(nextNodes);
    if (nextEdges.some((edge, index) => edge !== this.edges()[index])) {
      this.setEdges(nextEdges);
    }
    this.emitSelection();
  }

  selectAll(): void {
    const hiddenIds = this.effectiveHiddenNodeIds();
    this.setNodes(
      this.nodes().map((node) =>
        !this.isSelectable(node) || hiddenIds.has(node.id)
          ? node
          : { ...node, selected: true },
      ),
    );
    const shown = new Set(this.shownEdges());
    this.setEdges(
      this.edges().map((edge) =>
        !this.isSelectable(edge) || edge.hidden || !shown.has(edge)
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

  /** Selected nodes that people can delete: not the locked ones, nor the groups with one inside. */
  private deletableSelection(): string[] {
    const locked = new Set<string>();
    for (const node of this.nodes()) {
      let current: NFlowNode | undefined =
        node.deletable === false || this.isLocked(node) ? node : undefined;
      while (current && !locked.has(current.id)) {
        locked.add(current.id);
        current = current.parentId
          ? this.nodesById().get(current.parentId)
          : undefined;
      }
    }
    return this.selectedNodes()
      .filter((n) => !locked.has(n.id))
      .map((n) => n.id);
  }

  /** Whether the selection has something that people can delete. */
  canDeleteSelected(): boolean {
    return (
      this.interactive() &&
      (this.selectedEdges().some((e) => e.deletable !== false && !this.isLocked(e)) ||
        this.deletableSelection().length > 0)
    );
  }

  /** Deletes the selection, except the nodes and edges with `deletable: false`. */
  deleteSelected(): void {
    if (!this.interactive()) {
      return;
    }
    const removedNodeIds = new Set(
      withDescendants(this.deletableSelection(), this.nodes()).map((n) => n.id),
    );
    const removedEdgeIds = new Set(
      this.selectedEdges()
        .filter((e) => e.deletable !== false && !this.isLocked(e))
        .map((e) => e.id),
    );

    if (removedNodeIds.size === 0 && removedEdgeIds.size === 0) {
      if (this.selectedNodes().length + this.selectedEdges().length > 0) {
        this.announce(this.t.cannotDelete);
      }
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

  /** Selected nodes that do not move already with a selected group. */
  private selectedRoots(): NFlowNode[] {
    const selected = new Set(this.selectedNodes().map((n) => n.id));
    const nodes = this.nodesById();
    return this.selectedNodes().filter((node) => {
      const seen = new Set<string>([node.id]);
      let parentId = node.parentId;
      while (parentId && !seen.has(parentId)) {
        if (selected.has(parentId)) {
          return false;
        }
        seen.add(parentId);
        parentId = nodes.get(parentId)?.parentId;
      }
      return true;
    });
  }

  /** @internal Whether there are enough selected nodes to align or distribute. */
  canArrange(count: number): boolean {
    const roots = this.selectedRoots();
    return (
      this.interactive() &&
      roots.length >= count &&
      roots.some((n) => this.isMovable(n))
    );
  }

  private rectsOf(nodes: readonly NFlowNode[]): Map<string, NFlowRect> {
    const positions = this.absolutePositions();
    const measured = this.nodeMeasurements();
    return new Map(
      nodes.map((node) => [
        node.id,
        {
          ...(positions.get(node.id) ?? node.position),
          ...this.getEffectiveNodeDimensions(node, measured),
        },
      ]),
    );
  }

  /** Keeps a node inside its group or its lanes. */
  private clampInParent(
    position: NFlowPoint,
    node: NFlowNode,
    parent: NFlowNode,
  ): NFlowPoint {
    const measured = this.nodeMeasurements();
    const size = this.getEffectiveNodeDimensions(node, measured);
    const layout = getLanesLayout(parent);
    if (!layout) {
      return clampChildPositionToParent(
        position,
        size,
        this.getEffectiveNodeDimensions(parent, measured),
      );
    }
    const { x, y, width, height } = layout.content;
    return {
      x: clamp(position.x, x, Math.max(x, x + width - size.width)),
      y: clamp(position.y, y, Math.max(y, y + height - size.height)),
    };
  }

  /** Moves nodes by these distances, inside the limits of their group. Returns whether any moved. */
  private moveNodes(moves: ReadonlyMap<string, NFlowPoint>): boolean {
    const nodes = this.nodesById();
    const next = new Map<string, NFlowPoint>();
    for (const [id, move] of moves) {
      const node = nodes.get(id);
      if (!node || !this.isMovable(node)) {
        continue;
      }
      let position = {
        x: Math.round(node.position.x + move.x),
        y: Math.round(node.position.y + move.y),
      };
      const parent = node.parentId ? nodes.get(node.parentId) : undefined;
      if (parent && node.extent === 'parent') {
        position = this.clampInParent(position, node, parent);
      }
      if (position.x !== node.position.x || position.y !== node.position.y) {
        next.set(id, position);
      }
    }
    if (next.size === 0) {
      return false;
    }
    this.recordHistorySnapshot();
    this.setNodes(
      this.nodes().map((node) => {
        const position = next.get(node.id);
        return position ? { ...node, position } : node;
      }),
    );
    for (const [nodeId, position] of next) {
      this.sendCollabOp({
        type: 'node-move',
        peerId: this.localPeer()?.peerId ?? this.instanceId,
        nodeId,
        position,
        timestamp: ++this.collabTick,
      });
    }
    return true;
  }

  /**
   * Brings the selected nodes to a side, or to the center, of the area that
   * they cover. Returns whether any moved.
   */
  alignSelected(alignment: NFlowAlignment): boolean {
    if (!this.canArrange(2)) {
      return false;
    }
    const nodes = this.selectedRoots();
    const moved = this.moveNodes(alignRects(this.rectsOf(nodes), alignment));
    this.announce(this.t.aligned(nodes.length, alignment));
    return moved;
  }

  /**
   * Leaves the same gap between the selected nodes, which have to be three or
   * more. Returns whether any moved.
   */
  distributeSelected(direction: NFlowDistribution): boolean {
    if (!this.canArrange(3)) {
      return false;
    }
    const nodes = this.selectedRoots();
    const moved = this.moveNodes(
      distributeRects(this.rectsOf(nodes), direction),
    );
    this.announce(this.t.distributed(nodes.length, direction));
    return moved;
  }

  /**
   * Moves the selected nodes in front of or behind the other ones of their
   * group, or of the canvas. `forward` and `backward` go past the next node
   * that they cover. Returns whether the order changed.
   */
  reorderSelected(direction: NFlowReorder): boolean {
    if (!this.interactive() || this.selectedNodes().length === 0) {
      return false;
    }
    const nodes = this.selectedRoots();
    const rects = this.rectsOf(this.nodes());
    const next = reorderNodes(
      this.nodes(),
      new Set(nodes.map((n) => n.id)),
      direction,
      // The layers go before the order of the nodes.
      (a, b) =>
        this.nodeLayers().get(a) === this.nodeLayers().get(b) &&
        rectsIntersect(rects.get(a)!, rects.get(b)!),
    );
    const changed = next !== this.nodes();
    if (changed) {
      this.recordHistorySnapshot();
      this.setNodes(next);
    }
    this.announce(this.t.reordered(nodes.length, direction));
    return changed;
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

          if (node.expandParent && !parent.lanes) {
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
            position = this.clampInParent(position, node, parent);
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
          isValidConnection: this.createConnectionCheck(),
          absolutePositions: this.absolutePositions(),
          hiddenNodeIds: this.effectiveHiddenNodeIds(),
        },
      );
      this.proximityCandidateState.set(candidate);
    } else if (this.proximityCandidate()) {
      this.proximityCandidateState.set(null);
    }
  }

  /**
   * Puts nodes in the lanes that they are over, and takes them out of the ones
   * that they have left. The flow calls it when people have moved them.
   */
  settleNodes(ids: Iterable<string>): void {
    const before = this.nodesById();
    const next = settleInLanes(
      this.nodes(),
      ids,
      this.nodeMeasurements(),
      this.effectiveHiddenNodeIds(),
    );
    if (next === this.nodes()) {
      return;
    }
    this.setNodes(next);
    for (const node of next) {
      if (node.parentId !== before.get(node.id)?.parentId) {
        this.sendCollabOp({
          type: 'node-move',
          peerId: this.localPeer()?.peerId ?? this.instanceId,
          nodeId: node.id,
          position: node.position,
          parentId: node.parentId ?? null,
          timestamp: ++this.collabTick,
        });
      }
    }
  }

  /**
   * Adds, changes, moves, resizes or removes a lane or a phase of a node. Its
   * nodes go with it. It is a step to undo, except with `{ history: false }`.
   * Returns whether something has changed.
   */
  changeLanes(
    nodeId: string,
    change: NFlowLanesChange,
    options: { history?: boolean } = {},
  ): boolean {
    const next = this.interactive()
      ? changeLanes(this.nodes(), nodeId, change, this.nodeMeasurements())
      : this.nodes();
    if (next === this.nodes()) {
      return false;
    }
    if (options.history ?? true) {
      this.recordHistorySnapshot();
    }
    const label =
      change.type === 'add'
        ? change.item.label
        : this.findLane(nodeId, change.band, change.id)?.label;
    this.setNodes(next);
    if (change.type === 'move') {
      const { lanes, phases = [] } = this.nodesById().get(nodeId)!.lanes!;
      const items = change.band === 'lane' ? lanes : phases;
      const index = items.findIndex(({ id }) => id === change.id);
      this.announce(this.t.laneMoved(label ?? '', index + 1, items.length));
    } else if (change.type === 'add') {
      this.announce(this.t.laneAdded(label ?? ''));
    } else if (change.type === 'remove') {
      this.announce(this.t.laneRemoved(label ?? ''));
    }
    return true;
  }

  private findLane(nodeId: string, band: 'lane' | 'phase', id: string) {
    const lanes = this.nodesById().get(nodeId)?.lanes;
    return (band === 'lane' ? lanes?.lanes : lanes?.phases)?.find(
      (item) => item.id === id,
    );
  }

  // Tables and classes

  /**
   * Changes the fields of a table, or the fields or the methods of a class.
   * Returns whether there was something to change. The edges of a field that
   * goes away go with it, in the same step to undo.
   */
  changeRecord(nodeId: string, change: NFlowRecordChange): boolean {
    if (!this.interactive()) {
      return false;
    }
    const nameOf = (id: string) =>
      findRecordField(this.nodesById().get(nodeId), id)?.name ?? '';
    const before = change.type === 'add' ? change.field.name : nameOf(change.id);
    const next = changeRecord(this.nodes(), this.edges(), nodeId, change);
    if (next.nodes === this.nodes()) {
      return false;
    }
    this.recordHistorySnapshot();
    this.setNodes(next.nodes);
    if (next.edges !== this.edges()) {
      this.setEdges(next.edges);
    }
    if (change.type === 'add') {
      this.announce(this.t.laneAdded(before));
    } else if (change.type === 'remove') {
      this.announce(this.t.laneRemoved(before));
    } else if (change.type === 'move') {
      const { fields, methods = [] } = this.nodesById().get(nodeId)!.record!;
      const list = methods.some(({ id }) => id === change.id) ? methods : fields;
      const index = list.findIndex(({ id }) => id === change.id);
      this.announce(this.t.laneMoved(before, index + 1, list.length));
    }
    return true;
  }

  // Layers

  private layerCommands(): NFlowCommand[] {
    const layers = this.layers();
    if (layers.length === 0) {
      return [];
    }
    const command = (id: string | null, label: string): NFlowCommand => ({
      id: `layer-${id ?? ''}`,
      label,
      section: 'arrange',
      submenu: this.t.layerMenu,
      menu: ['node', 'edge'],
      enabled: (s) => s.canMoveToLayer(id),
      run: (s) => s.moveSelectedToLayer(id),
    });
    return [
      ...[...layers].reverse().map(({ id, label }) => command(id, label)),
      command(null, this.t.baseLayer),
    ];
  }

  /** Chooses the layer of the new nodes, or none with `null`. */
  setActiveLayer(layerId: string | null): void {
    this.activeLayerId.set(layerId);
  }

  /** Adds a layer in front of the others and makes it the active one. */
  addLayer(layer: Partial<NFlowLayer> = {}): NFlowLayer {
    const layers = this.layers();
    let count = layers.length + 1;
    while (layers.some(({ id }) => id === `layer-${count}`)) count++;
    const added: NFlowLayer = {
      ...layer,
      id: layer.id ?? `layer-${count}`,
      label: layer.label ?? this.t.newLayer(count),
    };
    if (!layers.some(({ id }) => id === added.id)) {
      this.recordHistorySnapshot();
      this.setLayers([...layers, added]);
      this.announce(this.t.layerAdded(added.label));
    }
    this.activeLayerId.set(added.id);
    return added;
  }

  /** Changes the name of a layer, shows or hides it, or locks it. */
  updateLayer(layerId: string, changes: Partial<Omit<NFlowLayer, 'id'>>): void {
    const layer = this.layers().find(({ id }) => id === layerId);
    if (!layer) {
      return;
    }
    if (changes.label !== undefined && changes.label !== layer.label) {
      this.recordHistorySnapshot();
    }
    this.setLayers(
      this.layers().map((item) =>
        item === layer ? { ...item, ...changes, id: layerId } : item,
      ),
    );
    this.leaveUnreachable();
  }

  /** Moves a layer one place to the front (`1`) or to the back (`-1`). Returns whether it moved. */
  moveLayer(layerId: string, by: -1 | 1): boolean {
    const layers = [...this.layers()];
    const from = layers.findIndex(({ id }) => id === layerId);
    const to = from + by;
    if (from < 0 || to < 0 || to >= layers.length) {
      return false;
    }
    this.recordHistorySnapshot();
    const [layer] = layers.splice(from, 1);
    layers.splice(to, 0, layer);
    this.setLayers(layers);
    this.announce(
      this.t.layerMoved(layer.label, layers.length - to, layers.length),
    );
    return true;
  }

  /** Removes a layer. Its nodes and edges stay on the canvas, in no layer. */
  removeLayer(layerId: string): void {
    const layer = this.layers().find(({ id }) => id === layerId);
    if (!layer) {
      return;
    }
    this.recordHistorySnapshot();
    const leave = <T extends NFlowNode | NFlowEdge>(item: T): T =>
      item.layer === layerId ? { ...item, layer: undefined } : item;
    if (this.nodes().some((node) => node.layer === layerId)) {
      this.setNodes(this.nodes().map(leave));
    }
    if (this.edges().some((edge) => edge.layer === layerId)) {
      this.setEdges(this.edges().map(leave));
    }
    this.setLayers(this.layers().filter((item) => item !== layer));
    this.announce(this.t.layerRemoved(layer.label));
  }

  /** @internal Whether the selection can go to a layer. */
  canMoveToLayer(layerId: string | null): boolean {
    const layer = this.layers().find(({ id }) => id === layerId);
    const selection = [...this.selectedNodes(), ...this.selectedEdges()];
    return (
      this.interactive() &&
      selection.length > 0 &&
      (layerId === null || (!!layer && !layer.locked && layer.visible !== false)) &&
      selection.some((item) => (item.layer ?? null) !== layerId)
    );
  }

  /** Puts the selection, with what is inside its groups, in a layer, or in none with `null`. */
  moveSelectedToLayer(layerId: string | null): boolean {
    if (!this.canMoveToLayer(layerId)) {
      return false;
    }
    const nodes = new Set(this.selectedNodes().map((n) => n.id));
    const content = new Set(
      withDescendants(nodes, this.nodes())
        .map((n) => n.id)
        .filter((id) => !nodes.has(id)),
    );
    const layer = layerId ?? undefined;
    this.recordHistorySnapshot();
    this.setNodes(
      this.nodes().map((node) =>
        nodes.has(node.id)
          ? { ...node, layer }
          : content.has(node.id) && node.layer
            ? { ...node, layer: undefined }
            : node,
      ),
    );
    if (this.selectedEdges().length > 0) {
      this.setEdges(
        this.edges().map((edge) => (edge.selected ? { ...edge, layer } : edge)),
      );
    }
    this.announce(
      this.t.movedToLayer(
        this.layers().find(({ id }) => id === layerId)?.label ?? this.t.baseLayer,
      ),
    );
    return true;
  }

  /** Takes out of the selection what is now in a locked or a hidden layer. */
  private leaveUnreachable(): void {
    const hidden = this.effectiveHiddenNodeIds();
    const shown = new Set(this.shownEdges());
    const nodes = new Set(
      this.selectedNodes().filter((n) => hidden.has(n.id) || this.isLocked(n)),
    );
    const edges = new Set(
      this.selectedEdges().filter((e) => !shown.has(e) || this.isLocked(e)),
    );
    if (nodes.size > 0) {
      this.setNodes(
        this.nodes().map((n) => (nodes.has(n) ? { ...n, selected: false } : n)),
      );
    }
    if (edges.size > 0) {
      this.setEdges(
        this.edges().map((e) => (edges.has(e) ? { ...e, selected: false } : e)),
      );
    }
    if (nodes.size + edges.size > 0) {
      this.emitSelection();
    }
  }

  // Search

  /** @internal Tells the store that a component shows the search. */
  registerSearch(): () => void {
    this.searchHosts.update((count) => count + 1);
    return () => this.searchHosts.update((count) => count - 1);
  }

  /** Opens the search. It needs `<n-flow-search>`. */
  openSearch(): void {
    this.searchOpenState.set(true);
  }

  /** Closes the search. What it found last stays selected. */
  closeSearch(): void {
    this.searchOpenState.set(false);
    this.search('');
  }

  /**
   * Marks the nodes and the edges that have a text, and returns them.
   * `goToMatch()` goes through them.
   */
  search(
    query: string,
    getNodeText?: (node: NFlowNode) => string,
  ): readonly NFlowSearchMatch[] {
    this.searchTextState.set(getNodeText);
    this.searchQueryState.set(query.trim());
    return this.searchMatches();
  }

  /**
   * Goes to the next thing that the search has found (`1`), or to the one before
   * (`-1`): it opens its groups, selects it and brings it into view.
   */
  goToMatch(step: -1 | 1 = 1): NFlowSearchMatch | null {
    const matches = this.searchMatches();
    if (matches.length === 0) {
      return null;
    }
    const current = this.currentMatch();
    const index = current ? matches.indexOf(current) : step > 0 ? -1 : 0;
    const next = matches[(index + step + matches.length) % matches.length];
    this.currentMatchState.set(next);
    this.showItem(next);
    return next;
  }

  /** Selects a node or an edge and brings it into view. It opens the groups that it is in. */
  showItem({ kind, id }: NFlowSearchMatch): void {
    const edge = kind === 'edge' ? this.edges().find((e) => e.id === id) : undefined;
    const nodeIds = edge ? [edge.source, edge.target] : [id];
    for (const nodeId of nodeIds) {
      const seen = new Set<string>();
      let parentId = this.nodesById().get(nodeId)?.parentId;
      while (parentId && !seen.has(parentId)) {
        seen.add(parentId);
        const parent = this.nodesById().get(parentId);
        if (parent?.collapsed) {
          this.toggleGroupCollapse(parentId, { history: false });
        }
        parentId = parent?.parentId;
      }
    }
    const rects = nodeIds.flatMap((nodeId) => {
      const node = this.nodesById().get(nodeId);
      return node ? [this.rectOf(node)] : [];
    });
    const size = this.containerSize();
    if (rects.length === 0) {
      return;
    }
    if (edge) {
      this.selectEdge(id);
    } else {
      this.selectNode(id);
    }
    if (size.width <= 0 || size.height <= 0) {
      return;
    }
    const line = edge && this.findResolvedEdge(id);
    const middle = (axis: 'x' | 'y', side: 'width' | 'height') =>
      rects.reduce((sum, rect) => sum + rect[axis] + rect[side] / 2, 0) / rects.length;
    const rect = !edge
      ? rects[0]
      : {
          x: line?.labelX ?? middle('x', 'width'),
          y: line?.labelY ?? middle('y', 'height'),
          width: 0,
          height: 0,
        };
    if (this.viewport().zoom < READABLE_ZOOM) {
      const zoom = clamp(SEARCH_ZOOM, this.minZoom(), this.maxZoom());
      this.setViewport({
        x: size.width / 2 - (rect.x + rect.width / 2) * zoom,
        y: size.height / 2 - (rect.y + rect.height / 2) * zoom,
        zoom,
      });
    } else {
      this.revealRect(rect, Math.min(80, size.width / 6, size.height / 6));
    }
  }

  commitProximityConnection(): NFlowConnection | null {
    const candidate = this.proximityCandidate();
    this.proximityCandidateState.set(null);
    if (!candidate) {
      return null;
    }
    return this.commitConnection(candidate.connection);
  }

  /**
   * Returns why two handles cannot be connected, or `null` if they can: a handle
   * is full, it would make a cycle, or `isValidConnection` says no.
   *
   * @param ignoredEdgeId Edge that the connection replaces.
   */
  getConnectionIssue(
    connection: NFlowConnection,
    ignoredEdgeId?: string,
  ): NFlowConnectionIssue | null {
    return this.createIssueCheck(ignoredEdgeId)(connection);
  }

  private createConnectionCheck(
    ignoredEdgeId?: string,
    originNodeId?: string,
  ): NFlowValidConnectionFn {
    const getIssue = this.createIssueCheck(ignoredEdgeId, originNodeId);
    return (connection) => getIssue(connection) === null;
  }

  /** The nodes around `originNodeId` are only looked for once, for all the targets. */
  private createIssueCheck(
    ignoredEdgeId?: string,
    originNodeId?: string,
  ): (connection: NFlowConnection) => NFlowConnectionIssue | null {
    const ignored = this.edges().find((e) => e.id === ignoredEdgeId);
    const reachable = new Map<string, Set<string>>();
    const reach = (nodeId: string, direction: 'after' | 'before') => {
      const key = `${direction} ${nodeId}`;
      let found = reachable.get(key);
      if (!found) {
        const links: Pick<NFlowEdge, 'source' | 'target'>[] = this.edges().filter(
          (edge) => edge !== ignored,
        );
        for (const pending of this.pendingConnections()) {
          links.push(pending.connection);
        }
        found = getReachableNodeIds(nodeId, links, direction);
        reachable.set(key, found);
      }
      return found;
    };
    const isFull = (connection: NFlowConnection, type: NFlowHandleType) => {
      const handle = this.findConnectionHandle(connection, type);
      return (
        handle?.maxConnections !== undefined &&
        (this.handleUse().get(handle) ?? 0) -
          (ignored && this.findConnectionHandle(ignored, type) === handle
            ? 1
            : 0) >=
          handle.maxConnections
      );
    };
    return (connection) => {
      const { source, target } = connection;
      if (isFull(connection, 'source') || isFull(connection, 'target')) {
        return 'limit';
      }
      if (
        !this.allowCycles() &&
        (source === target ||
          (target === originNodeId
            ? reach(target, 'after').has(source)
            : reach(source, 'before').has(target)))
      ) {
        return 'cycle';
      }
      return this.isValidConnection()?.(connection) === false
        ? 'invalid'
        : null;
    };
  }

  /** Edges in each handle that has a limit. The connections that wait for an answer also count. */
  private readonly handleUse = computed(() => {
    const use = new Map<NFlowHandleBounds, number>();
    const limited = [...this.handles().values()].some(
      (handle) => handle.maxConnections !== undefined,
    );
    if (limited) {
      const pending = this.pendingConnections().filter((item) => !item.edgeId);
      for (const link of [
        ...this.edges(),
        ...pending.map((item) => item.connection),
      ]) {
        for (const type of ['source', 'target'] as const) {
          const handle = this.findConnectionHandle(link, type);
          if (handle) {
            use.set(handle, (use.get(handle) ?? 0) + 1);
          }
        }
      }
    }
    return use;
  });

  /** Whether a handle already has as many edges as its `maxConnections`. */
  isHandleFull(
    nodeId: string,
    type: NFlowHandleType,
    id: string | null,
  ): boolean {
    const handle = this.handles().get(makeHandleKey(nodeId, type, id));
    return (
      handle?.maxConnections !== undefined &&
      (this.handleUse().get(handle) ?? 0) >= handle.maxConnections
    );
  }

  private findConnectionHandle(
    connection: NFlowConnection,
    type: NFlowHandleType,
  ): NFlowHandleBounds | undefined {
    return this.findHandleForEdge(
      connection[type],
      type,
      type === 'source' ? connection.sourceHandle : connection.targetHandle,
    );
  }

  private getConnectionEnd(
    connection: NFlowConnection,
    type: NFlowHandleType,
  ): { point: NFlowPoint; position: NFlowPosition } | null {
    const node = this.nodesById().get(connection[type]);
    if (!node) {
      return null;
    }
    const origin = this.absolutePositions().get(node.id) ?? node.position;
    const size = this.getEffectiveNodeDimensions(node, this.nodeMeasurements());
    const handle = this.findConnectionHandle(connection, type);
    const anchor = getShapeAnchor(
      node,
      origin,
      size,
      type,
      type === 'source' ? connection.sourceHandle : connection.targetHandle,
      this.shapes(),
    );
    const position =
      handle?.position ??
      anchor?.position ??
      (type === 'source'
        ? (node.sourcePosition ?? 'right')
        : (node.targetPosition ?? 'left'));
    return {
      position,
      point: anchor ?? getHandleAnchorPoint(origin, size, position, handle),
    };
  }

  /**
   * Makes a connection, after asking `approveConnection` if there is one.
   * Returns `null` if it is not made, or not yet.
   */
  private commitConnection(
    connection: NFlowConnection,
    oldEdge?: NFlowEdge,
    apply = () => this.applyConnection(connection, oldEdge),
  ): NFlowConnection | null {
    const approve = this.approveConnectionState();
    if (!approve) {
      apply();
      return connection;
    }
    const isWaiting = this.pendingConnections().some((item) =>
      isSameConnection(item.connection, connection),
    );
    if (isWaiting) {
      return null;
    }
    const names = [
      this.nodeLabel(connection.source),
      this.nodeLabel(connection.target),
    ] as const;
    const reject = (error?: unknown): false => {
      if (error !== undefined) {
        if (this.errorHandler) {
          this.errorHandler.handleError(error);
        } else {
          console.error(error);
        }
      }
      return false;
    };
    let answer: boolean | Promise<boolean>;
    try {
      answer = approve(connection, oldEdge);
    } catch (error) {
      answer = reject(error);
    }
    if (typeof answer === 'boolean') {
      if (answer) {
        apply();
        return connection;
      }
      this.announce(this.t.connectionRejected(...names));
      return null;
    }

    const pending: NFlowPendingConnection = { connection, edgeId: oldEdge?.id };
    this.pendingConnectionsState.update((list) => [...list, pending]);
    this.announce(this.t.connectionWaiting(...names));
    void answer.then(Boolean, reject).then((approved) => {
      if (this.destroyed) {
        return;
      }
      this.pendingConnectionsState.update((list) =>
        list.filter((item) => item !== pending),
      );
      // The graph can be different by now.
      const nodes = this.nodesById();
      if (
        approved &&
        nodes.has(connection.source) &&
        nodes.has(connection.target) &&
        (!oldEdge || this.edges().some((e) => e.id === oldEdge.id)) &&
        !this.getConnectionIssue(connection, oldEdge?.id)
      ) {
        apply();
      } else {
        this.announce(this.t.connectionRejected(...names));
      }
    });
    return null;
  }

  private applyConnection(
    connection: NFlowConnection,
    oldEdge?: NFlowEdge,
  ): void {
    if (oldEdge) {
      this.recordHistorySnapshot();
      this.patchEdge(oldEdge.id, {
        source: connection.source,
        sourceHandle: connection.sourceHandle ?? null,
        target: connection.target,
        targetHandle: connection.targetHandle ?? null,
      });
    } else if (this.autoConnect()) {
      this.addEdges([connection], true);
    }
    this.announce(
      this.t.connected(
        this.nodeLabel(connection.source),
        this.nodeLabel(connection.target),
      ),
    );
    if (oldEdge) {
      this.onEdgeReconnectCommit?.({ oldEdge, newConnection: connection });
    } else {
      this.onConnectCommit?.(connection);
    }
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
    if (!node || node.connectable === false || this.isLocked(node)) {
      return;
    }
    if (this.isHandleFull(nodeId, handleType, handleId)) {
      this.announce(this.t.connectionIssues.limit);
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
    if (!edge || this.isLocked(edge)) {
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
        isValidConnection: this.createConnectionCheck(
          current.reconnectingEdgeId,
          current.fromNodeId,
        ),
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
        const made = this.commitConnection(target.connection, oldEdge);
        this.onConnectEndCommit?.(made);
        return made;
      }

      if (this.deleteEdgeOnReconnectDrop() && oldEdge.deletable !== false) {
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
      const issue = this.getConnectionIssue(target.connection) ?? 'invalid';
      this.announce(this.t.connectionIssues[issue]);
      this.onConnectEndCommit?.(null);
      return null;
    }

    const made = this.commitConnection(target.connection);
    this.onConnectEndCommit?.(made);
    return made;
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
   * pointer. Called again, it starts from the next handle of the node. With
   * `handleId`, it starts from that one. Returns whether there is something to
   * connect to.
   */
  startKeyboardConnection(handleId?: string): boolean {
    const node = this.selectedNodes()[0];
    if (!node || !this.interactive() || node.connectable === false) {
      return false;
    }
    const handles = [...this.handles().values()].filter(
      (handle) =>
        handle.nodeId === node.id &&
        handle.isConnectable &&
        !this.isHandleFull(node.id, handle.type, handle.id),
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
      : Math.max(0, origins.findIndex((handle) => handle.id === handleId));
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
    const nameOf = (nodeId: string, id: string | null) => {
      const name = findRecordField(this.nodesById().get(nodeId), id)?.name;
      return `${this.nodeLabel(nodeId)}${name ? ` (${name})` : ''}`;
    };
    const { nodeId, handleId } = snapTarget;
    const target = nameOf(nodeId, handleId);
    this.announce(
      this.t.connectFrom(
        nameOf(current.fromNodeId, current.fromHandleId),
        handleId && target === this.nodeLabel(nodeId)
          ? `${target} (${handleId})`
          : target,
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
          this.isSelectable(edge) &&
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

  // Commands and context menu

  /** Adds commands, or changes the ones of the flow. `<n-flow>` calls it with its `commands` input. */
  setCommands(changes: readonly NFlowCommandChange[]): void {
    this.commandChanges.set(changes);
  }

  private commandContext(): NFlowCommandContext {
    return {
      node: this.selectedNodes()[0] ?? null,
      edge: this.selectedEdges()[0] ?? null,
      position: null,
    };
  }

  /** Whether a command exists and can run now. */
  canRunCommand(
    id: string,
    context: NFlowCommandContext = this.commandContext(),
  ): boolean {
    const command = this.commands().find((item) => item.id === id);
    return !!command && (command.enabled?.(this, context) ?? true);
  }

  /** Runs a command on the selection. Returns `false` if it cannot run now. */
  runCommand(
    id: string,
    context: NFlowCommandContext = this.commandContext(),
  ): boolean {
    if (!this.canRunCommand(id, context)) {
      return false;
    }
    this.commands()
      .find((item) => item.id === id)
      ?.run(this, context);
    return true;
  }

  /** @internal Tells the store that a component shows the context menu. */
  registerContextMenu(): () => void {
    this.contextMenuHosts.update((count) => count + 1);
    return () => this.contextMenuHosts.update((count) => count - 1);
  }

  /**
   * Opens the context menu of a node, of an edge or of the canvas. It selects
   * the node or the edge if it was not. It needs `<n-flow-context-menu>`.
   */
  openContextMenu(options: {
    nodeId?: string;
    edgeId?: string;
    /** Where it opens, in coordinates of the window. */
    clientPosition: NFlowPoint;
  }): void {
    const { nodeId, edgeId, clientPosition } = options;
    if (nodeId) {
      if (!this.nodesById().get(nodeId)?.selected) {
        this.selectNode(nodeId);
      }
    } else if (edgeId) {
      if (!this.edges().find((e) => e.id === edgeId)?.selected) {
        this.selectEdge(edgeId);
      }
    } else {
      this.clearSelection();
    }
    this.closeQuickAdd();
    this.contextMenu.set({
      target: nodeId ? 'node' : edgeId ? 'edge' : 'pane',
      context: {
        node: (nodeId && this.nodesById().get(nodeId)) || null,
        edge: this.edges().find((e) => e.id === edgeId) ?? null,
        position: this.screenToFlowPosition(clientPosition),
      },
      clientPosition,
    });
  }

  closeContextMenu(): void {
    this.contextMenu.set(null);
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

    const newNode = this.createItemNode(item, {
      x: Math.round(flowPos.x - (item.width ?? 180) / 4),
      y: Math.round(flowPos.y - 36),
    });
    const { id } = newNode;

    this.addNodes([newNode]);
    this.selectNode(id);
    this.settleNodes([id]);

    const withNode = this.nodes();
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
      // The node and the edge are one step to undo.
      this.commitConnection(connection, undefined, () =>
        this.addEdges([connection], this.nodes() !== withNode),
      );
    }

    const added = this.nodesById().get(id) ?? newNode;
    this.announceNewNode(item, added);
    return added;
  }

  private createItemNode(
    item: NFlowQuickAddItem,
    position: NFlowPoint,
    size: Partial<NFlowDimensions> = item,
  ): NFlowNode {
    // A graph that was loaded can already have nodes with these names.
    let count = 1;
    while (this.nodesById().has(`${item.id}-${count}`)) count++;
    const lanes = item.lanes && scaleLanes(item, {
      ...this.getItemSize(item),
      ...size,
    } as NFlowDimensions);
    return {
      id: `${item.id}-${count}`,
      type: item.type ?? 'default',
      position,
      width: size.width,
      height: size.height,
      data: { ...item.defaultData },
      ...(item.appearance ? { appearance: { ...item.appearance } } : {}),
      ...(item.shapePorts
        ? { shapePorts: item.shapePorts.map((port) => ({ ...port })) }
        : {}),
      ...(lanes ? { lanes } : {}),
      ...(item.record ? { record: item.record } : {}),
      ...(this.activeLayer() ? { layer: this.activeLayer()!.id } : {}),
      selected: true,
    };
  }

  private addItemNode(
    item: NFlowQuickAddItem,
    position: NFlowPoint,
    size: Partial<NFlowDimensions>,
  ): NFlowNode {
    const node = this.createItemNode(item, position, size);
    this.addNodes([node]);
    this.selectNode(node.id);
    this.settleNodes([node.id]);
    return node;
  }

  private announceNewNode(item: NFlowQuickAddItem, node: NFlowNode): void {
    this.announce(this.t.addedNode(item.label));
    this.sendCollabOp({
      type: 'node-add',
      peerId: this.localPeer()?.peerId ?? this.instanceId,
      node,
      timestamp: ++this.collabTick,
    });
  }

  /** Size that a new node of this kind has. */
  getItemSize(item: NFlowQuickAddItem): NFlowDimensions {
    const size =
      item.type === 'shape'
        ? getShapeDefinition(item.appearance?.shape, this.shapes()).size
        : undefined;
    return getNodeDimensions({
      id: '',
      type: item.type,
      lanes: item.lanes,
      record: item.record,
      data: item.defaultData,
      width: item.width ?? size?.width,
      height: item.height ?? size?.height,
    });
  }

  /**
   * Adds a node of a kind, such as one of the palette, and selects it. Returns
   * `null` if the canvas is locked.
   */
  insertItem(
    item: NFlowQuickAddItem,
    options: NFlowInsertOptions = {},
  ): NFlowNode | null {
    if (!this.interactive()) {
      return null;
    }
    const size = options.size ?? this.getItemSize(item);
    let center = options.position;
    if (!center) {
      center = this.screenToFlowPosition({
        x: this.containerOrigin().x + this.containerSize().width / 2,
        y: this.containerOrigin().y + this.containerSize().height / 2,
      });
      // Each new node goes a bit further, so it does not hide the last one.
      const positions = [...this.absolutePositions().values()];
      const isTaken = ({ x, y }: NFlowPoint) =>
        positions.some(
          (p) =>
            Math.abs(p.x - (x - size.width / 2)) < 12 &&
            Math.abs(p.y - (y - size.height / 2)) < 12,
        );
      while (isTaken(center)) {
        center = { x: center.x + 24, y: center.y + 24 };
      }
    }
    let position: NFlowPoint = {
      x: Math.round(center.x - size.width / 2),
      y: Math.round(center.y - size.height / 2),
    };
    if (this.snapToGrid()) {
      position = snapPositionToGrid(position, this.snapGrid());
    }
    // Only shapes need a size. The other nodes take the one of their content.
    const fixed = options.size || item.type === 'shape' ? size : item;
    const { id } = this.addItemNode(item, position, fixed);
    const node = this.nodesById().get(id)!;
    this.announceNewNode(item, node);
    return node;
  }

  /**
   * Lets people draw a node of this kind on the canvas. It ends when they draw
   * it, with Escape, or with `stopDrawing()`.
   */
  startDrawing(item: NFlowQuickAddItem): void {
    if (!this.interactive()) {
      return;
    }
    this.cancelConnection();
    this.closeQuickAdd();
    this.closeContextMenu();
    this.drawingState.set(item);
    this.announce(this.t.drawNode(item.label));
  }

  /** Returns whether people were going to draw. */
  stopDrawing(): boolean {
    const wasDrawing = this.drawing() !== null;
    this.drawingState.set(null);
    return wasDrawing;
  }

  /**
   * Changes several nodes in one step to undo. Changes with the same `key`
   * that follow right after, such as the ones of a number that people write,
   * go in the same step.
   */
  updateNodes(
    ids: Iterable<string>,
    change: (node: NFlowNode) => Partial<NFlowNode>,
    key?: string,
  ): void {
    const wanted = new Set(ids);
    this.recordEdit(key && `nodes ${key} ${[...wanted].join(' ')}`, () =>
      this.setNodes(
        this.nodes().map((node) => {
          if (!wanted.has(node.id)) {
            return node;
          }
          const next = { ...node, ...change(node) };
          if (next.width !== node.width || next.height !== node.height) {
            this.updateNodeDimensions(node.id, getNodeDimensions(next));
          }
          return next;
        }),
      ),
    );
  }

  /** Changes several edges in one step to undo, in the same way as `updateNodes()`. */
  updateEdges(
    ids: Iterable<string>,
    change: (edge: NFlowEdge) => Partial<NFlowEdge>,
    key?: string,
  ): void {
    const wanted = new Set(ids);
    this.recordEdit(key && `edges ${key} ${[...wanted].join(' ')}`, () =>
      this.setEdges(
        this.edges().map((edge) =>
          wanted.has(edge.id) ? { ...edge, ...change(edge) } : edge,
        ),
      ),
    );
  }

  private recordEdit(key: string | undefined, apply: () => void): void {
    const last = this.lastEdit;
    const now = Date.now();
    const continues =
      !!key &&
      last?.key === key &&
      last.nodes === this.nodes() &&
      last.edges === this.edges() &&
      now - last.time <= NUDGE_STEP_MS;
    if (!continues) {
      this.recordHistorySnapshot();
    }
    apply();
    this.lastEdit = key
      ? { key, nodes: this.nodes(), edges: this.edges(), time: now }
      : null;
  }

  private reachableNodes(): NFlowNode[] {
    const locked = this.lockedNodeIds();
    const nodes = this.visibleNodes();
    return locked.size > 0 ? nodes.filter((n) => !locked.has(n.id)) : nodes;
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
        this.reachableNodes(),
        this.absolutePositions(),
        null,
        !reverse,
      );
      if (currentId ? currentId === end?.id : reverse) {
        return null;
      }
    }
    const next = getKeyboardSelectionCycle(
      this.reachableNodes(),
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
      this.reachableNodes(),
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
    const selected = this.selectedNodes().filter((n) => this.isMovable(n));
    if (selected.length === 0) {
      return false;
    }
    const selectedSet = new Set(selected.map((n) => n.id));
    const nodesMap = this.nodesById();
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
        nextPos = this.clampInParent(nextPos, node, parent);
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
    this.settleNodes(selectedSet);
    this.lastNudge = { key, nodes: this.nodes(), time: now };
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
    return exportFlowToSvg(this.nodes(), this.edges(), {
      defaultEdgeOptions: this.defaultEdgeOptions(),
      shapes: this.shapes(),
      layers: this.layers(),
      ...options,
    });
  }

  /**
   * Draws the nodes as they look from near, without the selection and also the
   * ones out of view, while `work` copies what it needs from the element of the
   * canvas. Then everything goes back. `exportFlowImage()` uses it, and you can
   * use it with another library. With `nodeIds`, other nodes can still be on
   * the canvas, and `work` receives the ids of the ones that it should copy.
   */
  drawForExport<T>(
    work: (canvas: HTMLElement, nodeIds: ReadonlySet<string> | null) => T,
    options: { nodeIds?: Iterable<string> } = {},
  ): Promise<T> {
    const nodeIds = options.nodeIds
      ? new Set(withDescendants(options.nodeIds, this.nodes()).map(({ id }) => id))
      : null;
    const result = this.lastExport.then(async () => {
      if (!this.onDraw) {
        throw new Error('Only a flow on a page can be drawn.');
      }
      this.exportState.set({ nodeIds });
      try {
        return work(await this.onDraw(), nodeIds);
      } finally {
        this.exportState.set(null);
      }
    });
    this.lastExport = result.catch(() => undefined);
    return result;
  }

  /**
   * Opens a flow that `toObject()` gave, as an object or as the text of a file.
   * It is one step to undo. If something is wrong, nothing changes and the
   * result says what. With `repair`, it leaves that out and opens the rest.
   */
  load<
    TNodeData = Record<string, unknown>,
    TEdgeData = Record<string, unknown>,
  >(
    saved: unknown,
    options: NFlowLoadOptions = {},
  ): NFlowParseResult<TNodeData, TEdgeData> {
    const result = parseFlow<TNodeData, TEdgeData>(saved, options);
    const { flow } = result;
    if (!flow) {
      return result;
    }
    this.cancelGesture();
    this.cancelLayout();
    this.recordHistorySnapshot();
    this.setNodes(flow.nodes as unknown as NFlowNode[]);
    this.setEdges(flow.edges as unknown as NFlowEdge[]);
    this.setLayers(flow.layers ?? []);
    this.emitSelection();
    if (flow.viewport && options.viewport !== false) {
      this.setViewport(flow.viewport);
    }
    this.announce(this.t.openedFlow(flow.nodes.length, flow.edges.length));
    return result;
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
    const ids = withDescendants(nodeIds, this.nodes()).map((n) => n.id);
    if (ids.length === 0) {
      return [];
    }
    this.recordHistorySnapshot();
    const result = deleteNodesAndReconnect(
      this.nodes(),
      this.edges(),
      ids,
      (edge, edges) => !this.isOverLimit(edge, edges),
    );
    this.setNodes(result.nodes);
    this.setEdges(result.edges);
    this.emitSelection();
    this.announce(
      this.t.deletedAndReconnected(ids.length, result.reconnectedEdges.length),
    );
    return result.reconnectedEdges;
  }

  /** Whether an edge does not fit in its handles with the others. */
  private isOverLimit(edge: NFlowEdge, others: readonly NFlowEdge[]): boolean {
    return (['source', 'target'] as const).some((type) => {
      const handle = this.findConnectionHandle(edge, type);
      return (
        handle?.maxConnections !== undefined &&
        others.filter((e) => this.findConnectionHandle(e, type) === handle)
          .length >= handle.maxConnections
      );
    });
  }

  deleteSelectedAndReconnect(): NFlowEdge[] {
    const ids = this.deletableSelection();
    if (ids.length === 0) {
      if (this.interactive() && this.selectedNodes().length > 0) {
        this.announce(this.t.cannotDelete);
      }
      return [];
    }
    return this.deleteNodesAndReconnect(ids);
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
    }, { history: false });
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

  /** The whole flow as an object that goes to JSON. `load()` opens it. */
  toObject<
    TNodeData = Record<string, unknown>,
    TEdgeData = Record<string, unknown>,
  >(): NFlowSnapshot<TNodeData, TEdgeData> {
    return {
      version: N_FLOW_FORMAT_VERSION,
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
      ...(this.layers().length > 0
        ? { layers: this.layers().map((layer) => ({ ...layer })) }
        : {}),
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
    const isValidConnection = this.createConnectionCheck(
      undefined,
      origin.nodeId,
    );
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
          isValidConnection,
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
    nodeId: string,
    type: NFlowHandleType,
    handleId: string | null | undefined,
  ): NFlowHandleBounds | undefined {
    return findHandle(this.handlesByNode().get(nodeId) ?? [], type, handleId);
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
