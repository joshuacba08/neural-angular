import type {
  NFlowLayout,
  NFlowLayoutNode,
  NFlowPoint,
} from '@neuralangular/angular-flow/core';

import { getForest, getLevels } from './forest.js';

/**
 * The nodes go one after the other, on both sides of a line. `timeKey` is the
 * field of their data with the date. Without it, the connections give the order.
 */
export const timelineLayout: NFlowLayout = (graph, options) => {
  const { direction = 'LR', nodeSep = 32, rankSep = 64, timeKey } = options;
  const isSideways = direction === 'LR' || direction === 'RL';
  const isBackwards = direction === 'RL' || direction === 'BT';
  const inOrder = getLevels(getForest(graph)).flatMap((level) =>
    level.map(({ node }) => node),
  );
  if (timeKey) {
    const times = new Map(inOrder.map((node) => [node, getTime(node, timeKey)]));
    inOrder.sort((a, b) => {
      const [first, second] = [times.get(a)!, times.get(b)!];
      // The ones without a date go last.
      return first === second ? 0 : first - second;
    });
  }
  const positions = new Map<string, NFlowPoint>();
  const ends = [-nodeSep, -nodeSep];
  let center = Number.NEGATIVE_INFINITY;
  inOrder.forEach(({ id, width, height }, i) => {
    const side = i % 2;
    const [length, depth] = isSideways ? [width, height] : [height, width];
    center = Math.max(ends[side] + nodeSep + length / 2, center + nodeSep);
    ends[side] = center + length / 2;
    const along = (isBackwards ? -center : center) - length / 2;
    const across = side === 0 ? -rankSep / 2 - depth : rankSep / 2;
    positions.set(id, isSideways ? { x: along, y: across } : { x: across, y: along });
  });
  return { positions, floating: true };
};

function getTime({ data }: NFlowLayoutNode, key: string): number {
  const value = data?.[key];
  const time =
    typeof value === 'number'
      ? value
      : value instanceof Date
        ? value.getTime()
        : typeof value === 'string'
          ? Date.parse(value)
          : Number.NaN;
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}
