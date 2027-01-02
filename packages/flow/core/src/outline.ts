import { sortInReadingOrder } from './a11y.js';
import { getLanesLayout, getNodeLane } from './lanes.js';
import type {
  NFlowDimensions,
  NFlowEdge,
  NFlowLane,
  NFlowNode,
  NFlowPoint,
} from './types.js';

/** An element of the list that `getFlowOutline` returns. */
export type NFlowOutlineItem = {
  /** Name that no other element of the list has. */
  readonly key: string;
  /** Nodes inside, and then connections. */
  readonly children: readonly NFlowOutlineItem[];
} & (
  | { readonly kind: 'node'; readonly node: NFlowNode }
  | { readonly kind: 'lane'; readonly node: NFlowNode; readonly lane: NFlowLane }
  | {
      readonly kind: 'edge';
      readonly edge: NFlowEdge;
      /** Whether the edge goes out of the node that has it in the list, or comes in. */
      readonly direction: 'out' | 'in';
    }
);

export interface NFlowOutlineOptions {
  absolutePositions?: ReadonlyMap<string, NFlowPoint>;
  /** Nodes that are left out, with their edges. */
  hiddenNodeIds?: ReadonlySet<string>;
  measured?: ReadonlyMap<string, NFlowDimensions>;
}

/**
 * Returns the graph as a list with levels, in reading order: the nodes, the
 * ones inside them, and their connections. A node with lanes has one element
 * for each lane.
 */
export function getFlowOutline(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  options: NFlowOutlineOptions = {},
): NFlowOutlineItem[] {
  const hidden = options.hiddenNodeIds;
  const shown = new Map(
    nodes
      .filter((node) => !node.hidden && !hidden?.has(node.id))
      .map((node) => [node.id, node]),
  );
  const childrenOf = new Map<string | null, NFlowNode[]>();
  for (const node of sortInReadingOrder([...shown.values()], options.absolutePositions)) {
    const parent = node.parentId && shown.has(node.parentId) ? node.parentId : null;
    const list = childrenOf.get(parent);
    if (list) {
      list.push(node);
    } else {
      childrenOf.set(parent, [node]);
    }
  }
  const edgesOf = new Map<string, NFlowOutlineItem[]>();
  const addEdges = (direction: 'out' | 'in') => {
    for (const edge of edges) {
      if (edge.hidden || !shown.has(edge.source) || !shown.has(edge.target)) {
        continue;
      }
      const id = direction === 'out' ? edge.source : edge.target;
      const item: NFlowOutlineItem = {
        kind: 'edge',
        key: `${direction}:${edge.id}`,
        edge,
        direction,
        children: [],
      };
      const list = edgesOf.get(id);
      if (list) {
        list.push(item);
      } else {
        edgesOf.set(id, [item]);
      }
    }
  };
  addEdges('out');
  addEdges('in');

  const visited = new Set<string>();
  const build = (node: NFlowNode): NFlowOutlineItem => {
    visited.add(node.id);
    const inside = (childrenOf.get(node.id) ?? []).filter((n) => !visited.has(n.id));
    const connections = edgesOf.get(node.id) ?? [];
    const layout = getLanesLayout(node);
    let children: NFlowOutlineItem[];
    if (layout) {
      const byLane = new Map<string | null, NFlowNode[]>();
      for (const child of inside) {
        const lane = getNodeLane(child, node, options.measured).lane?.id ?? null;
        byLane.set(lane, [...(byLane.get(lane) ?? []), child]);
      }
      children = [
        ...layout.lanes.map(({ item: lane }): NFlowOutlineItem => ({
          kind: 'lane',
          key: `lane:${node.id}:${lane.id}`,
          node,
          lane,
          children: (byLane.get(lane.id) ?? []).map(build),
        })),
        ...(byLane.get(null) ?? []).map(build),
      ];
    } else {
      children = inside.map(build);
    }
    return {
      kind: 'node',
      key: `node:${node.id}`,
      node,
      children: [...children, ...connections],
    };
  };
  return (childrenOf.get(null) ?? []).map(build);
}
