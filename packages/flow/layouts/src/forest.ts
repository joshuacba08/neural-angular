import type {
  NFlowLayoutDirection,
  NFlowLayoutGraph,
  NFlowLayoutNode,
  NFlowPoint,
} from '@neuralangular/angular-flow/core';

export interface Branch {
  readonly node: NFlowLayoutNode;
  readonly children: readonly Branch[];
}

/**
 * Turns the graph into trees. A node with several parents goes with the one
 * that is nearest to the root, and a cycle starts at its first node.
 */
export function getForest({ nodes, edges }: NFlowLayoutGraph): Branch[] {
  const branches = new Map(
    nodes.map((node) => [node.id, { node, children: [] as Branch[] }]),
  );
  const next = new Map<string, string[]>();
  const hasParent = new Set<string>();
  for (const { source, target } of edges) {
    if (source !== target && branches.has(source) && branches.has(target)) {
      next.set(source, [...(next.get(source) ?? []), target]);
      hasParent.add(target);
    }
  }
  const seen = new Set<string>();
  const roots: Branch[] = [];
  const grow = (id: string) => {
    if (seen.has(id)) {
      return;
    }
    seen.add(id);
    roots.push(branches.get(id)!);
    const queue = [id];
    for (let i = 0; i < queue.length; i++) {
      for (const child of next.get(queue[i]) ?? []) {
        if (!seen.has(child)) {
          seen.add(child);
          branches.get(queue[i])!.children.push(branches.get(child)!);
          queue.push(child);
        }
      }
    }
  };
  nodes.filter(({ id }) => !hasParent.has(id)).forEach(({ id }) => grow(id));
  nodes.forEach(({ id }) => grow(id));
  return roots;
}

/** All the branches of the trees, each one before its children, with its depth. */
export function getLevels(roots: readonly Branch[]): Branch[][] {
  const levels: Branch[][] = [];
  let level = [...roots];
  while (level.length > 0) {
    levels.push(level);
    level = level.flatMap(({ children }) => children);
  }
  return levels;
}

/** Outline of a tree. The deepest level goes first, so a parent is added at the end. */
interface Contour {
  starts: number[];
  ends: number[];
  shift: number;
}

/**
 * Places the trees side by side along one axis, as near as they can be, and
 * each parent in the middle of its children. Returns the centers.
 */
export function getBreadths(
  levels: readonly (readonly Branch[])[],
  sizeOf: (node: NFlowLayoutNode) => number,
  gap: number,
): Map<Branch, number> {
  const contours = new Map<Branch, Contour>();
  /** Distance from each branch to its parent. */
  const offsets = new Map<Branch, number>();

  const join = (branches: readonly Branch[]): Contour | undefined => {
    let all: Contour | undefined;
    let last = 0;
    for (const branch of branches) {
      const own = contours.get(branch)!;
      contours.delete(branch);
      if (!all) {
        all = own;
        offsets.set(branch, 0);
        continue;
      }
      const shared = Math.min(all.starts.length, own.starts.length);
      const allTop = all.starts.length - 1;
      const ownTop = own.starts.length - 1;
      let distance = Number.NEGATIVE_INFINITY;
      for (let k = 0; k < shared; k++) {
        const end = all.ends[allTop - k] + all.shift;
        distance = Math.max(distance, end - own.starts[ownTop - k] - own.shift + gap);
      }
      own.shift += distance;
      if (ownTop > allTop) {
        for (let k = 0; k < shared; k++) {
          own.starts[ownTop - k] = all.starts[allTop - k] + all.shift - own.shift;
        }
        all = own;
      } else {
        for (let k = 0; k < shared; k++) {
          all.ends[allTop - k] = own.ends[ownTop - k] + own.shift - all.shift;
        }
      }
      offsets.set(branch, distance);
      last = distance;
    }
    if (all) {
      all.shift -= last / 2;
      branches.forEach((b) => offsets.set(b, offsets.get(b)! - last / 2));
    }
    return all;
  };

  for (let depth = levels.length - 1; depth >= 0; depth--) {
    for (const branch of levels[depth]) {
      const contour = join(branch.children) ?? { starts: [], ends: [], shift: 0 };
      const half = sizeOf(branch.node) / 2;
      contour.starts.push(-half - contour.shift);
      contour.ends.push(half - contour.shift);
      contours.set(branch, contour);
    }
  }
  join(levels[0] ?? []);

  const centers = new Map<Branch, number>();
  for (const root of levels[0] ?? []) {
    centers.set(root, offsets.get(root)!);
  }
  for (const level of levels) {
    for (const branch of level) {
      for (const child of branch.children) {
        centers.set(child, centers.get(branch)! + offsets.get(child)!);
      }
    }
  }
  return centers;
}

/** Draws the trees in a direction. */
export function drawTrees(
  roots: readonly Branch[],
  direction: NFlowLayoutDirection,
  nodeSep: number,
  rankSep: number,
): Map<string, NFlowPoint> {
  const isSideways = direction === 'LR' || direction === 'RL';
  const isBackwards = direction === 'RL' || direction === 'BT';
  const levels = getLevels(roots);
  const centers = getBreadths(
    levels,
    (node) => (isSideways ? node.height : node.width),
    nodeSep,
  );
  const positions = new Map<string, NFlowPoint>();
  let start = 0;
  for (const level of levels) {
    let size = 0;
    for (const branch of level) {
      const { id, width, height } = branch.node;
      const length = isSideways ? width : height;
      const along = isBackwards ? -start - length : start;
      const across = centers.get(branch)! - (isSideways ? height : width) / 2;
      positions.set(id, isSideways ? { x: along, y: across } : { x: across, y: along });
      size = Math.max(size, length);
    }
    start += size + rankSep;
  }
  return positions;
}

/** Puts separate drawings next to each other, in rows. */
export function pack(
  drawings: readonly ReadonlyMap<string, NFlowPoint>[],
  graph: NFlowLayoutGraph,
  gap: number,
): Map<string, NFlowPoint> {
  const sizes = new Map(graph.nodes.map((node) => [node.id, node]));
  const boxes = drawings.map((drawing) => {
    let [x, y, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [id, point] of drawing) {
      const { width, height } = sizes.get(id)!;
      x = Math.min(x, point.x);
      y = Math.min(y, point.y);
      right = Math.max(right, point.x + width);
      bottom = Math.max(bottom, point.y + height);
    }
    return { drawing, x, y, width: right - x, height: bottom - y };
  });
  const area = boxes.reduce((sum, b) => sum + (b.width + gap) * (b.height + gap), 0);
  const room = Math.max(Math.sqrt(area * 1.6), ...boxes.map((box) => box.width));
  const positions = new Map<string, NFlowPoint>();
  let [left, top, rowHeight] = [0, 0, 0];
  for (const box of boxes) {
    if (left > 0 && left + box.width > room) {
      top += rowHeight + gap;
      left = 0;
      rowHeight = 0;
    }
    for (const [id, point] of box.drawing) {
      positions.set(id, { x: point.x - box.x + left, y: point.y - box.y + top });
    }
    left += box.width + gap;
    rowHeight = Math.max(rowHeight, box.height);
  }
  return positions;
}
