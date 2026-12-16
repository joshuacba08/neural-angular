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
  | 'smart';

export type NFlowEdgeAnimation = 'none' | 'dash' | 'pulse' | 'both';

export type NFlowMarkerType = 'arrow' | 'arrowclosed';

export interface NFlowMarkerConfig {
  type: NFlowMarkerType;
  color?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
}

export type NFlowMarkerInput = NFlowMarkerType | NFlowMarkerConfig;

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
}

export interface NFlowNode<TData = Record<string, unknown>> {
  id: string;
  type?: string;
  position: NFlowPoint;
  data: TData;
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
  /** Prevents auto-layout and branch rearrangement from moving this node. */
  pinned?: boolean;
  selected?: boolean;
  draggable?: boolean;
  selectable?: boolean;
  connectable?: boolean;
  resizable?: boolean;
  hidden?: boolean;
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
  hidden?: boolean;
  markerStart?: NFlowMarkerInput;
  markerEnd?: NFlowMarkerInput;
  curvature?: number;
  borderRadius?: number;
  pathOffset?: number;
  strokeColor?: string;
  strokeWidth?: number;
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
}

export type NFlowValidConnectionFn = (
  connection: NFlowConnection,
) => boolean;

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
  nodes: NFlowNode<TNodeData>[];
  edges: NFlowEdge<TEdgeData>[];
  viewport: NFlowViewport;
}

export type NFlowBackgroundVariant = 'dots' | 'lines' | 'cross';

export type NFlowPanelPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface NFlowQuickAddItem {
  id: string;
  type?: string;
  label: string;
  subtitle?: string;
  category?: string;
  badge?: string;
  portTypes?: string[];
  width?: number;
  height?: number;
  defaultData: Record<string, unknown>;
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
