export interface NFlowPoint {
  x: number;
  y: number;
}

export interface NFlowDimensions {
  width: number;
  height: number;
}

export interface NFlowRect extends NFlowPoint, NFlowDimensions {}

export interface NFlowViewport {
  x: number;
  y: number;
  zoom: number;
}

export type NFlowPosition = 'top' | 'right' | 'bottom' | 'left';

export type NFlowHandleType = 'source' | 'target';

export type NFlowEdgeType =
  | 'bezier'
  | 'smoothstep'
  | 'step'
  | 'straight'
  | 'simplebezier'
  | 'smart'
  | 'tree';

export type NFlowEdgeAnimation = 'none' | 'dash' | 'pulse' | 'both';

/**
 * Shape at the end of an edge. `triangle`, `diamondopen` and `circleopen` are
 * hollow. `bar` and `crowfoot` stand for one and many. `one`, `zeroorone`,
 * `oneormany` and `zeroormany` also say the least that there can be.
 */
export type NFlowMarkerType =
  | 'arrow'
  | 'arrowclosed'
  | 'triangle'
  | 'diamond'
  | 'diamondopen'
  | 'circle'
  | 'circleopen'
  | 'square'
  | 'bar'
  | 'crowfoot'
  | 'one'
  | 'zeroorone'
  | 'oneormany'
  | 'zeroormany';

/** Stroke of an edge. A list has the lengths of the lines and the gaps, as in SVG. */
export type NFlowStrokeDash =
  | 'solid'
  | 'dashed'
  | 'dotted'
  | 'dashdot'
  | readonly number[];

/** Shape of the ends of a line, and of each of its dashes. */
export type NFlowLineCap = 'butt' | 'round' | 'square';

export interface NFlowMarkerConfig {
  type: NFlowMarkerType;
  color?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
}

/** End of an edge. `'none'` also takes away the one of `defaultEdgeOptions`. */
export type NFlowMarkerInput = NFlowMarkerType | 'none' | NFlowMarkerConfig;

export type NFlowExecutionStatus =
  | 'idle'
  | 'queued'
  | 'running'
  | 'success'
  | 'error'
  | 'skipped';

export interface NFlowNodeExecutionTelemetry {
  nodeId: string;
  status: NFlowExecutionStatus;
  startedAt?: number;
  finishedAt?: number;
  latencyMs?: number;
  tokens?: number;
  promptTokens?: number;
  completionTokens?: number;
  costUsd?: number;
  progress?: number;
  inputPayload?: unknown;
  outputPayload?: unknown;
  error?: string;
  model?: string;
  metadata?: Record<string, unknown>;
}

export interface NFlowEdgeExecutionTelemetry {
  edgeId: string;
  status: NFlowExecutionStatus;
  /** True while a payload pulse is actively traversing this edge. */
  active?: boolean;
  payload?: unknown;
  payloadLabel?: string;
  tokens?: number;
  bytes?: number;
  latencyMs?: number;
  transferredAt?: number;
  transferCount?: number;
}

export type NFlowExecutionEventKind =
  | 'run-start'
  | 'node-status'
  | 'edge-transfer'
  | 'run-complete'
  | 'run-error';

export interface NFlowExecutionEvent {
  id: string;
  timestamp: number;
  kind: NFlowExecutionEventKind;
  label?: string;
  nodeId?: string;
  edgeId?: string;
  status?: NFlowExecutionStatus;
  latencyMs?: number;
  tokens?: number;
  promptTokens?: number;
  completionTokens?: number;
  costUsd?: number;
  progress?: number;
  inputPayload?: unknown;
  outputPayload?: unknown;
  payload?: unknown;
  payloadLabel?: string;
  model?: string;
  error?: string;
}

export interface NFlowExecutionTrace {
  runId: string;
  name?: string;
  startedAt: number;
  finishedAt?: number;
  status: NFlowExecutionStatus;
  events: NFlowExecutionEvent[];
}

export interface NFlowExecutionState {
  runId: string | null;
  status: NFlowExecutionStatus;
  nodeTelemetry: Record<string, NFlowNodeExecutionTelemetry>;
  edgeTelemetry: Record<string, NFlowEdgeExecutionTelemetry>;
  stepIndex: number;
  totalSteps: number;
  activeEvent: NFlowExecutionEvent | null;
}

export interface NFlowExecutionSummary {
  totalNodes: number;
  succeeded: number;
  running: number;
  errored: number;
  queued: number;
  skipped: number;
  totalLatencyMs: number;
  totalTokens: number;
  totalCostUsd: number;
  edgeTransfers: number;
}

export type NFlowDiffStatus = 'added' | 'removed' | 'modified' | 'unchanged';

export interface NFlowNodeDiff {
  id: string;
  status: NFlowDiffStatus;
  changedFields: string[];
  before?: NFlowNode;
  after?: NFlowNode;
}

export interface NFlowEdgeDiff {
  id: string;
  status: NFlowDiffStatus;
  changedFields: string[];
  before?: NFlowEdge;
  after?: NFlowEdge;
}

export interface NFlowGraphDiffSummary {
  addedNodes: number;
  removedNodes: number;
  modifiedNodes: number;
  unchangedNodes: number;
  addedEdges: number;
  removedEdges: number;
  modifiedEdges: number;
  unchangedEdges: number;
  hasChanges: boolean;
}

export interface NFlowGraphDiff {
  nodes: Record<string, NFlowNodeDiff>;
  edges: Record<string, NFlowEdgeDiff>;
  removedNodeItems: NFlowNode[];
  removedEdgeItems: NFlowEdge[];
  summary: NFlowGraphDiffSummary;
}

export interface NFlowHandleBounds {
  id: string | null;
  nodeId: string;
  type: NFlowHandleType;
  position: NFlowPosition;
  /** Optional semantic data contract for typed port compatibility (e.g. 'prompt', 'json', 'media', 'any'). */
  portType?: string;
  /** Offset from the node's top-left corner in unscaled flow coordinates. */
  x: number;
  /** Offset from the node's top-left corner in unscaled flow coordinates. */
  y: number;
  width: number;
  height: number;
  isConnectable: boolean;
  /** Most edges that the handle takes. Without it there is no limit. */
  maxConnections?: number;
}

/** Shapes that every flow has. */
export type NFlowBuiltInShape =
  | 'rectangle'
  | 'rounded'
  | 'pill'
  | 'circle'
  | 'ellipse'
  | 'diamond'
  | 'hexagon'
  | 'octagon'
  | 'triangle'
  | 'parallelogram'
  | 'trapezoid'
  | 'subroutine'
  | 'cylinder'
  | 'document'
  | 'note'
  | 'cloud';

/** One of the shapes of the flow, or the name of one of yours. */
export type NFlowNodeShape = NFlowBuiltInShape | (string & {});

export interface NFlowNodeAppearance {
  shape?: NFlowNodeShape;
  /** Six-digit hexadecimal color of the outline, including #. */
  color?: string;
  /** Six-digit hexadecimal color inside the outline. The text is black or white to be read on it. */
  fill?: string;
  /** Default: 1.5. */
  strokeWidth?: number;
  strokeDash?: NFlowStrokeDash;
}

/** A symbol of your own for the nodes of type `shape`. */
export interface NFlowShapeDefinition {
  /** Name that goes in `appearance.shape`. With the name of a shape of the flow, it replaces it. */
  readonly name: string;
  /** Text in the palette and in the pickers. Default: `name`. */
  readonly label?: string;
  /** Group of the palette. */
  readonly category?: string;
  /**
   * Closed outline: the `d` of an SVG path, which stretches to the size of the
   * node, or a function that draws it for a size.
   */
  readonly path: string | ((size: NFlowDimensions) => string);
  /** Lines inside the outline, in the same way. They have no fill. */
  readonly details?: string | ((size: NFlowDimensions) => string);
  /** Width and height of the area where the paths are drawn. Default: `[100, 100]`. */
  readonly viewBox?: readonly [number, number];
  /** Does not stretch the paths. */
  readonly keepAspectRatio?: boolean;
  /** Size of a new node. */
  readonly size?: NFlowDimensions;
  /** Middle of the text, from 0 (top) to 1 (bottom). Default: 0.5. */
  readonly textCenter?: number;
  /** Puts the text out of the shape, above or below it, for the small ones. */
  readonly textSide?: 'top' | 'bottom';
  /** Handles of the nodes that do not have `shapePorts`. */
  readonly ports?: readonly NFlowShapePort[];
}

export interface NFlowShapePort {
  id: string;
  type: NFlowHandleType;
  label?: string;
  portType?: string;
  /** Side of the shape. By default, targets are on the left and sources on the right. */
  position?: NFlowPosition;
}

/** A phase of a node with lanes. It crosses all of them. */
export interface NFlowPhase {
  readonly id: string;
  readonly label: string;
  /** Width, or height if the lanes are columns. */
  readonly size: number;
}

/** A lane of a node with lanes. */
export interface NFlowLane extends NFlowPhase {
  /** Height, or width if the lanes are columns. */
  readonly size: number;
  /** Color of the strip with its name. */
  readonly color?: string;
}

/** Lanes of a node of type `lanes`. The nodes inside have its id in `parentId`. */
export interface NFlowLanes {
  /** `horizontal` lanes are rows, and `vertical` ones are columns. Default: `'horizontal'`. */
  readonly direction?: 'horizontal' | 'vertical';
  readonly lanes: readonly NFlowLane[];
  readonly phases?: readonly NFlowPhase[];
}

/** A field of a table, or a field or a method of a class. */
export interface NFlowRecordField {
  /** The edges of the field have it in `sourceHandle` or `targetHandle`. */
  readonly id: string;
  readonly name: string;
  readonly type?: string;
  /** In a table, what the field is for. */
  readonly key?: 'primary' | 'foreign' | 'both';
  /** In a table, the field can be empty. */
  readonly optional?: boolean;
  /** In a class, who can use it: `+`, `-`, `#` or `~`. */
  readonly visibility?: 'public' | 'private' | 'protected' | 'package';
  /** What goes between the parentheses of a method. */
  readonly parameters?: string;
  /** It belongs to the class, and it is underlined. */
  readonly static?: boolean;
  /** It has no code, and it is in italics. */
  readonly abstract?: boolean;
}

/** What a node of type `entity` or `class` has inside. Its name is in `data.title`. */
export interface NFlowRecord {
  readonly fields: readonly NFlowRecordField[];
  /** Only a class has them. Without them, the node is a table. */
  readonly methods?: readonly NFlowRecordField[];
  /** Kind of class, such as `interface`. It goes above the name, as «interface». */
  readonly stereotype?: string;
  /** The name of the class is in italics. */
  readonly abstract?: boolean;
}

/** A layer of the canvas. The last one of the list is in front. */
export interface NFlowLayer {
  readonly id: string;
  readonly label: string;
  /** With `false`, its nodes and edges are not on the canvas. */
  readonly visible?: boolean;
  /** Its nodes and edges cannot be selected, moved or deleted. */
  readonly locked?: boolean;
}

export interface NFlowNode<TData = Record<string, unknown>> {
  id: string;
  type?: string;
  position: NFlowPoint;
  data: TData;
  /** Look of a node of type `shape`. */
  appearance?: NFlowNodeAppearance;
  /** Handles of a node of type `shape`, in order. */
  shapePorts?: NFlowShapePort[];
  /**
   * Lanes and phases of a node of type `lanes`. Their sizes give the size of the
   * node, and its `width` (or `height`, in columns) only counts without phases.
   */
  lanes?: NFlowLanes;
  /**
   * Fields of a node of type `entity` or `class`. They give the node its height,
   * and also its width if it has no `width`.
   */
  record?: NFlowRecord;
  /** Id of its layer. Without one, it is in the layer of its group. */
  layer?: string;
  width?: number;
  height?: number;
  /** Optional parent group node ID. When set, `position` is relative to the parent's top-left corner. */
  parentId?: string;
  /** Clamps child movement inside its parent container bounds when set to `'parent'`. */
  extent?: 'parent' | null;
  /** Automatically expands the parent group when a child moves beyond its inner padding. */
  expandParent?: boolean;
  /** Collapses a group node, hiding its descendants and re-anchoring external edges to the group. */
  collapsed?: boolean;
  /** Size that a collapsed group gets back when it opens. The flow writes it. */
  expandedSize?: NFlowDimensions;
  /** Prevents auto-layout and branch rearrangement from moving this node. */
  pinned?: boolean;
  selected?: boolean;
  draggable?: boolean;
  selectable?: boolean;
  connectable?: boolean;
  resizable?: boolean;
  /** Set it to `false` so people cannot delete the node, nor a group that contains it. */
  deletable?: boolean;
  hidden?: boolean;
  /** Level in the stack. Nodes with a higher number are in front. */
  zIndex?: number;
  status?: NFlowExecutionStatus;
  sourcePosition?: NFlowPosition;
  targetPosition?: NFlowPosition;
  className?: string;
  ariaLabel?: string;
}

export interface NFlowEdge<TData = Record<string, unknown>> {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  type?: NFlowEdgeType;
  label?: string;
  /** Text next to the source node. */
  startLabel?: string;
  /** Text next to the target node. */
  endLabel?: string;
  /** Place of `label` along the line, from 0 (source) to 1 (target). By default it goes where it fits best. */
  labelPosition?: number;
  /**
   * The line goes between the nearest sides of the two nodes, and not between
   * their handles. `'horizontal'` only uses the left and right sides, and
   * `'vertical'` the other two. On a node with several handles, an end with a
   * handle id stays in it.
   */
  floating?: boolean | 'horizontal' | 'vertical';
  /** User-editable intermediate control points in flow space. */
  waypoints?: NFlowPoint[];
  animated?: boolean;
  animation?: NFlowEdgeAnimation;
  pulseColor?: string;
  pulseDuration?: number;
  /** Prevents auto-layout and branch rearrangement from moving this node. */
  pinned?: boolean;
  selected?: boolean;
  selectable?: boolean;
  /** Set it to `false` so people cannot delete the edge. It still goes away with its nodes. */
  deletable?: boolean;
  hidden?: boolean;
  /** Id of its layer. Without one, it is in the layer that its two nodes share. */
  layer?: string;
  markerStart?: NFlowMarkerInput;
  markerEnd?: NFlowMarkerInput;
  curvature?: number;
  borderRadius?: number;
  pathOffset?: number;
  strokeColor?: string;
  strokeWidth?: number;
  strokeDash?: NFlowStrokeDash;
  /** Default: `'round'`. */
  lineCap?: NFlowLineCap;
  zIndex?: number;
  data?: TData;
  className?: string;
  ariaLabel?: string;
}

export interface NFlowDefaultEdgeOptions {
  type?: NFlowEdgeType;
  animated?: boolean;
  animation?: NFlowEdgeAnimation;
  pulseColor?: string;
  pulseDuration?: number;
  markerStart?: NFlowMarkerInput;
  markerEnd?: NFlowMarkerInput;
  curvature?: number;
  borderRadius?: number;
  pathOffset?: number;
  strokeColor?: string;
  strokeWidth?: number;
  strokeDash?: NFlowStrokeDash;
  lineCap?: NFlowLineCap;
}

export interface NFlowConnection {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

export interface NFlowSnapTarget {
  nodeId: string;
  handleId: string | null;
  handleType: NFlowHandleType;
  portType?: string;
  position: NFlowPosition;
  point: NFlowPoint;
  distance: number;
  valid: boolean;
  connection: NFlowConnection;
}

export interface NFlowConnectionState {
  fromNodeId: string;
  fromHandleId: string | null;
  fromHandleType: NFlowHandleType;
  fromPortType?: string;
  fromPosition: NFlowPosition;
  fromPoint: NFlowPoint;
  toPoint: NFlowPoint;
  snapTarget: NFlowSnapTarget | null;
  /** Present when reconnecting an existing edge endpoint instead of creating a new edge. */
  reconnectingEdgeId?: string;
  reconnectingEnd?: 'source' | 'target';
}

export interface NFlowConnectionDropEvent {
  fromNodeId: string;
  fromHandleId: string | null;
  fromHandleType: NFlowHandleType;
  fromPortType?: string;
  flowPosition: NFlowPoint;
  screenPosition: NFlowPoint;
}

export interface NFlowProximityCandidate {
  connection: NFlowConnection;
  sourcePoint: NFlowPoint;
  targetPoint: NFlowPoint;
  sourcePosition: NFlowPosition;
  targetPosition: NFlowPosition;
  distance: number;
}

export type NFlowLodLevel = 'full' | 'simplified' | 'minimal';

export interface NFlowLodThresholds {
  /** Zoom level below which nodes switch from `'full'` to `'simplified'`. Default: 0.55 */
  simplified: number;
  /** Zoom level below which nodes switch from `'simplified'` to `'minimal'`. Default: 0.28 */
  minimal: number;
}

export interface NFlowPerformanceStats {
  totalNodes: number;
  renderedNodes: number;
  culledNodes: number;
  totalEdges: number;
  renderedEdges: number;
  lodLevel: NFlowLodLevel;
  edgeRenderer: 'svg' | 'canvas';
}

export interface NFlowHelperLine {
  orientation: 'horizontal' | 'vertical';
  /** Coordinate on the perpendicular axis (y for horizontal, x for vertical). */
  position: number;
  start: number;
  end: number;
  distance?: number;
}

export type NFlowLayoutDirection = 'LR' | 'RL' | 'TB' | 'BT';

export interface NFlowLayoutOptions {
  direction?: NFlowLayoutDirection;
  /** Gap between sibling nodes in the same layer. Default: 64 */
  nodeSep?: number;
  /** Gap between consecutive layers. Default: 120 */
  rankSep?: number;
  /** Starting coordinate offset for the laid-out graph. Default: { x: 40, y: 40 } */
  origin?: NFlowPoint;
  /** Columns of a grid. By default, the grid is a bit wider than it is high. */
  columns?: number;
  /** Field of `node.data` with the date or the number that puts the nodes of a timeline in order. */
  timeKey?: string;
  /** Steps of the layout with forces. More steps take longer and look better. */
  iterations?: number;
}

/** A node for a layout. Its size is the one on the canvas. */
export interface NFlowLayoutNode extends NFlowDimensions {
  readonly id: string;
  /** Where its top left corner is now. */
  readonly position: NFlowPoint;
  /** Whether it stays where it is, because it is pinned or its layer is locked. */
  readonly pinned?: boolean;
  readonly data?: Readonly<Record<string, unknown>>;
}

export interface NFlowLayoutEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
}

/**
 * What a layout arranges: the nodes of the canvas, or the ones of a group. The
 * edges of what is inside a node come as edges of that node.
 */
export interface NFlowLayoutGraph {
  readonly nodes: readonly NFlowLayoutNode[];
  readonly edges: readonly NFlowLayoutEdge[];
}

export interface NFlowLayoutResult {
  /** Top left corner of each node. The flow then moves the whole drawing to its place. */
  readonly positions: ReadonlyMap<string, NFlowPoint>;
  /** Sides where the connections leave and get to the nodes. */
  readonly sides?: {
    readonly source: NFlowPosition;
    readonly target: NFlowPosition;
  };
  /** New value of `floating` for the edges. Without it, they stay as they are. */
  readonly floating?: NFlowEdge['floating'];
}

/**
 * Finds a place for each node. It can take its time and return a promise.
 * `signal` tells it to stop.
 */
export type NFlowLayout = (
  graph: NFlowLayoutGraph,
  options: NFlowLayoutOptions,
  signal: AbortSignal,
) => NFlowLayoutResult | Promise<NFlowLayoutResult>;

/** A layout that people can choose in the controls and in the context menu. */
export interface NFlowLayoutChoice {
  readonly id: string;
  /** The ones of `@neuralangular/angular-flow/layouts` have a name in each language. */
  readonly label?: string;
  readonly layout: NFlowLayout;
  readonly options?: NFlowLayoutOptions;
}

export type NFlowValidConnectionFn = (
  connection: NFlowConnection,
) => boolean;

/**
 * Decides if a connection that somebody has made stays. It can ask a server or
 * the person, and return a promise. `oldEdge` is the edge that changes, when it
 * is not a new one.
 */
export type NFlowApproveConnectionFn = (
  connection: NFlowConnection,
  oldEdge?: NFlowEdge,
) => boolean | Promise<boolean>;

export interface NFlowPathParams {
  sourceX: number;
  sourceY: number;
  sourcePosition?: NFlowPosition;
  targetX: number;
  targetY: number;
  targetPosition?: NFlowPosition;
  curvature?: number;
  borderRadius?: number;
  offset?: number;
}

export interface NFlowPathResult {
  path: string;
  labelX: number;
  labelY: number;
  offsetX: number;
  offsetY: number;
  /** Corners of the line, if it is made of straight parts. */
  points?: readonly NFlowPoint[];
}

export interface NFlowFitViewOptions {
  padding?: number;
  minZoom?: number;
  maxZoom?: number;
  includeHiddenNodes?: boolean;
}

export type NFlowNodeChange<TData = Record<string, unknown>> =
  | { type: 'position'; id: string; position: NFlowPoint }
  | { type: 'dimensions'; id: string; dimensions: NFlowDimensions }
  | { type: 'select'; id: string; selected: boolean }
  | { type: 'remove'; id: string }
  | { type: 'add'; item: NFlowNode<TData> }
  | { type: 'replace'; id: string; item: NFlowNode<TData> };

export type NFlowEdgeChange<TData = Record<string, unknown>> =
  | { type: 'select'; id: string; selected: boolean }
  | { type: 'remove'; id: string }
  | { type: 'add'; item: NFlowEdge<TData> }
  | { type: 'replace'; id: string; item: NFlowEdge<TData> };

export interface NFlowSnapshot<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
> {
  /** Version of the format, for when `parseFlow()` or `load()` reads it. */
  version: number;
  nodes: NFlowNode<TNodeData>[];
  edges: NFlowEdge<TEdgeData>[];
  viewport: NFlowViewport;
  /** Only if the flow has layers. */
  layers?: NFlowLayer[];
}

export type NFlowBackgroundVariant = 'dots' | 'lines' | 'cross';

export type NFlowPanelPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

/** A kind of node that people can add, from the quick add menu or the palette. */
export interface NFlowQuickAddItem {
  id: string;
  type?: string;
  label: string;
  subtitle?: string;
  category?: string;
  badge?: string;
  /** Other words that find it. */
  keywords?: readonly string[];
  /** Icon of the palette, as the `d` of a path with lines in an area of 24 by 24. */
  icon?: string;
  portTypes?: string[];
  width?: number;
  height?: number;
  /** Look of a node of type `shape`. */
  appearance?: NFlowNodeAppearance;
  shapePorts?: NFlowShapePort[];
  /** Lanes of a node of type `lanes`. */
  lanes?: NFlowLanes;
  /** Fields of a node of type `entity` or `class`. */
  record?: NFlowRecord;
  defaultData?: Record<string, unknown>;
}

export interface NFlowRemotePeer {
  peerId: string;
  name: string;
  color: string;
  cursor?: NFlowPoint;
  selectedNodeIds?: string[];
  lastSeen: number;
}

export type NFlowCollabOp =
  | { type: 'peer-presence'; peer: NFlowRemotePeer; timestamp: number }
  | { type: 'peer-leave'; peerId: string; timestamp: number }
  | {
      type: 'node-move';
      peerId: string;
      nodeId: string;
      position: NFlowPoint;
      /** Node that contains it now, or `null` for none. Without it, it is the same as before. */
      parentId?: string | null;
      timestamp: number;
    }
  | { type: 'node-add'; peerId: string; node: NFlowNode; timestamp: number }
  | { type: 'node-remove'; peerId: string; nodeId: string; timestamp: number }
  | {
      type: 'node-data';
      peerId: string;
      nodeId: string;
      patch: Record<string, unknown>;
      timestamp: number;
    }
  | { type: 'edge-add'; peerId: string; edge: NFlowEdge; timestamp: number }
  | { type: 'edge-remove'; peerId: string; edgeId: string; timestamp: number }
  | {
      type: 'snapshot-sync';
      peerId: string;
      nodes: NFlowNode[];
      edges: NFlowEdge[];
      timestamp: number;
    };

export interface NFlowCollabAdapter {
  connect(onOperation: (op: NFlowCollabOp) => void): void;
  send(op: NFlowCollabOp): void;
  disconnect(): void;
}

export type NFlowDirection = 'up' | 'down' | 'left' | 'right';

export interface NFlowSubflowPort {
  id: string;
  name: string;
  direction: 'input' | 'output';
  internalNodeId: string;
  internalHandleId?: string | null;
  portType?: string;
}

export interface NFlowSubflowDefinition {
  id: string;
  name: string;
  description?: string;
  version: string;
  inputs: NFlowSubflowPort[];
  outputs: NFlowSubflowPort[];
  nodes: NFlowNode[];
  edges: NFlowEdge[];
  width: number;
  height: number;
}

export interface NFlowSubflowInstanceData extends Record<string, unknown> {
  subflowId: string;
  name: string;
  description?: string;
  inputs: NFlowSubflowPort[];
  outputs: NFlowSubflowPort[];
  nodeCount: number;
  instanceIndex?: number;
}

export type NFlowTriggerKind = 'schedule' | 'webhook' | 'event';

export interface NFlowTriggerConfig extends Record<string, unknown> {
  id?: string;
  kind: NFlowTriggerKind;
  name: string;
  description?: string;
  /** Cron expression when kind === 'schedule' (e.g. '0 * * * *'). */
  cron?: string;
  /** HTTP method when kind === 'webhook'. */
  method?: 'GET' | 'POST' | 'PUT';
  /** Endpoint path when kind === 'webhook' (e.g. '/hooks/orders'). */
  path?: string;
  /** Event topic name when kind === 'event' (e.g. 'order.created'). */
  eventName?: string;
  /** Dot-path inside the incoming payload used for idempotent deduplication (e.g. 'order.id'). */
  deduplicationKeyPath?: string;
  /** Deduplication TTL window in milliseconds. */
  deduplicationWindowMs?: number;
  /** Sample payload used for live mapping previews and playground testing. */
  samplePayload?: Record<string, unknown>;
}

export interface NFlowCredentialRef {
  /** Logical secret name resolved by the host application at runtime (never plaintext). */
  refName: string;
  scheme?: 'bearer' | 'api-key' | 'basic' | 'header';
  headerName?: string;
  description?: string;
}

export interface NFlowRetryPolicy {
  maxAttempts: number;
  initialDelayMs: number;
  backoffFactor?: number;
  retryOnStatuses?: number[];
}

export type NFlowFieldTransform =
  | 'trim'
  | 'lowercase'
  | 'uppercase'
  | 'number'
  | 'string'
  | 'boolean';

export interface NFlowFieldMapping {
  targetPath: string;
  sourcePath?: string;
  template?: string;
  fallback?: unknown;
  transform?: NFlowFieldTransform;
}

export interface NFlowHttpIntegrationConfig extends Record<string, unknown> {
  name: string;
  description?: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  credentialRef?: NFlowCredentialRef;
  headers?: Record<string, string>;
  fieldMappings: NFlowFieldMapping[];
  retryPolicy?: NFlowRetryPolicy;
  deduplicationKeyPath?: string;
  deduplicationWindowMs?: number;
  sampleResponse?: Record<string, unknown>;
}

export interface NFlowFieldMappingPreview {
  targetPath: string;
  sourcePath?: string;
  sourceValue: unknown;
  mappedValue: unknown;
  usedFallback: boolean;
  missing: boolean;
}

export interface NFlowHttpRequestPreview {
  method: NFlowHttpIntegrationConfig['method'];
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  fieldPreviews: NFlowFieldMappingPreview[];
  deduplicationKey: string | null;
}

export interface NFlowDeduplicationRecord {
  key: string;
  nodeId: string;
  status: 'created' | 'deduplicated' | 'failed';
  attempts: number;
  statusCode?: number;
  recordId?: string;
  timestamp: number;
}

export type NFlowCodeFieldType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'object'
  | 'array'
  | 'any';

export interface NFlowCodeSchemaField {
  name: string;
  type: NFlowCodeFieldType;
  required?: boolean;
  description?: string;
}

export interface NFlowCodeSandboxLimits {
  timeoutMs: number;
  maxMemoryMb: number;
  allowNetwork: boolean;
  allowedHosts?: string[];
}

export interface NFlowCodeFixtureTest {
  id: string;
  name: string;
  input: Record<string, unknown>;
  expectedOutput: Record<string, unknown>;
}

export interface NFlowCodeModuleVersion {
  moduleId: string;
  version: string;
  name: string;
  language: 'typescript' | 'javascript';
  source: string;
  inputs: NFlowCodeSchemaField[];
  outputs: NFlowCodeSchemaField[];
  tests: NFlowCodeFixtureTest[];
  limits: NFlowCodeSandboxLimits;
  pinned?: boolean;
  checksum?: string;
  notes?: string;
}

export interface NFlowCodeNodeData extends Record<string, unknown> {
  moduleId: string;
  name: string;
  version: string;
  pinnedVersion?: string;
  language: 'typescript' | 'javascript';
  inputs: NFlowCodeSchemaField[];
  outputs: NFlowCodeSchemaField[];
  limits: NFlowCodeSandboxLimits;
  lastTestSummary?: {
    passed: number;
    total: number;
    version: string;
  };
}

export interface NFlowCodeRunnerRequest {
  module: NFlowCodeModuleVersion;
  input: Record<string, unknown>;
  limits: NFlowCodeSandboxLimits;
}

export interface NFlowCodeRunnerResponse {
  output?: Record<string, unknown>;
  durationMs: number;
  memoryMb?: number;
  networkBlockedCount?: number;
  logs?: string[];
  error?: string;
}

export interface NFlowCodeRunner {
  execute(request: NFlowCodeRunnerRequest): Promise<NFlowCodeRunnerResponse>;
}

export interface NFlowCodeExecutionResult {
  status: 'success' | 'error';
  moduleId: string;
  version: string;
  output?: Record<string, unknown>;
  durationMs: number;
  memoryMb?: number;
  networkBlockedCount?: number;
  logs?: string[];
  validationErrors?: string[];
  error?: string;
}

export interface NFlowCodeFixtureResult {
  testId: string;
  name: string;
  passed: boolean;
  durationMs: number;
  actualOutput?: Record<string, unknown>;
  expectedOutput: Record<string, unknown>;
  error?: string;
}

export interface NFlowCodeTestSuiteResult {
  moduleId: string;
  version: string;
  passed: number;
  failed: number;
  total: number;
  allPassed: boolean;
  results: NFlowCodeFixtureResult[];
}
