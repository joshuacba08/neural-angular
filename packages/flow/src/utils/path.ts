import type { NFlowPoint } from '@neuralangular/angular-flow/core';

/** Coordinates of a path. The edges only use M, L, Q and C with absolute points. */
function pathPoints(path: string): NFlowPoint[] {
  const numbers = path.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
  const points: NFlowPoint[] = [];
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    points.push({ x: numbers[i], y: numbers[i + 1] });
  }
  return points;
}

/** Unit vectors that go into each end of a path. */
export function getPathDirections(path: string): {
  start: NFlowPoint;
  end: NFlowPoint;
} {
  const points = pathPoints(path);
  const into = (list: NFlowPoint[]): NFlowPoint => {
    const tip = list[0];
    for (const point of list) {
      const length = Math.hypot(tip.x - point.x, tip.y - point.y);
      if (length > 0.5) {
        return {
          x: (tip.x - point.x) / length,
          y: (tip.y - point.y) / length,
        };
      }
    }
    return { x: 1, y: 0 };
  };
  return { start: into(points), end: into([...points].reverse()) };
}
