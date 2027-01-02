import type {
  NFlowLayout,
  NFlowLayoutNode,
  NFlowPoint,
} from '@neuralangular/angular-flow/core';

import { getBreadths, getForest, getLevels, pack, type Branch } from './forest.js';

/** The root is in the center, and each level is a ring around it. */
export const radialLayout: NFlowLayout = (graph, options) => {
  const { nodeSep = 24, rankSep = 56 } = options;
  const drawings = getForest(graph).map((root) => drawRings(root, nodeSep, rankSep));
  return { positions: pack(drawings, graph, rankSep), floating: true };
};

const diameterOf = ({ width, height }: NFlowLayoutNode) => Math.hypot(width, height);

function drawRings(root: Branch, gap: number, ringGap: number): Map<string, NFlowPoint> {
  const levels = getLevels([root]);
  const breadths = getBreadths(levels, diameterOf, gap);
  let [first, last] = [Infinity, -Infinity];
  breadths.forEach((center, { node }) => {
    first = Math.min(first, center - diameterOf(node) / 2);
    last = Math.max(last, center + diameterOf(node) / 2);
  });
  const turn = (2 * Math.PI) / (last - first + gap);

  const centers: { node: NFlowLayoutNode; x: number; y: number }[] = [];
  let radius = 0;
  let outside = 0;
  for (const level of levels) {
    const thickest = Math.max(...level.map(({ node }) => diameterOf(node)));
    if (centers.length > 0) {
      radius = Math.max(
        outside + ringGap + thickest / 2,
        getMinRadius(level, breadths, turn, gap),
      );
    }
    for (const branch of level) {
      // The first branch starts at the top.
      const angle = (breadths.get(branch)! - first) * turn - Math.PI / 2;
      centers.push({
        node: branch.node,
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      });
    }
    outside = radius + thickest / 2;
  }
  const scale = getTightestScale(centers, ringGap);
  return new Map(
    centers.map(({ node: { id, width, height }, x, y }) => [
      id,
      { x: x * scale - width / 2, y: y * scale - height / 2 },
    ]),
  );
}

/**
 * The rings have room for nodes as tall as they are wide, and most are not. This
 * is how much the drawing can close before two of them are too near.
 */
function getTightestScale(
  centers: readonly { node: NFlowLayoutNode; x: number; y: number }[],
  gap: number,
): number {
  let scale = 0;
  for (let i = 0; i < centers.length; i++) {
    const a = centers[i];
    for (let j = i + 1; j < centers.length; j++) {
      const b = centers[j];
      const needed = Math.min(
        ((a.node.width + b.node.width) / 2 + gap) / Math.abs(a.x - b.x),
        ((a.node.height + b.node.height) / 2 + gap) / Math.abs(a.y - b.y),
      );
      if (needed > scale) {
        scale = needed;
      }
    }
  }
  return scale > 0 && scale < 1 ? scale : 1;
}

/** Radius of a ring where its nodes do not touch each other. */
function getMinRadius(
  ring: readonly Branch[],
  breadths: ReadonlyMap<Branch, number>,
  turn: number,
  gap: number,
): number {
  if (ring.length < 2) {
    return 0;
  }
  return Math.max(
    ...ring.map((branch, i) => {
      const next = ring[(i + 1) % ring.length];
      let angle = (breadths.get(next)! - breadths.get(branch)!) * turn;
      if (angle <= 0) {
        angle += 2 * Math.PI;
      }
      const distance = (diameterOf(branch.node) + diameterOf(next.node)) / 2 + gap;
      return distance / (2 * Math.sin(Math.min(angle, Math.PI) / 2));
    }),
  );
}
