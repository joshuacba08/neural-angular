import { Injectable, computed, inject, signal } from '@angular/core';
import {
  DEFAULT_NODE_DIMENSIONS,
  addEdge,
  calculateFitViewViewport,
  clamp,
  findNearestMagneticHandle,
  flowToScreenPosition,
  getEdgePath,
  getHandleAnchorPoint,
  getNodeDimensions,
  getNodesBounds,
  rectsIntersect,
  screenToFlowPosition,
  snapPositionToGrid,
  zoomAtPoint,
  type NFlowConnection,
  type NFlowConnectionState,
  type NFlowDefaultEdgeOptions,
  type NFlowDimensions,
  type NFlowEdge,
  type NFlowEdgeAnimation,
  type NFlowEdgeType,
  type NFlowFitViewOptions,
  type NFlowHandleBounds,
  type NFlowHandleType,
  type NFlowMarkerConfig,
  type NFlowMarkerInput,
  type NFlowNode,
  type NFlowPoint,
  type NFlowPosition,
  type NFlowRect,
  type NFlowSnapshot,
  type NFlowSnapTarget,
  type NFlowValidConnectionFn,
  type NFlowViewport,
} from '@neuralangular/angular-flow/core';

export interface NFlowResolvedEdge {
  readonly edge: NFlowEdge;
  readonly path: string;
  readonly labelX: number;
  readonly labelY: number;
  readonly sourceX: number;
  readonly sourceY: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly animation: NFlowEdgeAnimation;
  readonly pulseColor: string;
  readonly pulseDuration: number;
  readonly strokeColor: string;
  readonly strokeWidth: number;
  readonly selected: boolean;
  readonly hovered: boolean;
  readonly markerStartId: string | null;
  readonly markerEndId: string | null;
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

let storeInstanceCounter = 0;

@Injectable()
export class NFlowStore {
  readonly instanceId = `nf-${++storeInstanceCounter}`;

  // Core reactive state
  readonly nodes = signal<NFlowNode[]>([]);
  readonly edges = signal<NFlowEdge[]>([]);
  readonly viewport = signal<NFlowViewport>({ x: 0, y: 0, zoom: 1 });
  readonly containerSize = signal<NFlowDimensions>({ width: 0, height: 0 });
  readonly containerOrigin = signal<NFlowPoint>({ x: 0, y: 0 });

  // Configuration signals synced from <n-flow>
  readonly minZoom = signal(0.2);
  readonly maxZoom = signal(3);
  readonly snapToGrid = signal(false);
  readonly snapGrid = signal<readonly [number, number]>([16, 16]);
  readonly connectionRadius = signal(36);
  readonly connectionLineType = signal<NFlowEdgeType>('bezier');
  readonly connectionMode = signal<'strict' | 'loose'>('strict');
  readonly allowSelfConnections = signal(false);
  readonly defaultEdgeOptions = signal<NFlowDefaultEdgeOptions>({});
  readonly isValidConnection = signal<NFlowValidConnectionFn | undefined>(
    undefined,
  );
  readonly interactive = signal(true);
  readonly autoConnect = signal(true);

  // Runtime interaction state
  readonly nodeMeasurements = signal<ReadonlyMap<string, NFlowDimensions>>(
    new Map(),
  );
  readonly handles = signal<ReadonlyMap<string, NFlowHandleBounds>>(new Map());
  readonly draggingNodeIds = signal<ReadonlySet<string>>(new Set());
  readonly connectionState = signal<NFlowConnectionState | null>(null);
  readonly selectionBox = signal<NFlowRect | null>(null);
  readonly hoveredEdgeId = signal<string | null>(null);
  readonly isPanning = signal(false);

  // External host sync hooks wired by <n-flow>
  private onNodesCommit?: (nodes: NFlowNode[]) => void;
  private onEdgesCommit?: (edges: NFlowEdge[]) => void;
  private onViewportCommit?: (viewport: NFlowViewport) => void;
  private onSelectionCommit?: (selection: {
    nodes: NFlowNode[];
    edges: NFlowEdge[];
  }) => void;
  private onConnectCommit?: (connection: NFlowConnection) => void;
  private onConnectStartCommit?: (origin: {
    nodeId: string;
    handleId: string | null;
    handleType: NFlowHandleType;
  }) => void;
  private onConnectEndCommit?: (
    connection: NFlowConnection | null,
  ) => void;

  // Derived signals
  readonly nodesById = computed(() => {
    const map = new Map<string, NFlowNode>();
    for (const node of this.nodes()) {
      map.set(node.id, node);
    }
    return map;
  });

  readonly visibleNodes = computed(() =>
    this.nodes().filter((node) => !node.hidden),
  );

  readonly selectedNodes = computed(() =>
    this.nodes().filter((node) => node.selected),
  );

  readonly selectedEdges = computed(() =>
    this.edges().filter((edge) => edge.selected),
  );

  readonly nodesBounds = computed(() =>
    getNodesBounds(this.nodes(), this.nodeMeasurements()),
  );

  readonly resolvedEdgesAndMarkers = computed(() => {
    const nodesMap = this.nodesById();
    const measured = this.nodeMeasurements();
    const handleMap = this.handles();
    const defaults = this.defaultEdgeOptions();
    const hoveredId = this.hoveredEdgeId();
    const markerMap = new Map<string, NFlowResolvedMarker>();
    const resolved: NFlowResolvedEdge[] = [];

    for (const edge of this.edges()) {
      if (edge.hidden) {
        continue;
      }

      const sourceNode = nodesMap.get(edge.source);
      const targetNode = nodesMap.get(edge.target);
      if (!sourceNode || !targetNode || sourceNode.hidden || targetNode.hidden) {
        continue;
      }

      const sourceDims = getNodeDimensions(sourceNode, measured);
      const targetDims = getNodeDimensions(targetNode, measured);

      const sourceHandle = this.findHandleForEdge(
        handleMap,
        edge.source,
        'source',
        edge.sourceHandle,
      );
      const targetHandle = this.findHandleForEdge(
        handleMap,
        edge.target,
        'target',
        edge.targetHandle,
      );

      const sourcePosition: NFlowPosition =
        sourceHandle?.position ?? sourceNode.sourcePosition ?? 'right';
      const targetPosition: NFlowPosition =
        targetHandle?.position ?? targetNode.targetPosition ?? 'left';

      const sourcePoint = getHandleAnchorPoint(
        sourceNode.position,
        sourceDims,
        sourcePosition,
        sourceHandle,
      );
      const targetPoint = getHandleAnchorPoint(
        targetNode.position,
        targetDims,
        targetPosition,
        targetHandle,
      );

      const edgeType: NFlowEdgeType = edge.type ?? defaults.type ?? 'bezier';
      const pathResult = getEdgePath(edgeType, {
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

      const selected = Boolean(edge.selected);
      const hovered = hoveredId === edge.id;
      const baseColor =
        edge.strokeColor ??
        defaults.strokeColor ??
        'var(--nf-edge-stroke, rgba(138, 180, 248, 0.48))';
      const activeColor = selected
        ? 'var(--nf-edge-stroke-selected, #669df6)'
        : hovered
          ? 'var(--nf-edge-stroke-hover, #8ab4f8)'
          : baseColor;

      const animation: NFlowEdgeAnimation =
        edge.animation ??
        defaults.animation ??
        (edge.animated || defaults.animated ? 'dash' : 'none');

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
        animation,
        pulseColor:
          edge.pulseColor ??
          defaults.pulseColor ??
          'var(--nf-edge-pulse-color, #669df6)',
        pulseDuration: edge.pulseDuration ?? defaults.pulseDuration ?? 2.2,
        strokeColor: activeColor,
        strokeWidth: edge.strokeWidth ?? defaults.strokeWidth ?? 2,
        selected,
        hovered,
        markerStartId,
        markerEndId,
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
    onConnectStartCommit?: (origin: {
      nodeId: string;
      handleId: string | null;
      handleType: NFlowHandleType;
    }) => void;
    onConnectEndCommit?: (connection: NFlowConnection | null) => void;
  }): void {
    this.onNodesCommit = callbacks.onNodesCommit;
    this.onEdgesCommit = callbacks.onEdgesCommit;
    this.onViewportCommit = callbacks.onViewportCommit;
    this.onSelectionCommit = callbacks.onSelectionCommit;
    this.onConnectCommit = callbacks.onConnectCommit;
    this.onConnectStartCommit = callbacks.onConnectStartCommit;
    this.onConnectEndCommit = callbacks.onConnectEndCommit;
  }

  /** @internal */
  syncExternalNodes(nodes: NFlowNode[]): void {
    if (this.nodes() !== nodes) {
      this.nodes.set(nodes);
    }
  }

  /** @internal */
  syncExternalEdges(edges: NFlowEdge[]): void {
    if (this.edges() !== edges) {
      this.edges.set(edges);
    }
  }

  setNodes(nodes: NFlowNode[]): void {
    this.nodes.set(nodes);
    this.onNodesCommit?.(nodes);
  }

  setEdges(edges: NFlowEdge[]): void {
    this.edges.set(edges);
    this.onEdgesCommit?.(edges);
  }

  addNodes(newNodes: readonly NFlowNode[]): void {
    if (newNodes.length === 0) {
      return;
    }
    const existingIds = new Set(this.nodes().map((n) => n.id));
    const filtered = newNodes.filter((n) => !existingIds.has(n.id));
    if (filtered.length > 0) {
      this.setNodes([...this.nodes(), ...filtered]);
    }
  }

  addEdges(newEdges: readonly (NFlowConnection | NFlowEdge)[]): void {
    let next = this.edges();
    const defaults = this.defaultEdgeOptions();
    for (const edge of newEdges) {
      next = addEdge(edge, next, defaults);
    }
    if (next !== this.edges()) {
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
    this.nodeMeasurements.set(next);
  }

  removeNodeMeasurement(nodeId: string): void {
    if (!this.nodeMeasurements().has(nodeId)) {
      return;
    }
    const next = new Map(this.nodeMeasurements());
    next.delete(nodeId);
    this.nodeMeasurements.set(next);
  }

  registerHandle(bounds: NFlowHandleBounds): void {
    const key = makeHandleKey(bounds.nodeId, bounds.type, bounds.id);
    const prev = this.handles().get(key);
    if (
      prev &&
      prev.position === bounds.position &&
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
    this.handles.set(next);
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
    this.handles.set(next);
  }

  setViewport(next: NFlowViewport): void {
    const clamped: NFlowViewport = {
      x: next.x,
      y: next.y,
      zoom: clamp(next.zoom, this.minZoom(), this.maxZoom()),
    };
    this.viewport.set(clamped);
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
    this.interactive.update((value) => !value);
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
    const measured = this.nodeMeasurements();
    const nextNodes = this.nodes().map((node) => {
      if (node.hidden || node.selectable === false) {
        return node;
      }
      const dims = getNodeDimensions(node, measured, DEFAULT_NODE_DIMENSIONS);
      const nodeRect: NFlowRect = {
        x: node.position.x,
        y: node.position.y,
        width: dims.width,
        height: dims.height,
      };
      const intersects = rectsIntersect(flowRect, nodeRect);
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
    this.setNodes(
      this.nodes().map((node) =>
        node.selectable === false || node.hidden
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
    const removedEdgeIds = new Set(
      this.edges()
        .filter((e) => e.selected)
        .map((e) => e.id),
    );

    if (removedNodeIds.size === 0 && removedEdgeIds.size === 0) {
      return;
    }

    if (removedNodeIds.size > 0) {
      this.setNodes(this.nodes().filter((n) => !removedNodeIds.has(n.id)));
    }
    this.setEdges(
      this.edges().filter(
        (e) =>
          !removedEdgeIds.has(e.id) &&
          !removedNodeIds.has(e.source) &&
          !removedNodeIds.has(e.target),
      ),
    );
    this.emitSelection();
  }

  // Node dragging (supports moving multiple selected nodes in lockstep)
  moveNodesByStartPositions(
    startPositions: ReadonlyMap<string, NFlowPoint>,
    deltaFlowX: number,
    deltaFlowY: number,
  ): void {
    const snap = this.snapToGrid();
    const grid = this.snapGrid();

    const next = this.nodes().map((node) => {
      const origin = startPositions.get(node.id);
      if (!origin) {
        return node;
      }
      const rawPoint: NFlowPoint = {
        x: origin.x + deltaFlowX,
        y: origin.y + deltaFlowY,
      };
      const position = snap ? snapPositionToGrid(rawPoint, grid) : rawPoint;
      return { ...node, position };
    });

    this.setNodes(next);
  }

  setDraggingNodeIds(ids: Iterable<string>): void {
    this.draggingNodeIds.set(new Set(ids));
  }

  // Magnetic connection lifecycle
  startConnection(
    nodeId: string,
    handleId: string | null,
    handleType: NFlowHandleType,
    position: NFlowPosition,
  ): void {
    if (!this.interactive()) {
      return;
    }
    const node = this.nodesById().get(nodeId);
    if (!node || node.connectable === false) {
      return;
    }

    const dims = getNodeDimensions(node, this.nodeMeasurements());
    const handle = this.handles().get(makeHandleKey(nodeId, handleType, handleId));
    const fromPoint = getHandleAnchorPoint(
      node.position,
      dims,
      handle?.position ?? position,
      handle,
    );

    this.connectionState.set({
      fromNodeId: nodeId,
      fromHandleId: handleId,
      fromHandleType: handleType,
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

  updateConnection(cursorFlowPoint: NFlowPoint): void {
    const current = this.connectionState();
    if (!current) {
      return;
    }

    const snapTarget = findNearestMagneticHandle(
      cursorFlowPoint,
      {
        nodeId: current.fromNodeId,
        handleId: current.fromHandleId,
        handleType: current.fromHandleType,
      },
      this.nodesById(),
      this.handles().values(),
      {
        connectionRadius: this.connectionRadius(),
        allowSelfConnections: this.allowSelfConnections(),
        connectionMode: this.connectionMode(),
        isValidConnection: this.isValidConnection(),
      },
    );

    this.connectionState.set({
      ...current,
      toPoint: cursorFlowPoint,
      snapTarget,
    });
  }

  completeConnection(): NFlowConnection | null {
    const current = this.connectionState();
    this.connectionState.set(null);

    if (!current) {
      return null;
    }

    const target = current.snapTarget;
    if (!target || !target.valid) {
      this.onConnectEndCommit?.(null);
      return null;
    }

    const connection = target.connection;
    if (this.autoConnect()) {
      this.addEdges([connection]);
    }
    this.onConnectCommit?.(connection);
    this.onConnectEndCommit?.(connection);
    return connection;
  }

  cancelConnection(): void {
    if (this.connectionState()) {
      this.connectionState.set(null);
      this.onConnectEndCommit?.(null);
    }
  }

  /**
   * Returns a JSON-serializable snapshot of the current graph and viewport.
   */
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
        data: edge.data ? ({ ...edge.data } as TEdgeData) : undefined,
      })),
      viewport: { ...this.viewport() },
    };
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
    // Fallback to first registered handle of matching node & type when handleId is omitted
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

/**
 * Injects the enclosing `<n-flow>` reactive store inside custom nodes, edges, or panels.
 */
export function injectNFlow(): NFlowStore {
  return inject(NFlowStore);
}
