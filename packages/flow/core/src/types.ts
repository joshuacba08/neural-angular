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
  | 'simplebezier';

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

export interface NFlowHandleBounds {
  id: string | null;
  nodeId: string;
  type: NFlowHandleType;
  position: NFlowPosition;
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
  selected?: boolean;
  draggable?: boolean;
  selectable?: boolean;
  connectable?: boolean;
  hidden?: boolean;
  zIndex?: number;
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
  fromPosition: NFlowPosition;
  fromPoint: NFlowPoint;
  toPoint: NFlowPoint;
  snapTarget: NFlowSnapTarget | null;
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
