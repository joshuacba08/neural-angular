import type { NFlowLayout, NFlowPoint } from '@neuralangular/angular-flow/core';

/** Rows and columns, in the order of the nodes. `columns` says how many. */
export const gridLayout: NFlowLayout = ({ nodes }, options) => {
  const gap = options.nodeSep ?? 40;
  const mean = (size: 'width' | 'height') =>
    nodes.reduce((sum, node) => sum + node[size] + gap, 0) / nodes.length;
  const columns = Math.max(
    1,
    Math.round(
      options.columns ??
        Math.ceil(Math.sqrt((nodes.length * 1.5 * mean('height')) / mean('width'))),
    ),
  );
  const widths: number[] = [];
  const heights: number[] = [];
  nodes.forEach(({ width, height }, i) => {
    const [column, row] = [i % columns, Math.floor(i / columns)];
    widths[column] = Math.max(widths[column] ?? 0, width);
    heights[row] = Math.max(heights[row] ?? 0, height);
  });
  const starts = (sizes: readonly number[]) => {
    let at = 0;
    return sizes.map((size) => (at += size + gap) - size - gap);
  };
  const [lefts, tops] = [starts(widths), starts(heights)];
  const positions = new Map<string, NFlowPoint>();
  nodes.forEach(({ id, width, height }, i) => {
    const [column, row] = [i % columns, Math.floor(i / columns)];
    positions.set(id, {
      x: lefts[column] + (widths[column] - width) / 2,
      y: tops[row] + (heights[row] - height) / 2,
    });
  });
  return { positions, floating: true };
};
