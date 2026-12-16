import type {
  NFlowDimensions,
  NFlowHandleBounds,
  NFlowNode,
  NFlowPoint,
  NFlowRect,
} from './types.js';
import { getNodeDimensions, rectsIntersect } from './viewport.js';

export interface NFlowSpatialItem<T> {
  readonly id: string;
  readonly rect: NFlowRect;
  readonly value: T;
}

/**
 * Zero-dependency Quadtree spatial index for O(log n + k) viewport culling,
 * marquee box queries, and magnetic handle radius lookups at 5,000+ nodes.
 */
export class NFlowQuadtree<T> {
  private readonly items: NFlowSpatialItem<T>[] = [];
  private children: [
    NFlowQuadtree<T>,
    NFlowQuadtree<T>,
    NFlowQuadtree<T>,
    NFlowQuadtree<T>,
  ] | null = null;

  constructor(
    readonly bounds: NFlowRect,
    private readonly maxItems = 12,
    private readonly maxDepth = 8,
    private readonly depth = 0,
  ) {}

  insert(item: NFlowSpatialItem<T>): boolean {
    if (!rectsIntersect(this.bounds, item.rect)) {
      return false;
    }

    if (
      this.children === null &&
      (this.items.length < this.maxItems || this.depth >= this.maxDepth)
    ) {
      this.items.push(item);
      return true;
    }

    if (this.children === null) {
      this.subdivide();
    }

    const childIdx = this.findFittingChild(item.rect);
    if (childIdx !== -1) {
      this.children![childIdx].insert(item);
    } else {
      // Spans multiple quadrants: retain on this internal node
      this.items.push(item);
    }
    return true;
  }

  queryRect(range: NFlowRect, result: NFlowSpatialItem<T>[] = []): NFlowSpatialItem<T>[] {
    if (!rectsIntersect(this.bounds, range)) {
      return result;
    }

    for (const item of this.items) {
      if (rectsIntersect(item.rect, range)) {
        result.push(item);
      }
    }

    if (this.children !== null) {
      for (const child of this.children) {
        child.queryRect(range, result);
      }
    }

    return result;
  }

  queryRadius(
    center: NFlowPoint,
    radius: number,
  ): NFlowSpatialItem<T>[] {
    const searchRect: NFlowRect = {
      x: center.x - radius,
      y: center.y - radius,
      width: radius * 2,
      height: radius * 2,
    };
    const candidates = this.queryRect(searchRect);
    const radiusSq = radius * radius;

    return candidates.filter((item) => {
      const cx = item.rect.x + item.rect.width / 2;
      const cy = item.rect.y + item.rect.height / 2;
      const dx = cx - center.x;
      const dy = cy - center.y;
      return dx * dx + dy * dy <= radiusSq;
    });
  }

  private subdivide(): void {
    const halfW = this.bounds.width / 2;
    const halfH = this.bounds.height / 2;
    const x = this.bounds.x;
    const y = this.bounds.y;
    const nextDepth = this.depth + 1;

    this.children = [
      new NFlowQuadtree<T>(
        { x, y, width: halfW, height: halfH },
        this.maxItems,
        this.maxDepth,
        nextDepth,
      ),
      new NFlowQuadtree<T>(
        { x: x + halfW, y, width: halfW, height: halfH },
        this.maxItems,
        this.maxDepth,
        nextDepth,
      ),
      new NFlowQuadtree<T>(
        { x, y: y + halfH, width: halfW, height: halfH },
        this.maxItems,
        this.maxDepth,
        nextDepth,
      ),
      new NFlowQuadtree<T>(
        { x: x + halfW, y: y + halfH, width: halfW, height: halfH },
        this.maxItems,
        this.maxDepth,
        nextDepth,
      ),
    ];

    // Re-distribute existing items into quadrants when they fit cleanly
    const retained: NFlowSpatialItem<T>[] = [];
    for (const item of this.items) {
      const idx = this.findFittingChild(item.rect);
      if (idx !== -1) {
        this.children[idx].insert(item);
      } else {
        retained.push(item);
      }
    }
    this.items.length = 0;
    this.items.push(...retained);
  }

  private findFittingChild(rect: NFlowRect): number {
    const midX = this.bounds.x + this.bounds.width / 2;
    const midY = this.bounds.y + this.bounds.height / 2;

    const top = rect.y + rect.height <= midY;
    const bottom = rect.y >= midY;
    const left = rect.x + rect.width <= midX;
    const right = rect.x >= midX;

    if (top && left) return 0;
    if (top && right) return 1;
    if (bottom && left) return 2;
    if (bottom && right) return 3;
    return -1;
  }
}

/**
 * Builds a Quadtree spatial index over all visible nodes using resolved absolute positions.
 */
export function buildNodeSpatialIndex(
  nodes: readonly NFlowNode[],
  absolutePositions: ReadonlyMap<string, NFlowPoint>,
  measured?: ReadonlyMap<string, NFlowDimensions>,
  hiddenNodeIds?: ReadonlySet<string>,
): NFlowQuadtree<NFlowNode> {
  const entries: NFlowSpatialItem<NFlowNode>[] = [];
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const node of nodes) {
    if (node.hidden || hiddenNodeIds?.has(node.id)) {
      continue;
    }
    const pos = absolutePositions.get(node.id) ?? node.position;
    const dims = getNodeDimensions(node, measured);
    const rect: NFlowRect = {
      x: pos.x,
      y: pos.y,
      width: dims.width,
      height: dims.height,
    };
    entries.push({ id: node.id, rect, value: node });
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }

  const bounds: NFlowRect = Number.isFinite(minX)
    ? {
        x: minX - 64,
        y: minY - 64,
        width: Math.max(256, maxX - minX + 128),
        height: Math.max(256, maxY - minY + 128),
      }
    : { x: -500, y: -500, width: 1000, height: 1000 };

  const tree = new NFlowQuadtree<NFlowNode>(bounds);
  for (const entry of entries) {
    tree.insert(entry);
  }
  return tree;
}

/**
 * Builds a Quadtree spatial index over all connectable handles for O(log n) magnetic snapping.
 */
export function buildHandleSpatialIndex(
  handles: Iterable<NFlowHandleBounds>,
  nodesById: ReadonlyMap<string, NFlowNode>,
  absolutePositions: ReadonlyMap<string, NFlowPoint>,
  hiddenNodeIds?: ReadonlySet<string>,
): NFlowQuadtree<NFlowHandleBounds> {
  const entries: NFlowSpatialItem<NFlowHandleBounds>[] = [];
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const handle of handles) {
    if (!handle.isConnectable) {
      continue;
    }
    const node = nodesById.get(handle.nodeId);
    if (
      !node ||
      node.hidden ||
      hiddenNodeIds?.has(node.id) ||
      node.connectable === false
    ) {
      continue;
    }
    const abs = absolutePositions.get(node.id) ?? node.position;
    const rect: NFlowRect = {
      x: abs.x + handle.x,
      y: abs.y + handle.y,
      width: Math.max(1, handle.width),
      height: Math.max(1, handle.height),
    };
    entries.push({
      id: `${handle.nodeId}::${handle.type}::${handle.id ?? ''}`,
      rect,
      value: handle,
    });
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }

  const bounds: NFlowRect = Number.isFinite(minX)
    ? {
        x: minX - 64,
        y: minY - 64,
        width: Math.max(256, maxX - minX + 128),
        height: Math.max(256, maxY - minY + 128),
      }
    : { x: -500, y: -500, width: 1000, height: 1000 };

  const tree = new NFlowQuadtree<NFlowHandleBounds>(bounds);
  for (const entry of entries) {
    tree.insert(entry);
  }
  return tree;
}
