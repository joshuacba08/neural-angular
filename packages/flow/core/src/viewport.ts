import type {
  NFlowDimensions,
  NFlowFitViewOptions,
  NFlowNode,
  NFlowPoint,
  NFlowRect,
  NFlowViewport,
} from './types.js';
import { getLanesLayout } from './lanes.js';
import { getRecordLayout } from './record.js';

export const DEFAULT_NODE_DIMENSIONS: Readonly<NFlowDimensions> = {
  width: 220,
  height: 84,
};

/** Limits a number to a range. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Converts a point in client/viewport screen coordinates into flow canvas coordinates.
 */
export function screenToFlowPosition(
  screenPoint: NFlowPoint,
  viewport: NFlowViewport,
  containerOrigin: NFlowPoint = { x: 0, y: 0 },
): NFlowPoint {
  const zoom = viewport.zoom || 1;
  return {
    x: (screenPoint.x - containerOrigin.x - viewport.x) / zoom,
    y: (screenPoint.y - containerOrigin.y - viewport.y) / zoom,
  };
}

/**
 * Converts a point in flow canvas coordinates into client/viewport screen coordinates.
 */
export function flowToScreenPosition(
  flowPoint: NFlowPoint,
  viewport: NFlowViewport,
  containerOrigin: NFlowPoint = { x: 0, y: 0 },
): NFlowPoint {
  return {
    x: flowPoint.x * viewport.zoom + viewport.x + containerOrigin.x,
    y: flowPoint.y * viewport.zoom + viewport.y + containerOrigin.y,
  };
}

/**
 * Computes a new viewport zoomed toward a local container anchor point
 * so the canvas point underneath the cursor stays fixed.
 */
export function zoomAtPoint(
  viewport: NFlowViewport,
  targetZoom: number,
  anchorLocalPoint: NFlowPoint,
  minZoom = 0.2,
  maxZoom = 3,
): NFlowViewport {
  const nextZoom = clamp(targetZoom, minZoom, maxZoom);
  if (nextZoom === viewport.zoom) {
    return viewport;
  }

  const flowAnchorX = (anchorLocalPoint.x - viewport.x) / viewport.zoom;
  const flowAnchorY = (anchorLocalPoint.y - viewport.y) / viewport.zoom;

  return {
    x: anchorLocalPoint.x - flowAnchorX * nextZoom,
    y: anchorLocalPoint.y - flowAnchorY * nextZoom,
    zoom: nextZoom,
  };
}

/** Moves a point to the closest grid position. */
export function snapPositionToGrid(
  point: NFlowPoint,
  grid: readonly [number, number],
): NFlowPoint {
  const gx = grid[0] > 0 ? grid[0] : 1;
  const gy = grid[1] > 0 ? grid[1] : 1;
  return {
    x: Math.round(point.x / gx) * gx,
    y: Math.round(point.y / gy) * gy,
  };
}

/** Returns the measured size of a node, or its declared or default size. */
export function getNodeDimensions(
  node: Pick<NFlowNode, 'id' | 'width' | 'height' | 'type' | 'lanes' | 'record'> & {
    readonly data?: unknown;
  },
  measured?: ReadonlyMap<string, NFlowDimensions>,
  fallback: NFlowDimensions = node.type === 'shape'
    ? { width: 200, height: 180 }
    : DEFAULT_NODE_DIMENSIONS,
): NFlowDimensions {
  const layout = getLanesLayout(node) ?? getRecordLayout(node);
  if (layout) {
    return { width: layout.width, height: layout.height };
  }
  const m = measured?.get(node.id);
  return {
    width: m?.width ?? node.width ?? fallback.width,
    height: m?.height ?? node.height ?? fallback.height,
  };
}

/** Returns the area that contains the nodes. */
export function getNodesBounds(
  nodes: readonly NFlowNode[],
  measured?: ReadonlyMap<string, NFlowDimensions>,
  options: {
    includeHiddenNodes?: boolean;
    absolutePositions?: ReadonlyMap<string, NFlowPoint>;
    hiddenNodeIds?: ReadonlySet<string>;
  } = {},
): NFlowRect {
  const visible = options.includeHiddenNodes
    ? nodes
    : nodes.filter((n) => !n.hidden && !options.hiddenNodeIds?.has(n.id));

  if (visible.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const node of visible) {
    const pos = options.absolutePositions?.get(node.id) ?? node.position;
    const dims = getNodeDimensions(node, measured);
    minX = Math.min(minX, pos.x);
    minY = Math.min(minY, pos.y);
    maxX = Math.max(maxX, pos.x + dims.width);
    maxY = Math.max(maxY, pos.y + dims.height);
  }

  return {
    x: minX,
    y: minY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

/** Returns the viewport that shows the whole area inside the container. */
export function calculateFitViewViewport(
  bounds: NFlowRect,
  containerSize: NFlowDimensions,
  options: NFlowFitViewOptions = {},
): NFlowViewport {
  const padding = options.padding ?? 0.14;
  const minZoom = options.minZoom ?? 0.2;
  const maxZoom = options.maxZoom ?? 2;

  if (
    bounds.width <= 0 ||
    bounds.height <= 0 ||
    containerSize.width <= 0 ||
    containerSize.height <= 0
  ) {
    return { x: 0, y: 0, zoom: 1 };
  }

  const paddedRatio = Math.max(0.05, 1 - padding * 2);
  const xZoom = (containerSize.width * paddedRatio) / bounds.width;
  const yZoom = (containerSize.height * paddedRatio) / bounds.height;
  const zoom = clamp(Math.min(xZoom, yZoom), minZoom, maxZoom);

  const boundsCenterX = bounds.x + bounds.width / 2;
  const boundsCenterY = bounds.y + bounds.height / 2;

  return {
    x: containerSize.width / 2 - boundsCenterX * zoom,
    y: containerSize.height / 2 - boundsCenterY * zoom,
    zoom,
  };
}

/** Checks whether two rectangles touch or overlap. */
export function rectsIntersect(a: NFlowRect, b: NFlowRect): boolean {
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  );
}

/** Returns the rectangle between two opposite corners. */
export function normalizeRect(start: NFlowPoint, end: NFlowPoint): NFlowRect {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  return {
    x,
    y,
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  };
}
