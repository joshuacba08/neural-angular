import type {
  NFlowDimensions,
  NFlowLayer,
  NFlowNode,
  NFlowPoint,
  NFlowRect,
} from './types.js';
import { resolveNodeLayers } from './layers.js';
import { getNodeDimensions } from './viewport.js';

export const DEFAULT_GROUP_PADDING = 24;
export const DEFAULT_GROUP_HEADER_HEIGHT = 44;

/**
 * Resolves absolute flow coordinates for every node, accumulating parent offsets
 * cleanly across arbitrarily nested subflows (cycle-safe).
 */
export function resolveAbsolutePositions(
  nodes: readonly NFlowNode[],
): Map<string, NFlowPoint> {
  const byId = new Map<string, NFlowNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }

  const resolved = new Map<string, NFlowPoint>();

  const compute = (id: string, visiting: Set<string>): NFlowPoint => {
    const cached = resolved.get(id);
    if (cached) {
      return cached;
    }
    const node = byId.get(id);
    if (!node) {
      return { x: 0, y: 0 };
    }
    if (!node.parentId || !byId.has(node.parentId) || visiting.has(id)) {
      const pt = { x: node.position.x, y: node.position.y };
      resolved.set(id, pt);
      return pt;
    }

    visiting.add(id);
    const parentPos = compute(node.parentId, visiting);
    visiting.delete(id);

    const pt = {
      x: parentPos.x + node.position.x,
      y: parentPos.y + node.position.y,
    };
    resolved.set(id, pt);
    return pt;
  };

  for (const node of nodes) {
    compute(node.id, new Set());
  }

  return resolved;
}

/**
 * Returns all descendant node IDs belonging to `parentId` (direct and nested).
 */
export function getNodeDescendants(
  parentId: string,
  nodes: readonly NFlowNode[],
): Set<string> {
  const childrenByParent = new Map<string, string[]>();
  for (const node of nodes) {
    if (!node.parentId) {
      continue;
    }
    const list = childrenByParent.get(node.parentId) ?? [];
    list.push(node.id);
    childrenByParent.set(node.parentId, list);
  }

  const descendants = new Set<string>();
  const queue = [...(childrenByParent.get(parentId) ?? [])];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (descendants.has(id)) {
      continue;
    }
    descendants.add(id);
    for (const childId of childrenByParent.get(id) ?? []) {
      queue.push(childId);
    }
  }
  return descendants;
}

export interface NFlowHiddenNodesOptions {
  /** Layers of the flow. The nodes of the ones with `visible: false` are hidden. */
  layers?: readonly NFlowLayer[];
  /** Does not count the content of collapsed groups as hidden. */
  ignoreCollapsed?: boolean;
}

/**
 * Computes the set of node IDs that should not be rendered:
 * explicitly hidden nodes, the ones of hidden layers, and everything inside
 * them or inside a collapsed group.
 */
export function getEffectiveHiddenNodeIds(
  nodes: readonly NFlowNode[],
  options: NFlowHiddenNodesOptions = {},
): Set<string> {
  const { layers = [], ignoreCollapsed = false } = options;
  const nodeLayers = layers.some((layer) => layer.visible === false)
    ? resolveNodeLayers(nodes, layers)
    : null;
  const isHidden = (node: NFlowNode): boolean =>
    !!node.hidden || nodeLayers?.get(node.id)?.visible === false;
  const byId = new Map<string, NFlowNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }

  const hidden = new Set<string>();
  for (const node of nodes) {
    if (isHidden(node)) {
      hidden.add(node.id);
      continue;
    }
    let parentId = node.parentId;
    const seen = new Set<string>([node.id]);
    while (parentId && !seen.has(parentId)) {
      seen.add(parentId);
      const parent = byId.get(parentId);
      if (!parent) {
        break;
      }
      if (isHidden(parent) || (parent.collapsed && !ignoreCollapsed)) {
        hidden.add(node.id);
        break;
      }
      parentId = parent.parentId;
    }
  }
  return hidden;
}

/**
 * Finds the nearest visible ancestor for a node hidden inside a collapsed group,
 * so external edges can cleanly re-anchor to the collapsed group container.
 */
export function findVisibleCollapsedAncestor(
  nodeId: string,
  nodesById: ReadonlyMap<string, NFlowNode>,
  hiddenIds: ReadonlySet<string>,
): NFlowNode | null {
  let current = nodesById.get(nodeId);
  const seen = new Set<string>([nodeId]);
  while (current?.parentId && !seen.has(current.parentId)) {
    seen.add(current.parentId);
    const parent = nodesById.get(current.parentId);
    if (!parent) {
      return null;
    }
    if (!hiddenIds.has(parent.id) && parent.collapsed) {
      return parent;
    }
    current = parent;
  }
  return null;
}

/**
 * Returns the depth of a node in the parent hierarchy (0 for root nodes).
 */
export function getNodeDepth(
  nodeId: string,
  nodesById: ReadonlyMap<string, Pick<NFlowNode, 'id' | 'parentId'>>,
): number {
  let depth = 0;
  let current = nodesById.get(nodeId);
  const seen = new Set<string>([nodeId]);
  while (current?.parentId && !seen.has(current.parentId)) {
    seen.add(current.parentId);
    const parent = nodesById.get(current.parentId);
    if (!parent) {
      break;
    }
    depth += 1;
    current = parent;
  }
  return depth;
}

/**
 * Sorts nodes so parents always appear before their children in DOM order.
 */
export function sortNodesForRendering<TData = Record<string, unknown>>(
  nodes: readonly NFlowNode<TData>[],
): NFlowNode<TData>[] {
  const byId = new Map<string, NFlowNode<TData>>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }
  return [...nodes].sort(
    (a, b) => getNodeDepth(a.id, byId) - getNodeDepth(b.id, byId),
  );
}

/**
 * Clamps a child node's relative position inside its parent container bounds.
 */
export function clampChildPositionToParent(
  relativePos: NFlowPoint,
  childDims: NFlowDimensions,
  parentDims: NFlowDimensions,
  padding = DEFAULT_GROUP_PADDING,
  headerHeight = DEFAULT_GROUP_HEADER_HEIGHT,
): NFlowPoint {
  const minX = padding;
  const minY = headerHeight + 8;
  const maxX = Math.max(minX, parentDims.width - childDims.width - padding);
  const maxY = Math.max(minY, parentDims.height - childDims.height - padding);

  return {
    x: Math.min(Math.max(relativePos.x, minX), maxX),
    y: Math.min(Math.max(relativePos.y, minY), maxY),
  };
}

export interface NFlowParentExpansionResult {
  parentRect: NFlowRect;
  childShift: NFlowPoint;
}

/**
 * Computes expanded parent container bounds when a child node moves past the parent edges.
 * If the parent grows leftward or upward, `childShift` indicates the offset to apply
 * to all direct children so stationary siblings stay fixed in absolute canvas space.
 */
export function computeExpandedParentBounds(
  parentNode: NFlowNode,
  parentDims: NFlowDimensions,
  childRelativePos: NFlowPoint,
  childDims: NFlowDimensions,
  padding = DEFAULT_GROUP_PADDING,
  headerHeight = DEFAULT_GROUP_HEADER_HEIGHT,
): NFlowParentExpansionResult | null {
  let shiftX = 0;
  let shiftY = 0;
  let nextX = parentNode.position.x;
  let nextY = parentNode.position.y;
  let nextW = parentDims.width;
  let nextH = parentDims.height;

  const minChildX = padding;
  const minChildY = headerHeight + 8;

  if (childRelativePos.x < minChildX) {
    const growLeft = minChildX - childRelativePos.x;
    nextX -= growLeft;
    nextW += growLeft;
    shiftX = growLeft;
  }

  if (childRelativePos.y < minChildY) {
    const growTop = minChildY - childRelativePos.y;
    nextY -= growTop;
    nextH += growTop;
    shiftY = growTop;
  }

  const rightExtent = childRelativePos.x + shiftX + childDims.width + padding;
  if (rightExtent > nextW) {
    nextW = rightExtent;
  }

  const bottomExtent = childRelativePos.y + shiftY + childDims.height + padding;
  if (bottomExtent > nextH) {
    nextH = bottomExtent;
  }

  if (
    shiftX === 0 &&
    shiftY === 0 &&
    nextW === parentDims.width &&
    nextH === parentDims.height
  ) {
    return null;
  }

  return {
    parentRect: {
      x: Math.round(nextX),
      y: Math.round(nextY),
      width: Math.round(nextW),
      height: Math.round(nextH),
    },
    childShift: {
      x: Math.round(shiftX),
      y: Math.round(shiftY),
    },
  };
}

/**
 * Computes tight bounding box for a group around a list of nodes using absolute coordinates.
 */
export function computeGroupBoundsForNodes(
  targetNodes: readonly NFlowNode[],
  absolutePositions: ReadonlyMap<string, NFlowPoint>,
  measured?: ReadonlyMap<string, NFlowDimensions>,
  padding = DEFAULT_GROUP_PADDING,
  headerHeight = DEFAULT_GROUP_HEADER_HEIGHT,
): NFlowRect {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const node of targetNodes) {
    const abs = absolutePositions.get(node.id) ?? node.position;
    const dims = getNodeDimensions(node, measured);
    minX = Math.min(minX, abs.x);
    minY = Math.min(minY, abs.y);
    maxX = Math.max(maxX, abs.x + dims.width);
    maxY = Math.max(maxY, abs.y + dims.height);
  }

  if (!Number.isFinite(minX)) {
    return { x: 0, y: 0, width: 360, height: 240 };
  }

  return {
    x: Math.round(minX - padding),
    y: Math.round(minY - headerHeight - 12),
    width: Math.round(maxX - minX + padding * 2),
    height: Math.round(maxY - minY + headerHeight + padding + 12),
  };
}
