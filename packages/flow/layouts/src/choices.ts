import { layeredLayout, type NFlowLayoutChoice } from '@neuralangular/angular-flow/core';

import { forceLayout } from './force.js';
import { gridLayout } from './grid.js';
import { mindMapLayout } from './mind-map.js';
import { radialLayout } from './radial.js';
import { timelineLayout } from './timeline.js';
import { treeLayout } from './tree.js';

/** All the layouts, for the `layouts` input of `<n-flow>`. */
export const N_FLOW_LAYOUTS: readonly NFlowLayoutChoice[] = [
  { id: 'layered', layout: layeredLayout },
  { id: 'tree', layout: treeLayout },
  { id: 'mind-map', layout: mindMapLayout },
  { id: 'radial', layout: radialLayout },
  { id: 'force', layout: forceLayout },
  { id: 'grid', layout: gridLayout },
  { id: 'timeline', layout: timelineLayout },
];
