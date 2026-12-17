import type {
  NFlowDimensions,
  NFlowEdgeType,
  NFlowHandleBounds,
  NFlowPathParams,
  NFlowPathResult,
  NFlowPoint,
  NFlowPosition,
} from './types.js';

const POSITION_VECTOR: Record<NFlowPosition, NFlowPoint> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
};

function calculateControlOffset(distance: number, curvature: number): number {
  if (distance >= 0) {
    return 0.5 * distance;
  }
  return curvature * 25 * Math.sqrt(-distance);
}

function getControlWithCurvature(
  pos: NFlowPosition,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curvature: number,
): [number, number] {
  switch (pos) {
    case 'left':
      return [x1 - calculateControlOffset(x1 - x2, curvature), y1];
    case 'right':
      return [x1 + calculateControlOffset(x2 - x1, curvature), y1];
    case 'top':
      return [x1, y1 - calculateControlOffset(y1 - y2, curvature)];
    case 'bottom':
      return [x1, y1 + calculateControlOffset(y2 - y1, curvature)];
  }
}

/**
 * Exact cubic Bezier curve with adaptive control points aligned to handle normals.
 */
export function getBezierPath(params: NFlowPathParams): NFlowPathResult {
  const {
    sourceX,
    sourceY,
    sourcePosition = 'right',
    targetX,
    targetY,
    targetPosition = 'left',
    curvature = 0.25,
  } = params;

  const [sourceControlX, sourceControlY] = getControlWithCurvature(
    sourcePosition,
    sourceX,
    sourceY,
    targetX,
    targetY,
    curvature,
  );
  const [targetControlX, targetControlY] = getControlWithCurvature(
    targetPosition,
    targetX,
    targetY,
    sourceX,
    sourceY,
    curvature,
  );

  // Exact midpoint of cubic Bezier at t = 0.5
  const labelX =
    0.125 * sourceX +
    0.375 * sourceControlX +
    0.375 * targetControlX +
    0.125 * targetX;
  const labelY =
    0.125 * sourceY +
    0.375 * sourceControlY +
    0.375 * targetControlY +
    0.125 * targetY;

  return {
    path: `M${sourceX},${sourceY} C${sourceControlX},${sourceControlY} ${targetControlX},${targetControlY} ${targetX},${targetY}`,
    labelX,
    labelY,
    offsetX: Math.abs(labelX - sourceX),
    offsetY: Math.abs(labelY - sourceY),
  };
}

/**
 * Simple smooth Bezier curve using midpoint projections along handle axes.
 */
export function getSimpleBezierPath(params: NFlowPathParams): NFlowPathResult {
  const {
    sourceX,
    sourceY,
    sourcePosition = 'right',
    targetX,
    targetY,
    targetPosition = 'left',
  } = params;

  const isSourceHorizontal =
    sourcePosition === 'left' || sourcePosition === 'right';
  const isTargetHorizontal =
    targetPosition === 'left' || targetPosition === 'right';

  const sourceControlX = isSourceHorizontal
    ? (sourceX + targetX) / 2
    : sourceX;
  const sourceControlY = isSourceHorizontal
    ? sourceY
    : (sourceY + targetY) / 2;
  const targetControlX = isTargetHorizontal
    ? (sourceX + targetX) / 2
    : targetX;
  const targetControlY = isTargetHorizontal
    ? targetY
    : (sourceY + targetY) / 2;

  const labelX =
    0.125 * sourceX +
    0.375 * sourceControlX +
    0.375 * targetControlX +
    0.125 * targetX;
  const labelY =
    0.125 * sourceY +
    0.375 * sourceControlY +
    0.375 * targetControlY +
    0.125 * targetY;

  return {
    path: `M${sourceX},${sourceY} C${sourceControlX},${sourceControlY} ${targetControlX},${targetControlY} ${targetX},${targetY}`,
    labelX,
    labelY,
    offsetX: Math.abs(labelX - sourceX),
    offsetY: Math.abs(labelY - sourceY),
  };
}

/**
 * Direct straight-line SVG path between source and target.
 */
export function getStraightPath(params: NFlowPathParams): NFlowPathResult {
  const { sourceX, sourceY, targetX, targetY } = params;
  const labelX = (sourceX + targetX) / 2;
  const labelY = (sourceY + targetY) / 2;

  return {
    path: `M${sourceX},${sourceY} L${targetX},${targetY}`,
    labelX,
    labelY,
    offsetX: Math.abs(labelX - sourceX),
    offsetY: Math.abs(labelY - sourceY),
  };
}

function getOrthogonalPoints(
  source: NFlowPoint,
  sourcePosition: NFlowPosition,
  target: NFlowPoint,
  targetPosition: NFlowPosition,
  offset: number,
): NFlowPoint[] {
  const srcDir = POSITION_VECTOR[sourcePosition];
  const tgtDir = POSITION_VECTOR[targetPosition];

  const sourceGapped: NFlowPoint = {
    x: source.x + srcDir.x * offset,
    y: source.y + srcDir.y * offset,
  };
  const targetGapped: NFlowPoint = {
    x: target.x + tgtDir.x * offset,
    y: target.y + tgtDir.y * offset,
  };

  const centerX = (sourceGapped.x + targetGapped.x) / 2;
  const centerY = (sourceGapped.y + targetGapped.y) / 2;

  const srcHorizontal = srcDir.x !== 0;
  const tgtHorizontal = tgtDir.x !== 0;

  let middlePoints: NFlowPoint[] = [];

  if (srcHorizontal && tgtHorizontal) {
    // Both horizontal (e.g. right -> left, left -> right, right -> right)
    const isFacingForward =
      srcDir.x * tgtDir.x < 0 &&
      (srcDir.x > 0
        ? sourceGapped.x <= targetGapped.x
        : sourceGapped.x >= targetGapped.x);

    if (isFacingForward) {
      middlePoints = [
        { x: centerX, y: sourceGapped.y },
        { x: centerX, y: targetGapped.y },
      ];
    } else if (srcDir.x === tgtDir.x) {
      // Same side (right -> right or left -> left)
      const outerX =
        srcDir.x > 0
          ? Math.max(sourceGapped.x, targetGapped.x)
          : Math.min(sourceGapped.x, targetGapped.x);
      middlePoints = [
        { x: outerX, y: sourceGapped.y },
        { x: outerX, y: targetGapped.y },
      ];
    } else {
      // Loopback: route around vertical midpoint
      const detourY =
        Math.abs(sourceGapped.y - targetGapped.y) < offset * 2
          ? sourceGapped.y + offset * 2
          : centerY;
      middlePoints = [
        { x: sourceGapped.x, y: detourY },
        { x: targetGapped.x, y: detourY },
      ];
    }
  } else if (!srcHorizontal && !tgtHorizontal) {
    // Both vertical (e.g. bottom -> top, top -> bottom, bottom -> bottom)
    const isFacingForward =
      srcDir.y * tgtDir.y < 0 &&
      (srcDir.y > 0
        ? sourceGapped.y <= targetGapped.y
        : sourceGapped.y >= targetGapped.y);

    if (isFacingForward) {
      middlePoints = [
        { x: sourceGapped.x, y: centerY },
        { x: targetGapped.x, y: centerY },
      ];
    } else if (srcDir.y === tgtDir.y) {
      const outerY =
        srcDir.y > 0
          ? Math.max(sourceGapped.y, targetGapped.y)
          : Math.min(sourceGapped.y, targetGapped.y);
      middlePoints = [
        { x: sourceGapped.x, y: outerY },
        { x: targetGapped.x, y: outerY },
      ];
    } else {
      const detourX =
        Math.abs(sourceGapped.x - targetGapped.x) < offset * 2
          ? sourceGapped.x + offset * 2
          : centerX;
      middlePoints = [
        { x: detourX, y: sourceGapped.y },
        { x: detourX, y: targetGapped.y },
      ];
    }
  } else if (srcHorizontal && !tgtHorizontal) {
    // Horizontal source -> vertical target
    const canSingleBend =
      (srcDir.x > 0
        ? targetGapped.x >= sourceGapped.x
        : targetGapped.x <= sourceGapped.x) &&
      (tgtDir.y > 0
        ? sourceGapped.y >= targetGapped.y
        : sourceGapped.y <= targetGapped.y);

    if (canSingleBend) {
      middlePoints = [{ x: targetGapped.x, y: sourceGapped.y }];
    } else {
      middlePoints = [
        { x: sourceGapped.x, y: centerY },
        { x: targetGapped.x, y: centerY },
      ];
    }
  } else {
    // Vertical source -> horizontal target
    const canSingleBend =
      (srcDir.y > 0
        ? targetGapped.y >= sourceGapped.y
        : targetGapped.y <= sourceGapped.y) &&
      (tgtDir.x > 0
        ? sourceGapped.x >= targetGapped.x
        : sourceGapped.x <= targetGapped.x);

    if (canSingleBend) {
      middlePoints = [{ x: sourceGapped.x, y: targetGapped.y }];
    } else {
      middlePoints = [
        { x: centerX, y: sourceGapped.y },
        { x: centerX, y: targetGapped.y },
      ];
    }
  }

  return simplifyOrthogonalPoints([
    source,
    sourceGapped,
    ...middlePoints,
    targetGapped,
    target,
  ]);
}

function simplifyOrthogonalPoints(points: NFlowPoint[]): NFlowPoint[] {
  const deduped: NFlowPoint[] = [];
  for (const pt of points) {
    const prev = deduped[deduped.length - 1];
    if (
      !prev ||
      Math.abs(prev.x - pt.x) > 0.01 ||
      Math.abs(prev.y - pt.y) > 0.01
    ) {
      deduped.push(pt);
    }
  }

  if (deduped.length <= 2) {
    return deduped;
  }

  const simplified: NFlowPoint[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = simplified[simplified.length - 1];
    const b = deduped[i];
    const c = deduped[i + 1];

    const collinearX =
      Math.abs(a.x - b.x) < 0.01 && Math.abs(b.x - c.x) < 0.01;
    const collinearY =
      Math.abs(a.y - b.y) < 0.01 && Math.abs(b.y - c.y) < 0.01;

    if (!collinearX && !collinearY) {
      simplified.push(b);
    }
  }
  simplified.push(deduped[deduped.length - 1]);
  return simplified;
}

/** Returns the SVG path of a line through the points, with rounded corners. */
export function buildRoundedPolylinePath(
  points: NFlowPoint[],
  borderRadius: number,
): string {
  if (points.length === 0) {
    return '';
  }
  if (points.length === 1) {
    return `M${points[0].x},${points[0].y}`;
  }

  let d = `M${points[0].x},${points[0].y}`;

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    if (borderRadius <= 0) {
      d += ` L${curr.x},${curr.y}`;
      continue;
    }

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dist1 = Math.hypot(dx1, dy1);

    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const dist2 = Math.hypot(dx2, dy2);

    const radius = Math.min(borderRadius, dist1 / 2, dist2 / 2);

    if (radius <= 0.01 || dist1 <= 0.01 || dist2 <= 0.01) {
      d += ` L${curr.x},${curr.y}`;
      continue;
    }

    const startX = curr.x - (dx1 / dist1) * radius;
    const startY = curr.y - (dy1 / dist1) * radius;
    const endX = curr.x + (dx2 / dist2) * radius;
    const endY = curr.y + (dy2 / dist2) * radius;

    d += ` L${startX},${startY} Q${curr.x},${curr.y} ${endX},${endY}`;
  }

  const last = points[points.length - 1];
  d += ` L${last.x},${last.y}`;
  return d;
}

/** Returns the point of a line where its label fits best. */
export function findPolylineLabelPoint(points: NFlowPoint[]): NFlowPoint {
  if (points.length < 2) {
    return points[0] ?? { x: 0, y: 0 };
  }

  // Pick the longest interior segment (or longest overall if only 2-3 points)
  let bestStart = points[0];
  let bestEnd = points[1];
  let bestDist = -1;

  const startIndex = points.length > 3 ? 1 : 0;
  const endIndex = points.length > 3 ? points.length - 2 : points.length - 1;

  for (let i = startIndex; i < endIndex; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (dist > bestDist) {
      bestDist = dist;
      bestStart = a;
      bestEnd = b;
    }
  }

  return {
    x: (bestStart.x + bestEnd.x) / 2,
    y: (bestStart.y + bestEnd.y) / 2,
  };
}

/**
 * Orthogonal Manhattan path with smooth rounded quadratic corners.
 */
export function getSmoothStepPath(params: NFlowPathParams): NFlowPathResult {
  const {
    sourceX,
    sourceY,
    sourcePosition = 'right',
    targetX,
    targetY,
    targetPosition = 'left',
    borderRadius = 10,
    offset = 24,
  } = params;

  const points = getOrthogonalPoints(
    { x: sourceX, y: sourceY },
    sourcePosition,
    { x: targetX, y: targetY },
    targetPosition,
    offset,
  );

  const path = buildRoundedPolylinePath(points, borderRadius);
  const label = findPolylineLabelPoint(points);

  return {
    path,
    labelX: label.x,
    labelY: label.y,
    offsetX: Math.abs(label.x - sourceX),
    offsetY: Math.abs(label.y - sourceY),
  };
}

/**
 * Sharp orthogonal step path (borderRadius = 0).
 */
export function getStepPath(params: NFlowPathParams): NFlowPathResult {
  return getSmoothStepPath({ ...params, borderRadius: 0 });
}

/**
 * Routes an edge cleanly through user-defined intermediate waypoints with rounded corners.
 */
export function getWaypointPath(
  source: NFlowPoint,
  target: NFlowPoint,
  waypoints: readonly NFlowPoint[],
  borderRadius = 12,
): NFlowPathResult {
  const points: NFlowPoint[] = [source, ...waypoints, target];
  const path = buildRoundedPolylinePath(points, borderRadius);
  const label = findPolylineLabelPoint(points);
  return {
    path,
    labelX: label.x,
    labelY: label.y,
    offsetX: Math.abs(label.x - source.x),
    offsetY: Math.abs(label.y - source.y),
  };
}

/**
 * Unified path dispatcher by edge type.
 */
export function getEdgePath(
  type: NFlowEdgeType,
  params: NFlowPathParams,
): NFlowPathResult {
  switch (type) {
    case 'straight':
      return getStraightPath(params);
    case 'step':
      return getStepPath(params);
    case 'smoothstep':
    case 'smart':
      return getSmoothStepPath(params);
    case 'simplebezier':
      return getSimpleBezierPath(params);
    case 'bezier':
    default:
      return getBezierPath(params);
  }
}

/**
 * Returns the exact anchor point of a handle in flow space, falling back
 * cleanly to the node border midpoint when handle bounds are not yet measured (e.g. SSR).
 */
export function getHandleAnchorPoint(
  nodePosition: NFlowPoint,
  nodeDimensions: NFlowDimensions,
  position: NFlowPosition,
  handleBounds?: NFlowHandleBounds,
): NFlowPoint {
  if (handleBounds) {
    return {
      x: nodePosition.x + handleBounds.x + handleBounds.width / 2,
      y: nodePosition.y + handleBounds.y + handleBounds.height / 2,
    };
  }

  switch (position) {
    case 'left':
      return {
        x: nodePosition.x,
        y: nodePosition.y + nodeDimensions.height / 2,
      };
    case 'right':
      return {
        x: nodePosition.x + nodeDimensions.width,
        y: nodePosition.y + nodeDimensions.height / 2,
      };
    case 'top':
      return {
        x: nodePosition.x + nodeDimensions.width / 2,
        y: nodePosition.y,
      };
    case 'bottom':
      return {
        x: nodePosition.x + nodeDimensions.width / 2,
        y: nodePosition.y + nodeDimensions.height,
      };
  }
}
