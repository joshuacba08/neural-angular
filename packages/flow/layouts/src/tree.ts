import { getLayoutSides, type NFlowLayout } from '@neuralangular/angular-flow/core';

import { drawTrees, getForest } from './forest.js';

/** A tree with each parent over the middle of its children. It goes from top to bottom by default. */
export const treeLayout: NFlowLayout = (graph, options) => {
  const { direction = 'TB', nodeSep = 32, rankSep = 64 } = options;
  return {
    positions: drawTrees(getForest(graph), direction, nodeSep, rankSep),
    sides: getLayoutSides(direction),
    floating: false,
  };
};
