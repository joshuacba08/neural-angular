import type { NFlowPoint } from './types.js';

/** Straight parts that stand for each curve. */
const CURVE_STEPS = 16;

/** Each command of a path, as the points that it goes through. The edges only use M, L, Q and C with absolute points. */
function getPathParts(path: string): NFlowPoint[][] {
  const parts: NFlowPoint[][] = [];
  let from: NFlowPoint = { x: 0, y: 0 };
  for (const [, command, text] of path.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const n = text.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
    const to = { x: n[n.length - 2], y: n[n.length - 1] };
    if (command === 'L') {
      parts.push([from, to]);
    } else if (command !== 'M') {
      const a = from;
      const [x1, y1] = n;
      const part = [a];
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const t = i / CURVE_STEPS;
        const u = 1 - t;
        part.push(
          command === 'Q'
            ? {
                x: u * u * a.x + 2 * u * t * x1 + t * t * to.x,
                y: u * u * a.y + 2 * u * t * y1 + t * t * to.y,
              }
            : {
                x: u ** 3 * a.x + 3 * u * u * t * x1 + 3 * u * t * t * n[2] + t ** 3 * to.x,
                y: u ** 3 * a.y + 3 * u * u * t * y1 + 3 * u * t * t * n[3] + t ** 3 * to.y,
              },
        );
      }
      parts.push(part);
    }
    from = to;
  }
  return parts;
}

const distance = (a: NFlowPoint, b: NFlowPoint): number =>
  Math.hypot(b.x - a.x, b.y - a.y);

/** Returns the point of the path of an edge at a place between 0 (start) and 1 (end). */
export function getPointOnPath(path: string, position: number): NFlowPoint {
  const points = getPathParts(path).flat();
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distance(points[i - 1], points[i]);
  }
  let left = total * Math.min(1, Math.max(0, position));
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const length = distance(a, b);
    if (length > 0 && left <= length) {
      const t = left / length;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    left -= length;
  }
  return points[points.length - 1] ?? { x: 0, y: 0 };
}

/** Returns the place, between 0 and 1, where the path of an edge is closest to a point. */
export function getClosestPathPosition(path: string, point: NFlowPoint): number {
  const points = getPathParts(path).flat();
  let total = 0;
  let best = Number.POSITIVE_INFINITY;
  let at = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const length = distance(a, b);
    if (length === 0) {
      continue;
    }
    const along =
      ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) /
      (length * length);
    const t = Math.min(1, Math.max(0, along));
    const d = distance(point, {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    });
    if (d < best) {
      best = d;
      at = total + length * t;
    }
    total += length;
  }
  return total > 0 ? at / total : 0;
}

/**
 * Returns a point of each curve of a path, at a place between 0 and 1. With
 * waypoints there is a curve between each two of them.
 */
export function getPointOnEachCurve(path: string, position = 0.5): NFlowPoint[] {
  return getPathParts(path).map((part) => {
    const at = position * (part.length - 1);
    const i = Math.min(part.length - 2, Math.floor(at));
    const [a, b] = [part[i], part[i + 1]];
    return { x: a.x + (b.x - a.x) * (at - i), y: a.y + (b.y - a.y) * (at - i) };
  });
}

/**
 * Returns the points that a path has written, also the ones that only pull a
 * curve. The line is always inside the area that they take.
 */
export function getPathCoordinates(path: string): NFlowPoint[] {
  const numbers = path.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
  const points: NFlowPoint[] = [];
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    points.push({ x: numbers[i], y: numbers[i + 1] });
  }
  return points;
}

/** Returns unit vectors from the line of an edge into each of its ends. */
export function getPathDirections(path: string): {
  start: NFlowPoint;
  end: NFlowPoint;
} {
  const points = getPathCoordinates(path);
  const into = (list: NFlowPoint[]): NFlowPoint => {
    const tip = list[0];
    for (const point of list) {
      const length = distance(tip, point);
      if (length > 0.5) {
        return { x: (tip.x - point.x) / length, y: (tip.y - point.y) / length };
      }
    }
    return { x: 1, y: 0 };
  };
  return { start: into(points), end: into([...points].reverse()) };
}
