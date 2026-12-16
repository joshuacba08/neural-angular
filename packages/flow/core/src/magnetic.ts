import type {
  NFlowConnection,
  NFlowHandleBounds,
  NFlowHandleType,
  NFlowNode,
  NFlowPoint,
  NFlowSnapTarget,
  NFlowValidConnectionFn,
} from './types.js';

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
    if (!node || node.hidden || node.connectable === false) {
      continue;
    }

    const point = getHandleFlowPoint(node.position, handle);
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
