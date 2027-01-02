import type {
  NFlowPathParams,
  NFlowPathResult,
  NFlowPoint,
  NFlowPosition,
  NFlowRect,
} from './types.js';
import { getPolylinePath, getSmoothStepPath } from './paths.js';

const POSITION_DIR: Record<NFlowPosition, NFlowPoint> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
};

export interface NFlowSmartPathParams extends NFlowPathParams {
  /** Axis-aligned bounding boxes of nodes to avoid crossing. */
  obstacles?: readonly NFlowRect[];
  /** Padding margin around obstacle rectangles. Default: 18 */
  obstaclePadding?: number;
}

function pointInsideRect(pt: NFlowPoint, rect: NFlowRect): boolean {
  return (
    pt.x > rect.x &&
    pt.x < rect.x + rect.width &&
    pt.y > rect.y &&
    pt.y < rect.y + rect.height
  );
}

function segmentIntersectsRect(
  a: NFlowPoint,
  b: NFlowPoint,
  rect: NFlowRect,
): boolean {
  // Orthogonal segment check (horizontal or vertical)
  if (Math.abs(a.y - b.y) < 0.01) {
    const y = a.y;
    if (y <= rect.y || y >= rect.y + rect.height) {
      return false;
    }
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    return maxX > rect.x && minX < rect.x + rect.width;
  }

  if (Math.abs(a.x - b.x) < 0.01) {
    const x = a.x;
    if (x <= rect.x || x >= rect.x + rect.width) {
      return false;
    }
    const minY = Math.min(a.y, b.y);
    const maxY = Math.max(a.y, b.y);
    return maxY > rect.y && minY < rect.y + rect.height;
  }

  return false;
}

function dedupeSorted(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    if (out.length === 0 || Math.abs(v - out[out.length - 1]) > 1) {
      out.push(v);
    }
  }
  return out;
}

function simplifyPolyline(points: NFlowPoint[]): NFlowPoint[] {
  const deduped: NFlowPoint[] = [];
  for (const pt of points) {
    const prev = deduped[deduped.length - 1];
    if (
      !prev ||
      Math.abs(prev.x - pt.x) > 0.5 ||
      Math.abs(prev.y - pt.y) > 0.5
    ) {
      deduped.push(pt);
    }
  }

  if (deduped.length <= 2) {
    return deduped;
  }

  const out: NFlowPoint[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = out[out.length - 1];
    const b = deduped[i];
    const c = deduped[i + 1];
    const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
    const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
    if (!sameX && !sameY) {
      out.push(b);
    }
  }
  out.push(deduped[deduped.length - 1]);
  return out;
}

/** Route of `getSmartPath`. */
export interface NFlowSmartPathResult extends NFlowPathResult {
  /**
   * Part of the canvas that the route depends on. The route stays the same while
   * no obstacle appears, moves or goes away there.
   */
  area: NFlowRect;
}

function overlaps(a: NFlowRect, b: NFlowRect): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

/** Rectangle around the points and around another rectangle. */
function surround(
  points: readonly NFlowPoint[],
  margin: number,
  other?: NFlowRect,
): NFlowRect {
  let left = other?.x ?? Number.POSITIVE_INFINITY;
  let top = other?.y ?? Number.POSITIVE_INFINITY;
  let right = other ? other.x + other.width : Number.NEGATIVE_INFINITY;
  let bottom = other ? other.y + other.height : Number.NEGATIVE_INFINITY;
  for (const point of points) {
    left = Math.min(left, point.x - margin);
    top = Math.min(top, point.y - margin);
    right = Math.max(right, point.x + margin);
    bottom = Math.max(bottom, point.y + margin);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * Returns an orthogonal path that goes around the nodes with as few corners as
 * it can. It only looks at the obstacles around the line, and at the ones that
 * it finds on its way.
 */
export function getSmartPath(
  params: NFlowSmartPathParams,
): NFlowSmartPathResult {
  const { obstacles = [], obstaclePadding = 18, offset = 24 } = params;
  const margin = offset + obstaclePadding;
  let area = surround(
    [
      { x: params.sourceX, y: params.sourceY },
      { x: params.targetX, y: params.targetY },
    ],
    margin + offset,
  );
  let near = obstacles.filter((rect) => overlaps(rect, area));
  for (;;) {
    const result = routeAround({ ...params, obstacles: near });
    const wider = surround(result.points ?? [], margin, area);
    const found = obstacles.filter((rect) => overlaps(rect, wider));
    area = wider;
    // Each turn adds obstacles, so this ends.
    if (found.length === near.length) {
      return { ...result, area };
    }
    near = found;
  }
}

/** A* router over the lines that the sides of the obstacles make. */
function routeAround(params: NFlowSmartPathParams): NFlowPathResult {
  const {
    sourceX,
    sourceY,
    sourcePosition = 'right',
    targetX,
    targetY,
    targetPosition = 'left',
    borderRadius = 10,
    offset = 24,
    obstacles = [],
    obstaclePadding = 18,
  } = params;

  if (obstacles.length === 0) {
    return getSmoothStepPath(params);
  }

  const srcDir = POSITION_DIR[sourcePosition];
  const tgtDir = POSITION_DIR[targetPosition];

  const source: NFlowPoint = { x: sourceX, y: sourceY };
  const target: NFlowPoint = { x: targetX, y: targetY };
  const start: NFlowPoint = {
    x: sourceX + srcDir.x * offset,
    y: sourceY + srcDir.y * offset,
  };
  const goal: NFlowPoint = {
    x: targetX + tgtDir.x * offset,
    y: targetY + tgtDir.y * offset,
  };

  // Pad obstacles while ignoring any obstacle that already encloses start or goal
  const paddedObstacles: NFlowRect[] = [];
  for (const rect of obstacles) {
    const padded: NFlowRect = {
      x: rect.x - obstaclePadding,
      y: rect.y - obstaclePadding,
      width: rect.width + obstaclePadding * 2,
      height: rect.height + obstaclePadding * 2,
    };
    if (!pointInsideRect(start, padded) && !pointInsideRect(goal, padded)) {
      paddedObstacles.push(padded);
    }
  }

  if (paddedObstacles.length === 0) {
    return getSmoothStepPath(params);
  }

  // Build compact non-uniform orthogonal Hanan grid coordinates
  const xs: number[] = [start.x, goal.x, (start.x + goal.x) / 2];
  const ys: number[] = [start.y, goal.y, (start.y + goal.y) / 2];

  let minX = Math.min(start.x, goal.x);
  let maxX = Math.max(start.x, goal.x);
  let minY = Math.min(start.y, goal.y);
  let maxY = Math.max(start.y, goal.y);

  for (const r of paddedObstacles) {
    xs.push(r.x, r.x + r.width);
    ys.push(r.y, r.y + r.height);
    minX = Math.min(minX, r.x);
    maxX = Math.max(maxX, r.x + r.width);
    minY = Math.min(minY, r.y);
    maxY = Math.max(maxY, r.y + r.height);
  }

  // Outer perimeter channels so a route always exists around clusters
  const outerPad = Math.max(32, obstaclePadding * 2);
  xs.push(minX - outerPad, maxX + outerPad);
  ys.push(minY - outerPad, maxY + outerPad);

  const gridX = dedupeSorted(xs);
  const gridY = dedupeSorted(ys);

  const findNearestIndex = (arr: number[], value: number): number => {
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < arr.length; i++) {
      const d = Math.abs(arr[i] - value);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  };

  const startIx = findNearestIndex(gridX, start.x);
  const startIy = findNearestIndex(gridY, start.y);
  const goalIx = findNearestIndex(gridX, goal.x);
  const goalIy = findNearestIndex(gridY, goal.y);

  // State key encodes (ix, iy, dirIndex) where dirIndex: 0=none, 1=horizontal, 2=vertical
  const cols = gridX.length;
  const encode = (ix: number, iy: number, dir: number): number =>
    ((iy * cols + ix) << 2) | dir;

  const bendPenalty = 48;
  const gScore = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const closed = new Set<number>();

  const startKey = encode(startIx, startIy, 0);
  gScore.set(startKey, 0);

  interface HeapEntry {
    key: number;
    ix: number;
    iy: number;
    dir: number;
    f: number;
  }

  const open: HeapEntry[] = [
    {
      key: startKey,
      ix: startIx,
      iy: startIy,
      dir: 0,
      f:
        Math.abs(gridX[goalIx] - gridX[startIx]) +
        Math.abs(gridY[goalIy] - gridY[startIy]),
    },
  ];

  const isBlocked = (a: NFlowPoint, b: NFlowPoint): boolean => {
    for (const obs of paddedObstacles) {
      if (segmentIntersectsRect(a, b, obs)) {
        return true;
      }
    }
    return false;
  };

  let goalKey: number | null = null;
  let iterations = 0;
  const maxIterations = 2400;

  while (open.length > 0 && iterations < maxIterations) {
    iterations += 1;
    // Extract lowest f-score entry
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) {
        bestIdx = i;
      }
    }
    const current = open.splice(bestIdx, 1)[0];

    if (closed.has(current.key)) {
      continue;
    }
    closed.add(current.key);

    if (current.ix === goalIx && current.iy === goalIy) {
      goalKey = current.key;
      break;
    }

    const currPt: NFlowPoint = {
      x: gridX[current.ix],
      y: gridY[current.iy],
    };
    const currG = gScore.get(current.key) ?? 0;

    const neighbors: readonly [number, number, number][] = [
      [current.ix - 1, current.iy, 1],
      [current.ix + 1, current.iy, 1],
      [current.ix, current.iy - 1, 2],
      [current.ix, current.iy + 1, 2],
    ];

    for (const [nx, ny, nextDir] of neighbors) {
      if (nx < 0 || nx >= gridX.length || ny < 0 || ny >= gridY.length) {
        continue;
      }
      const nextKey = encode(nx, ny, nextDir);
      if (closed.has(nextKey)) {
        continue;
      }

      const nextPt: NFlowPoint = { x: gridX[nx], y: gridY[ny] };
      if (isBlocked(currPt, nextPt)) {
        continue;
      }

      const stepDist =
        Math.abs(nextPt.x - currPt.x) + Math.abs(nextPt.y - currPt.y);
      const turnCost =
        current.dir !== 0 && current.dir !== nextDir ? bendPenalty : 0;
      const tentativeG = currG + stepDist + turnCost;

      if (tentativeG < (gScore.get(nextKey) ?? Number.POSITIVE_INFINITY)) {
        gScore.set(nextKey, tentativeG);
        cameFrom.set(nextKey, current.key);
        const h =
          Math.abs(gridX[goalIx] - nextPt.x) +
          Math.abs(gridY[goalIy] - nextPt.y);
        open.push({
          key: nextKey,
          ix: nx,
          iy: ny,
          dir: nextDir,
          f: tentativeG + h,
        });
      }
    }
  }

  if (goalKey === null) {
    return getSmoothStepPath(params);
  }

  // Reconstruct grid points
  const route: NFlowPoint[] = [];
  let cursor: number | undefined = goalKey;
  while (cursor !== undefined) {
    const cell = cursor >> 2;
    const iy = Math.floor(cell / cols);
    const ix = cell % cols;
    route.push({ x: gridX[ix], y: gridY[iy] });
    cursor = cameFrom.get(cursor);
  }
  route.reverse();

  const fullPoints = simplifyPolyline([source, start, ...route, goal, target]);
  return getPolylinePath(fullPoints, borderRadius);
}
