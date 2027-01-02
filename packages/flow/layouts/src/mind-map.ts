import type { NFlowLayout, NFlowPoint } from '@neuralangular/angular-flow/core';

import { drawTrees, getForest, getLevels, pack, type Branch } from './forest.js';

/** A mind map: the root is in the middle, and its branches go to both sides. */
export const mindMapLayout: NFlowLayout = (graph, options) => {
  const { nodeSep = 24, rankSep = 72 } = options;
  const maps = getForest(graph).map((root) => {
    const positions = new Map<string, NFlowPoint>();
    const [right, left] = halve(root.children, nodeSep);
    const sides = [
      ['LR', right],
      ['RL', left],
    ] as const;
    for (const [direction, children] of sides) {
      const half = drawTrees([{ node: root.node, children }], direction, nodeSep, rankSep);
      const { x, y } = half.get(root.node.id)!;
      half.forEach((point, id) =>
        positions.set(id, { x: point.x - x, y: point.y - y }),
      );
    }
    return positions;
  });
  return { positions: pack(maps, graph, rankSep), floating: 'horizontal' };
};

/** Splits the branches, in their order, into two parts with a similar height. */
function halve(branches: readonly Branch[], gap: number): [Branch[], Branch[]] {
  const heights = branches.map((branch) =>
    Math.max(
      ...getLevels([branch]).map((level) =>
        level.reduce((sum, { node }) => sum + node.height + gap, 0),
      ),
    ),
  );
  const total = heights.reduce((sum, height) => sum + height, 0);
  let count = 0;
  let sum = 0;
  while (count < branches.length && (count === 0 || sum + heights[count] / 2 <= total / 2)) {
    sum += heights[count++];
  }
  return [branches.slice(0, count), branches.slice(count)];
}
