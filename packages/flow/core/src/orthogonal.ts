import type { NFlowPoint, NFlowPosition } from './types.js';

/** Right, down, left and up. Two directions that differ by 2 are opposite. */
const DIRECTIONS: readonly NFlowPoint[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

const DIRECTION_OF: Readonly<Record<NFlowPosition, number>> = {
  right: 0,
  bottom: 1,
  left: 2,
  top: 3,
};

/** What the router avoids, as the length of line that it prefers to draw instead. */
const COST = {
  bend: 60,
  /** A corner on a waypoint. It goes straight through it if it can. */
  bendAtPoint: 20,
  /** The line leaves or arrives along the side of the node. */
  sideways: 600,
  /** The line goes back over itself. */
  back: 5000,
};

const SAME = 0.5;

/** Options of `getOrthogonalRoute`. */
export interface NFlowOrthogonalRouteOptions {
  /** Side of the source node where the line leaves. Default: `'right'`. */
  sourcePosition?: NFlowPosition;
  /** Side of the target node where the line arrives. Default: `'left'`. */
  targetPosition?: NFlowPosition;
  /** Distance from the nodes to the first corner, when the line has to turn around. Default: 24. */
  offset?: number;
}

interface Route {
  readonly cost: number;
  readonly points: readonly NFlowPoint[];
}

/** Ways to go from a point to another one with horizontal and vertical lines. */
function getLegs(a: NFlowPoint, b: NFlowPoint, offset: number): NFlowPoint[][] {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const vertical = (x: number) => [{ x, y: a.y }, { x, y: b.y }, b];
  const horizontal = (y: number) => [{ x: a.x, y }, { x: b.x, y }, b];
  const legs = [
    [{ x: b.x, y: a.y }, b],
    [{ x: a.x, y: b.y }, b],
    vertical(mx),
    horizontal(my),
    vertical(Math.min(a.x, b.x) - offset),
    vertical(Math.max(a.x, b.x) + offset),
    horizontal(Math.min(a.y, b.y) - offset),
    horizontal(Math.max(a.y, b.y) + offset),
  ];
  if (Math.abs(a.x - b.x) < SAME || Math.abs(a.y - b.y) < SAME) {
    legs.unshift([b]);
  }
  return legs;
}

/**
 * Returns the corners of a line that only goes horizontal and vertical, leaves
 * straight from both nodes and passes through the waypoints.
 */
export function getOrthogonalRoute(
  source: NFlowPoint,
  target: NFlowPoint,
  waypoints: readonly NFlowPoint[],
  options: NFlowOrthogonalRouteOptions = {},
): NFlowPoint[] {
  const { sourcePosition = 'right', targetPosition = 'left', offset = 24 } = options;
  const leave = DIRECTION_OF[sourcePosition];
  const arrive = (DIRECTION_OF[targetPosition] + 2) % 4;
  const away = (point: NFlowPoint, direction: number, length: number) => ({
    x: point.x + DIRECTIONS[direction].x * length,
    y: point.y + DIRECTIONS[direction].y * length,
  });

  // The best route to the last point, for each direction in which it arrives.
  let routes = new Map<number, Route>([[leave, { cost: 0, points: [source] }]]);
  const stops = [...waypoints, target];
  stops.forEach((stop, index) => {
    const isFirst = index === 0;
    const isLast = index === stops.length - 1;
    const next = new Map<number, Route>();
    for (const [direction, route] of routes) {
      const from = route.points[route.points.length - 1];
      const starts = isFirst ? [[], [away(from, leave, offset)]] : [[]];
      const ends = isLast ? [[], [away(stop, arrive, -offset)]] : [[]];
      for (const start of starts) {
        for (const end of ends) {
          const a = start[0] ?? from;
          const b = end[0] ?? stop;
          for (const leg of getLegs(a, b, offset)) {
            const points = end.length > 0 ? [...start, ...leg, stop] : [...start, ...leg];
            let cost = route.cost;
            let current = direction;
            let previous = from;
            let first = true;
            for (const point of points) {
              const dx = point.x - previous.x;
              const dy = point.y - previous.y;
              const length = Math.abs(dx) + Math.abs(dy);
              if (length < SAME) {
                continue;
              }
              const heading =
                Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
              const turn = Math.abs(heading - current);
              if (turn === 2) {
                cost += COST.back;
              } else if (turn !== 0) {
                cost += COST.bend;
                if (first) {
                  cost += isFirst ? COST.sideways : COST.bendAtPoint;
                }
              }
              cost += length;
              first = false;
              current = heading;
              previous = point;
            }
            if (isLast && current !== arrive) {
              cost += Math.abs(current - arrive) === 2 ? COST.back : COST.sideways;
            }
            const key = isLast ? arrive : current;
            const best = next.get(key);
            if (!best || cost < best.cost) {
              next.set(key, { cost, points: [...route.points, ...points] });
            }
          }
        }
      }
    }
    routes = next;
  });

  return simplifyOrthogonalPoints([...(routes.get(arrive)?.points ?? [source, target])], SAME);
}

/** Takes away the points that are not a corner. */
export function simplifyOrthogonalPoints(
  points: readonly NFlowPoint[],
  tolerance = 0.01,
): NFlowPoint[] {
  const same = (a: number, b: number) => Math.abs(a - b) < tolerance;
  const unique = points.filter(
    (point, i) =>
      i === 0 || !same(point.x, points[i - 1].x) || !same(point.y, points[i - 1].y),
  );
  if (unique.length <= 2) {
    return unique;
  }
  const corners: NFlowPoint[] = [unique[0]];
  for (let i = 1; i < unique.length - 1; i++) {
    const a = corners[corners.length - 1];
    const b = unique[i];
    const c = unique[i + 1];
    if (
      !(same(a.x, b.x) && same(b.x, c.x)) &&
      !(same(a.y, b.y) && same(b.y, c.y))
    ) {
      corners.push(b);
    }
  }
  corners.push(unique[unique.length - 1]);
  return corners;
}

/** Whether a part of an orthogonal route goes from left to right, or the other way. */
export function isHorizontalSegment(
  route: readonly NFlowPoint[],
  index: number,
): boolean {
  const a = route[index];
  const b = route[index + 1];
  return Math.abs(a.x - b.x) >= Math.abs(a.y - b.y);
}

/**
 * Moves a part of an orthogonal route up or down if it is horizontal, and to the
 * sides if it is vertical. Returns the waypoints that keep the new route: one in
 * the middle of each part that is not next to a node.
 */
export function moveRouteSegment(
  route: readonly NFlowPoint[],
  index: number,
  delta: number,
): NFlowPoint[] {
  const points = route.map((point) => ({ ...point }));
  const axis = isHorizontalSegment(route, index) ? 'y' : 'x';
  points[index][axis] += delta;
  points[index + 1][axis] += delta;

  const waypoints: NFlowPoint[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const touchesNode = i === 0 || i === points.length - 2;
    if (
      i !== index &&
      (touchesNode || Math.hypot(b.x - a.x, b.y - a.y) < 1)
    ) {
      continue;
    }
    waypoints.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }
  return waypoints;
}

/** An edge of type `tree`, for `getTrunkLengths`. */
export interface NFlowTreeBranch {
  /** Edges with the same key share their trunk. Use the source node and its handle. */
  readonly key: string;
  readonly source: NFlowPoint;
  readonly sourcePosition: NFlowPosition;
  readonly target: NFlowPoint;
}

/**
 * Returns the length of the trunk that several edges share, by their key. It
 * goes to the middle of the way to the closest target that is in front.
 */
export function getTrunkLengths(
  branches: Iterable<NFlowTreeBranch>,
): Map<string, number> {
  const lengths = new Map<string, number>();
  for (const { key, source, sourcePosition, target } of branches) {
    const { x, y } = DIRECTIONS[DIRECTION_OF[sourcePosition]];
    const ahead = (target.x - source.x) * x + (target.y - source.y) * y;
    if (ahead > 0) {
      lengths.set(key, Math.min(lengths.get(key) ?? Number.POSITIVE_INFINITY, ahead / 2));
    }
  }
  return lengths;
}
