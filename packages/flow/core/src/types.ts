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
  | 'error';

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
