import {
  findVisibleCollapsedAncestor,
  getDashArray,
  getEdgePath,
  getEndLabelPlace,
  getFloatingEnd,
  getRecordAnchor,
  isFloatingEnd,
  getHandleAnchorPoint,
  getPathDirections,
  getPointOnPath,
  getShapeAnchor,
  getSmartPath,
  getTreePath,
  getTrunkLengths,
  getWaypointPath,
  isContainerNode,
  rectsIntersect,
  resolveMarker,
  type NFlowDefaultEdgeOptions,
  type NFlowDiffStatus,
  type NFlowDimensions,
  type NFlowEdge,
  type NFlowEdgeAnimation,
  type NFlowEdgeExecutionTelemetry,
  type NFlowEdgeType,
  type NFlowEndLabelPlace,
  type NFlowHandleBounds,
  type NFlowHandleType,
  type NFlowLineCap,
  type NFlowMarkerInput,
  type NFlowMarkerType,
  type NFlowNode,
  type NFlowPathResult,
  type NFlowPoint,
  type NFlowPosition,
  type NFlowRect,
  type NFlowShapeDefinition,
  type NFlowTreeBranch,
} from '@neuralangular/angular-flow/core';

export interface NFlowResolvedEdge {
  readonly edge: NFlowEdge;
  readonly type: NFlowEdgeType;
  readonly path: string;
  /** Corners of the line, if it is made of straight parts. */
  readonly points?: readonly NFlowPoint[];
  readonly labelX: number;
  readonly labelY: number;
  readonly sourceX: number;
  readonly sourceY: number;
  readonly targetX: number;
  readonly targetY: number;
  /** Places of the texts at the ends. They are only there if the edge has those texts or is selected. */
  readonly startLabelPlace: NFlowEndLabelPlace | null;
  readonly endLabelPlace: NFlowEndLabelPlace | null;
  readonly waypoints: readonly NFlowPoint[];
  readonly animation: NFlowEdgeAnimation;
  readonly pulseColor: string;
  readonly pulseDuration: number;
  readonly strokeColor: string;
  readonly strokeWidth: number;
  /** Lengths of the dashes and the gaps. It is empty in a solid line. */
  readonly dashes: readonly number[];
  readonly lineCap: NFlowLineCap;
  readonly selected: boolean;
  readonly hovered: boolean;
  readonly markerStartId: string | null;
  readonly markerEndId: string | null;
  readonly execution?: NFlowEdgeExecutionTelemetry;
  readonly diffStatus?: NFlowDiffStatus;
}

export interface NFlowResolvedMarker {
  readonly id: string;
  readonly type: NFlowMarkerType;
  readonly color: string;
  readonly width: number;
  readonly height: number;
  readonly strokeWidth: number;
  /** Distance from the end of the line, so the handle does not cover it. */
  readonly gap: number;
}

/** What the lines depend on. */
export interface NFlowEdgeRouterInput {
  readonly edges: readonly NFlowEdge[];
  readonly nodesById: ReadonlyMap<string, NFlowNode>;
  readonly visibleNodes: readonly NFlowNode[];
  readonly positions: ReadonlyMap<string, NFlowPoint>;
  readonly hiddenIds: ReadonlySet<string>;
  readonly dimensionsOf: (node: NFlowNode) => NFlowDimensions;
  readonly handlesByNode: ReadonlyMap<string, readonly NFlowHandleBounds[]>;
  /** With these two, the edges out of the view are left out. */
  readonly renderedIds: ReadonlySet<string> | null;
  readonly viewRect: NFlowRect | null;
  readonly defaults: NFlowDefaultEdgeOptions;
  readonly shapes: readonly NFlowShapeDefinition[];
  readonly hoveredId: string | null;
  readonly reconnectingId: string | undefined;
  readonly telemetry: Readonly<
    Record<string, NFlowEdgeExecutionTelemetry | undefined>
  >;
  readonly diffStatusOf: (edgeId: string) => NFlowDiffStatus | undefined;
}

/** A node as the edges see it. It is the same object while nothing changes. */
interface NodeBox extends NFlowRect {
  readonly node: NFlowNode;
  readonly shapes: readonly NFlowShapeDefinition[];
  readonly handles: readonly NFlowHandleBounds[];
}

interface Line {
  readonly type: NFlowEdgeType;
  readonly source: NFlowPoint;
  readonly target: NFlowPoint;
  /** Whether there is a handle at each end, which covers a part of the line. */
  readonly hasSourceHandle: boolean;
  readonly hasTargetHandle: boolean;
  readonly result: NFlowPathResult;
  /** Part of the canvas whose nodes change the line. */
  readonly area?: NFlowRect;
}

interface Entry {
  readonly source: NodeBox;
  readonly target: NodeBox;
  readonly trunk: number | undefined;
  readonly defaults: NFlowDefaultEdgeOptions;
  readonly line: Line;
  readonly resolved: NFlowResolvedEdge;
  readonly markers: readonly NFlowResolvedMarker[];
}

const NO_HANDLES: readonly NFlowHandleBounds[] = [];

/** Radius of the dot of a handle. */
const HANDLE_RADIUS = 7;

/** The fields of an edge that change its line. */
const LINE_FIELDS = [
  'source',
  'target',
  'sourceHandle',
  'targetHandle',
  'floating',
  'type',
  'waypoints',
  'curvature',
  'borderRadius',
  'pathOffset',
] as const satisfies readonly (keyof NFlowEdge)[];

/** Handle of a node that an edge uses. Without an id, the first one will do. */
export function findHandle(
  all: readonly NFlowHandleBounds[],
  type: NFlowHandleType,
  id: string | null | undefined,
): NFlowHandleBounds | undefined {
  const handles = all.filter((handle) => handle.type === type);
  return (
    handles.find((handle) => (handle.id ?? '') === (id ?? '')) ??
    (id ? undefined : handles[0])
  );
}

/**
 * Calculates the lines of the edges. It remembers them, so a change only costs
 * the edges that it affects: the ones of the nodes that move and, if they go
 * around the nodes, the ones that pass near.
 */
export class NFlowEdgeRouter {
  private entries = new Map<string, Entry>();
  private boxes = new Map<string, NodeBox>();
  private obstacles = new Map<string, NFlowRect>();

  constructor(private readonly instanceId: string) {}

  route(input: NFlowEdgeRouterInput): {
    edges: NFlowResolvedEdge[];
    markers: NFlowResolvedMarker[];
  } {
    const { defaults } = input;
    const typeOf = (edge: NFlowEdge): NFlowEdgeType =>
      edge.type ?? defaults.type ?? 'bezier';
    const previousBoxes = this.boxes;
    this.boxes = new Map();
    const boxOf = (node: NFlowNode): NodeBox => {
      let box = this.boxes.get(node.id);
      if (!box) {
        box = this.updateBox(previousBoxes.get(node.id), node, input);
        this.boxes.set(node.id, box);
      }
      return box;
    };
    const changed = this.updateObstacles(
      input,
      input.edges.some((e) => typeOf(e) === 'smart' && !e.waypoints?.length),
    );
    const trunks = this.getTrunks(input, typeOf, boxOf);

    const previous = this.entries;
    this.entries = new Map();
    const edges: NFlowResolvedEdge[] = [];
    const markers = new Map<string, NFlowResolvedMarker>();
    for (const edge of input.edges) {
      if (edge.hidden || edge.id === input.reconnectingId) {
        continue;
      }
      const ends = this.getEnds(edge, input, boxOf);
      if (!ends || this.isOutOfView(edge, ends, input)) {
        continue;
      }
      const [source, target] = ends;
      const type = typeOf(edge);
      const trunk =
        type === 'tree' ? trunks.get(trunkKey(edge, source)) : undefined;
      const before = previous.get(edge.id);
      const line =
        before &&
        before.source === source &&
        before.target === target &&
        before.trunk === trunk &&
        before.defaults === defaults &&
        (before.resolved.edge === edge ||
          LINE_FIELDS.every((key) => before.resolved.edge[key] === edge[key])) &&
        !isNear(before.line.area, changed)
          ? before.line
          : this.getLine(edge, type, source, target, trunk, defaults);
      const entry = this.getEntry(
        edge,
        line,
        { source, target, trunk, defaults },
        before,
        input,
      );
      this.entries.set(edge.id, entry);
      edges.push(entry.resolved);
      for (let i = 0; i < entry.markers.length; i++) {
        markers.set(entry.markers[i].id, entry.markers[i]);
      }
    }
    return { edges, markers: [...markers.values()] };
  }

  private updateBox(
    before: NodeBox | undefined,
    node: NFlowNode,
    input: NFlowEdgeRouterInput,
  ): NodeBox {
    const { x, y } = input.positions.get(node.id) ?? node.position;
    const { width, height } = input.dimensionsOf(node);
    const handles = input.handlesByNode.get(node.id) ?? NO_HANDLES;
    if (
      before &&
      before.x === x &&
      before.y === y &&
      before.width === width &&
      before.height === height &&
      before.shapes === input.shapes &&
      (before.node === node ||
        (before.node.type === node.type &&
          before.node.data === node.data &&
          before.node.appearance === node.appearance &&
          before.node.shapePorts === node.shapePorts &&
          before.node.record === node.record &&
          before.node.sourcePosition === node.sourcePosition &&
          before.node.targetPosition === node.targetPosition)) &&
      before.handles.length === handles.length &&
      before.handles.every((handle, i) => handle === handles[i])
    ) {
      return before;
    }
    return { node, x, y, width, height, handles, shapes: input.shapes };
  }

  /** Returns where the nodes that the `smart` edges avoid have changed: their old place and the new one. */
  private updateObstacles(
    input: NFlowEdgeRouterInput,
    hasSmartEdge: boolean,
  ): NFlowRect[] {
    const before = this.obstacles;
    this.obstacles = new Map();
    if (!hasSmartEdge) {
      return [];
    }
    const changed: NFlowRect[] = [];
    for (const node of input.visibleNodes) {
      if (isContainerNode(node)) {
        continue;
      }
      const old = before.get(node.id);
      const { x, y } = input.positions.get(node.id) ?? node.position;
      const { width, height } = input.dimensionsOf(node);
      const same =
        old &&
        old.x === x &&
        old.y === y &&
        old.width === width &&
        old.height === height;
      const rect = same ? old : { x, y, width, height };
      this.obstacles.set(node.id, rect);
      if (!same) {
        changed.push(rect);
        if (old) {
          changed.push(old);
        }
      }
    }
    for (const [id, rect] of before) {
      if (!this.obstacles.has(id)) {
        changed.push(rect);
      }
    }
    return changed;
  }

  /** Nodes that the edge joins on the screen. A closed group stands for what it has inside. */
  private getEnds(
    edge: NFlowEdge,
    { nodesById, hiddenIds }: NFlowEdgeRouterInput,
    boxOf: (node: NFlowNode) => NodeBox,
  ): readonly [NodeBox, NodeBox] | null {
    const shown = (id: string) =>
      hiddenIds.has(id)
        ? findVisibleCollapsedAncestor(id, nodesById, hiddenIds)
        : nodesById.get(id);
    const source = nodesById.has(edge.source) && shown(edge.source);
    const target = nodesById.has(edge.target) && shown(edge.target);
    if (
      !source ||
      !target ||
      // Both ends are inside the same closed group.
      (source === target &&
        (source.id !== edge.source || target.id !== edge.target))
    ) {
      return null;
    }
    return [boxOf(source), boxOf(target)];
  }

  private isOutOfView(
    edge: NFlowEdge,
    [source, target]: readonly [NodeBox, NodeBox],
    { renderedIds, viewRect }: NFlowEdgeRouterInput,
  ): boolean {
    return (
      !!renderedIds &&
      !!viewRect &&
      !edge.selected &&
      !renderedIds.has(source.node.id) &&
      !renderedIds.has(target.node.id) &&
      !rectsIntersect(viewRect, {
        x: Math.min(source.x, target.x),
        y: Math.min(source.y, target.y),
        width: Math.abs(target.x - source.x) + 220,
        height: Math.abs(target.y - source.y) + 90,
      })
    );
  }

  private getAnchor(
    box: NodeBox,
    nodeId: string,
    type: NFlowHandleType,
    handleId: string | null | undefined,
  ): { point: NFlowPoint; position: NFlowPosition; hasHandle: boolean } {
    const { node } = box;
    // A closed group does not have the handles of what it has inside.
    const handle =
      node.id === nodeId ? findHandle(box.handles, type, handleId) : undefined;
    const anchor = getShapeAnchor(node, box, box, type, handleId, box.shapes);
    const position =
      handle?.position ??
      anchor?.position ??
      (type === 'source'
        ? (node.sourcePosition ?? 'right')
        : (node.targetPosition ?? 'left'));
    const field = getRecordAnchor(node, box, handleId, { position });
    if (field) {
      return { ...field, hasHandle: false };
    }
    return {
      position,
      hasHandle: !!handle,
      point: anchor ?? getHandleAnchorPoint(box, box, position, handle),
    };
  }

  private getFloating(
    box: NodeBox,
    other: NodeBox,
    edge: NFlowEdge,
    handleId: string | null | undefined,
  ): ReturnType<NFlowEdgeRouter['getAnchor']> {
    const end = getFloatingEnd(
      box.node,
      box,
      other,
      edge.floating,
      box.shapes,
      handleId,
    );
    // The line stops before the dot of a handle that is right there. The dots of
    // a table are only there while people use it.
    const hasHandle = !box.node.record && box.handles.some(
      ({ x, y, width, height }) =>
        Math.hypot(
          box.x + x + width / 2 - end.point.x,
          box.y + y + height / 2 - end.point.y,
        ) < HANDLE_RADIUS,
    );
    return { ...end, hasHandle };
  }

  private getTrunks(
    input: NFlowEdgeRouterInput,
    typeOf: (edge: NFlowEdge) => NFlowEdgeType,
    boxOf: (node: NFlowNode) => NodeBox,
  ): Map<string, number> {
    const branches: NFlowTreeBranch[] = [];
    for (const edge of input.edges) {
      if (
        edge.hidden ||
        edge.floating ||
        typeOf(edge) !== 'tree' ||
        edge.waypoints?.length
      ) {
        continue;
      }
      const ends = this.getEnds(edge, input, boxOf);
      if (ends) {
        const [source, target] = ends;
        const from = this.getAnchor(source, edge.source, 'source', edge.sourceHandle);
        const to = this.getAnchor(target, edge.target, 'target', edge.targetHandle);
        branches.push({
          key: trunkKey(edge, source),
          source: from.point,
          sourcePosition: from.position,
          target: to.point,
        });
      }
    }
    return getTrunkLengths(branches);
  }

  private getLine(
    edge: NFlowEdge,
    type: NFlowEdgeType,
    sourceBox: NodeBox,
    targetBox: NodeBox,
    trunk: number | undefined,
    defaults: NFlowDefaultEdgeOptions,
  ): Line {
    const isFloating = (type: NFlowHandleType, { node, handles }: NodeBox) =>
      isFloatingEnd(edge, type, node, handles, sourceBox === targetBox);
    const source = isFloating('source', sourceBox)
      ? this.getFloating(sourceBox, targetBox, edge, edge.sourceHandle)
      : this.getAnchor(sourceBox, edge.source, 'source', edge.sourceHandle);
    const target = isFloating('target', targetBox)
      ? this.getFloating(targetBox, sourceBox, edge, edge.targetHandle)
      : this.getAnchor(targetBox, edge.target, 'target', edge.targetHandle);
    const borderRadius = edge.borderRadius ?? defaults.borderRadius;
    const offset = edge.pathOffset ?? defaults.pathOffset;
    const params = {
      sourceX: source.point.x,
      sourceY: source.point.y,
      sourcePosition: source.position,
      targetX: target.point.x,
      targetY: target.point.y,
      targetPosition: target.position,
      curvature: edge.curvature ?? defaults.curvature,
      borderRadius,
      offset,
    };
    let result: NFlowPathResult;
    let area: NFlowRect | undefined;
    if (edge.waypoints?.length) {
      result = getWaypointPath(source.point, target.point, edge.waypoints, {
        type,
        sourcePosition: source.position,
        targetPosition: target.position,
        borderRadius,
        offset,
      });
    } else if (type === 'smart') {
      const obstacles: NFlowRect[] = [];
      for (const [id, rect] of this.obstacles) {
        if (id !== sourceBox.node.id && id !== targetBox.node.id) {
          obstacles.push(rect);
        }
      }
      const smart = getSmartPath({ ...params, obstacles });
      result = smart;
      area = smart.area;
    } else if (type === 'tree') {
      result = getTreePath({ ...params, trunk });
    } else {
      result = getEdgePath(type, params);
    }
    return {
      type,
      source: source.point,
      target: target.point,
      hasSourceHandle: source.hasHandle,
      hasTargetHandle: target.hasHandle,
      result,
      area,
    };
  }

  private getEntry(
    edge: NFlowEdge,
    line: Line,
    key: Pick<Entry, 'source' | 'target' | 'trunk' | 'defaults'>,
    before: Entry | undefined,
    { defaults, hoveredId, telemetry, diffStatusOf }: NFlowEdgeRouterInput,
  ): Entry {
    const hovered = hoveredId === edge.id;
    const execution = telemetry[edge.id];
    const diffStatus = diffStatusOf(edge.id);
    if (
      before &&
      before.line === line &&
      before.resolved.edge === edge &&
      before.resolved.hovered === hovered &&
      before.resolved.execution === execution &&
      before.resolved.diffStatus === diffStatus
    ) {
      return before;
    }

    const selected = Boolean(edge.selected);
    const isRunning = execution?.active || execution?.status === 'running';
    const baseColor =
      edge.strokeColor ??
      defaults.strokeColor ??
      // The branches of a tree are one on top of another, so a color that lets
      // the others be seen would be darker in the trunk.
      (line.type === 'tree'
        ? 'var(--nf-edge-stroke-opaque, #4a6391)'
        : 'var(--nf-edge-stroke, rgba(138, 180, 248, 0.48))');

    let semanticColor = baseColor;
    if (diffStatus === 'added') {
      semanticColor = 'var(--nf-diff-added, #34d399)';
    } else if (diffStatus === 'modified') {
      semanticColor = 'var(--nf-diff-modified, #fbbf24)';
    } else if (diffStatus === 'removed') {
      semanticColor = 'var(--nf-diff-removed, #f87171)';
    } else if (execution?.status === 'error') {
      semanticColor = 'var(--nf-status-error, #f87171)';
    } else if (isRunning) {
      semanticColor = 'var(--nf-status-running, #38bdf8)';
    } else if (execution?.status === 'success') {
      semanticColor = 'var(--nf-status-success, #34d399)';
    }
    const strokeColor = selected
      ? 'var(--nf-edge-stroke-selected, #669df6)'
      : hovered
        ? 'var(--nf-edge-stroke-hover, #8ab4f8)'
        : semanticColor;
    const baseWidth = edge.strokeWidth ?? defaults.strokeWidth ?? 2;
    const strokeWidth = isRunning ? Math.max(2.5, baseWidth) : baseWidth;

    const markerStart = this.getMarker(
      edge.markerStart ?? defaults.markerStart,
      strokeColor,
      line.hasSourceHandle,
    );
    const markerEnd = this.getMarker(
      edge.markerEnd ?? defaults.markerEnd,
      strokeColor,
      line.hasTargetHandle,
    );

    const { path, points } = line.result;
    const label =
      edge.labelPosition === undefined
        ? { x: line.result.labelX, y: line.result.labelY }
        : getPointOnPath(path, edge.labelPosition);
    let startLabelPlace: NFlowEndLabelPlace | null = null;
    let endLabelPlace: NFlowEndLabelPlace | null = null;
    if (edge.startLabel || edge.endLabel || selected) {
      const { start, end } = getPathDirections(path);
      startLabelPlace = getEndLabelPlace(
        line.source,
        { x: -start.x, y: -start.y },
        !!markerStart,
      );
      endLabelPlace = getEndLabelPlace(
        line.target,
        { x: -end.x, y: -end.y },
        !!markerEnd,
      );
    }

    return {
      ...key,
      line,
      markers: [markerStart, markerEnd].filter((marker) => marker !== null),
      resolved: {
        edge,
        type: line.type,
        path,
        points,
        labelX: label.x,
        labelY: label.y,
        sourceX: line.source.x,
        sourceY: line.source.y,
        targetX: line.target.x,
        targetY: line.target.y,
        startLabelPlace,
        endLabelPlace,
        waypoints: edge.waypoints ?? [],
        animation: isRunning
          ? 'both'
          : (edge.animation ??
            defaults.animation ??
            (edge.animated || defaults.animated ? 'dash' : 'none')),
        pulseColor: isRunning
          ? 'var(--nf-status-running, #38bdf8)'
          : (edge.pulseColor ??
            defaults.pulseColor ??
            'var(--nf-edge-pulse-color, #669df6)'),
        pulseDuration: isRunning
          ? 1.05
          : (edge.pulseDuration ?? defaults.pulseDuration ?? 2.2),
        strokeColor,
        strokeWidth,
        dashes: getDashArray(
          edge.strokeDash ?? defaults.strokeDash,
          strokeWidth,
        ),
        lineCap: edge.lineCap ?? defaults.lineCap ?? 'round',
        selected,
        hovered,
        markerStartId: markerStart?.id ?? null,
        markerEndId: markerEnd?.id ?? null,
        execution,
        diffStatus,
      },
    };
  }

  private getMarker(
    input: NFlowMarkerInput | undefined,
    color: string,
    hasHandle: boolean,
  ): NFlowResolvedMarker | null {
    const marker = resolveMarker(input, color);
    if (!marker) {
      return null;
    }
    const gap = hasHandle ? HANDLE_RADIUS : 0;
    const name = [
      marker.type,
      marker.color,
      marker.width,
      marker.height,
      marker.strokeWidth,
      gap,
    ].join('-');
    return {
      ...marker,
      gap,
      id: `${this.instanceId}-${name.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
    };
  }
}

function isNear(
  area: NFlowRect | undefined,
  changed: readonly NFlowRect[],
): boolean {
  return !!area && changed.some((rect) => rectsIntersect(rect, area));
}

/** The edges with the same key leave the same handle. */
function trunkKey(edge: NFlowEdge, source: NodeBox): string {
  return source.node.id === edge.source
    ? `${edge.source}\n${edge.sourceHandle ?? ''}`
    : source.node.id;
}
