import type {
  NFlowConnection,
  NFlowEdge,
  NFlowHandleBounds,
  NFlowHandleType,
  NFlowNode,
  NFlowPoint,
  NFlowProximityCandidate,
  NFlowSnapTarget,
  NFlowValidConnectionFn,
} from './types.js';
import { isSameConnection } from './graph.js';

export interface NFlowMagneticSearchOptions {
  /** Radius in flow coordinates within which a handle magnetically snaps. Default: 36 */
  connectionRadius?: number;
  /** Whether a node can connect to itself. Default: false */
  allowSelfConnections?: boolean;
  /**
   * Strict mode only connects `source <-> target`.
   * Loose mode allows connecting any connectable handle pair.
   * Default: 'strict'
   */
  connectionMode?: 'strict' | 'loose';
  /** Optional consumer validator invoked on candidate connections. */
  isValidConnection?: NFlowValidConnectionFn;
  /** Optional resolved absolute positions for subflow child nodes. */
  absolutePositions?: ReadonlyMap<string, NFlowPoint>;
  /** Optional set of hidden node IDs (including collapsed group descendants). */
  hiddenNodeIds?: ReadonlySet<string>;
}

export interface NFlowMagneticOrigin {
  nodeId: string;
  handleId: string | null;
  handleType: NFlowHandleType;
  portType?: string;
}

/**
 * Semantic port compatibility check: omitted or `'any'` ports accept any type;
 * otherwise exact string match is required.
 */
export function arePortTypesCompatible(
  sourceType?: string,
  targetType?: string,
): boolean {
  if (!sourceType || !targetType) {
    return true;
  }
  const a = sourceType.trim().toLowerCase();
  const b = targetType.trim().toLowerCase();
  if (!a || !b || a === 'any' || b === 'any') {
    return true;
  }
  return a === b;
}

/**
 * Computes the absolute flow coordinate of a handle's center.
 */
export function getHandleFlowPoint(
  nodePosition: NFlowPoint,
  handle: Pick<NFlowHandleBounds, 'x' | 'y' | 'width' | 'height'>,
): NFlowPoint {
  return {
    x: nodePosition.x + handle.x + handle.width / 2,
    y: nodePosition.y + handle.y + handle.height / 2,
  };
}

/**
 * Builds a normalized connection object where `source` always corresponds to
 * the outgoing port and `target` to the incoming port.
 */
export function normalizeConnection(
  origin: NFlowMagneticOrigin,
  candidate: Pick<NFlowHandleBounds, 'nodeId' | 'id' | 'type'>,
): NFlowConnection {
  if (origin.handleType === 'source') {
    return {
      source: origin.nodeId,
      sourceHandle: origin.handleId,
      target: candidate.nodeId,
      targetHandle: candidate.id,
    };
  }

  return {
    source: candidate.nodeId,
    sourceHandle: candidate.id,
    target: origin.nodeId,
    targetHandle: origin.handleId,
  };
}

/**
 * Finds the nearest compatible handle within `connectionRadius` for magnetic snapping.
 * Returns both valid and invalid matches so the UI can show crisp magnetic feedback.
 */
export function findNearestMagneticHandle(
  cursorFlowPoint: NFlowPoint,
  origin: NFlowMagneticOrigin,
  nodesById: ReadonlyMap<string, NFlowNode>,
  handles: Iterable<NFlowHandleBounds>,
  options: NFlowMagneticSearchOptions = {},
): NFlowSnapTarget | null {
  const radius = options.connectionRadius ?? 36;
  const allowSelfConnections = options.allowSelfConnections ?? false;
  const connectionMode = options.connectionMode ?? 'strict';
  const isValidConnection = options.isValidConnection;

  let closest: NFlowSnapTarget | null = null;

  for (const handle of handles) {
    if (!handle.isConnectable) {
      continue;
    }

    const isSameHandle =
      handle.nodeId === origin.nodeId &&
      handle.type === origin.handleType &&
      handle.id === origin.handleId;
    if (isSameHandle) {
      continue;
    }

    if (connectionMode === 'strict' && handle.type === origin.handleType) {
      continue;
    }

    const node = nodesById.get(handle.nodeId);
    if (
      !node ||
      node.hidden ||
      options.hiddenNodeIds?.has(node.id) ||
      node.connectable === false
    ) {
      continue;
    }

    const nodeAbsPos =
      options.absolutePositions?.get(node.id) ?? node.position;
    const point = getHandleFlowPoint(nodeAbsPos, handle);
    const distance = Math.hypot(
      point.x - cursorFlowPoint.x,
      point.y - cursorFlowPoint.y,
    );

    if (distance > radius) {
      continue;
    }

    if (closest && distance >= closest.distance) {
      continue;
    }

    const connection = normalizeConnection(origin, handle);
    const isSelf = connection.source === connection.target;
    const portsCompatible = arePortTypesCompatible(
      origin.portType,
      handle.portType,
    );
    const valid =
      (!isSelf || allowSelfConnections) &&
      portsCompatible &&
      (isValidConnection ? isValidConnection(connection) : true);

    closest = {
      nodeId: handle.nodeId,
      handleId: handle.id,
      handleType: handle.type,
      portType: handle.portType,
      position: handle.position,
      point,
      distance,
      valid,
      connection,
    };
  }

  return closest;
}

export interface NFlowProximitySearchOptions {
  /** Maximum distance between two compatible handles to suggest proximity auto-connect. Default: 130 */
  proximityRadius?: number;
  existingEdges?: readonly NFlowEdge[];
  isValidConnection?: NFlowValidConnectionFn;
  absolutePositions?: ReadonlyMap<string, NFlowPoint>;
  hiddenNodeIds?: ReadonlySet<string>;
}

/**
 * Finds the closest compatible handle pair between a dragged node and any nearby stationary node,
 * enabling ghost proximity auto-connect previews on drag.
 */
export function findProximityConnection(
  draggingNodeId: string,
  nodesById: ReadonlyMap<string, NFlowNode>,
  handles: Iterable<NFlowHandleBounds>,
  options: NFlowProximitySearchOptions = {},
): NFlowProximityCandidate | null {
  const radius = options.proximityRadius ?? 130;
  const existingEdges = options.existingEdges ?? [];
  const isValidConnection = options.isValidConnection;

  const dragNode = nodesById.get(draggingNodeId);
  if (!dragNode || dragNode.hidden || dragNode.connectable === false) {
    return null;
  }

  const allHandles = [...handles];
  const dragHandles = allHandles.filter(
    (h) => h.nodeId === draggingNodeId && h.isConnectable,
  );
  if (dragHandles.length === 0) {
    return null;
  }

  let best: NFlowProximityCandidate | null = null;

  for (const dh of dragHandles) {
    const dragAbs =
      options.absolutePositions?.get(dh.nodeId) ?? dragNode.position;
    const dragPt = getHandleFlowPoint(dragAbs, dh);

    for (const oh of allHandles) {
      if (
        !oh.isConnectable ||
        oh.nodeId === draggingNodeId ||
        oh.type === dh.type
      ) {
        continue;
      }

      const otherNode = nodesById.get(oh.nodeId);
      if (
        !otherNode ||
        otherNode.hidden ||
        options.hiddenNodeIds?.has(otherNode.id) ||
        otherNode.connectable === false
      ) {
        continue;
      }

      if (!arePortTypesCompatible(dh.portType, oh.portType)) {
        continue;
      }

      const otherAbs =
        options.absolutePositions?.get(oh.nodeId) ?? otherNode.position;
      const otherPt = getHandleFlowPoint(otherAbs, oh);
      const distance = Math.hypot(
        otherPt.x - dragPt.x,
        otherPt.y - dragPt.y,
      );

      if (distance > radius || (best && distance >= best.distance)) {
        continue;
      }

      const isDragSource = dh.type === 'source';
      const connection: NFlowConnection = isDragSource
        ? {
            source: dh.nodeId,
            sourceHandle: dh.id,
            target: oh.nodeId,
            targetHandle: oh.id,
          }
        : {
            source: oh.nodeId,
            sourceHandle: oh.id,
            target: dh.nodeId,
            targetHandle: dh.id,
          };

      if (existingEdges.some((e) => isSameConnection(e, connection))) {
        continue;
      }
      if (isValidConnection && !isValidConnection(connection)) {
        continue;
      }

      best = {
        connection,
        sourcePoint: isDragSource ? dragPt : otherPt,
        targetPoint: isDragSource ? otherPt : dragPt,
        sourcePosition: isDragSource ? dh.position : oh.position,
        targetPosition: isDragSource ? oh.position : dh.position,
        distance,
      };
    }
  }

  return best;
}
