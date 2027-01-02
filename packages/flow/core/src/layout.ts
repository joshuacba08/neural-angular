import type {
  NFlowDimensions,
  NFlowEdge,
  NFlowLayout,
  NFlowLayoutDirection,
  NFlowLayoutOptions,
  NFlowLayoutResult,
  NFlowNode,
} from './types.js';
import { getNodeDimensions } from './viewport.js';

/** Returns the sides where the connections go in a layout with this direction. */
export function getLayoutSides(
  direction: NFlowLayoutDirection,
): NonNullable<NFlowLayoutResult['sides']> {
  return {
    LR: { source: 'right', target: 'left' },
    RL: { source: 'left', target: 'right' },
    TB: { source: 'bottom', target: 'top' },
    BT: { source: 'top', target: 'bottom' },
  }[direction] as NonNullable<NFlowLayoutResult['sides']>;
}

/** The layout of `autoLayout()` by default: a level for each step of the flow. */
export const layeredLayout: NFlowLayout = (graph, options) => {
  const nodes: NFlowNode[] = graph.nodes.map(({ id, position, width, height }) => ({
    id,
    position,
    width,
    height,
    data: {},
  }));
  return {
    positions: new Map(
      layoutWorkflowGraph(nodes, graph.edges, undefined, options).map(
        ({ id, position }) => [id, position],
      ),
    ),
    sides: getLayoutSides(options.direction ?? 'LR'),
    floating: false,
  };
};

/**
 * Zero-dependency, cycle-safe layered DAG auto-layout engine (Sugiyama-inspired).
 * Computes topological ranks, reduces edge crossings via barycenter ordering,
 * and centers each layer symmetrically along the orthogonal axis.
 */
export function layoutWorkflowGraph<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
>(
  nodes: readonly NFlowNode<TNodeData>[],
  edges: readonly NFlowEdge<TEdgeData>[],
  measured?: ReadonlyMap<string, NFlowDimensions>,
  options: NFlowLayoutOptions = {},
): NFlowNode<TNodeData>[] {
  if (nodes.length === 0) {
    return [];
  }

  const direction = options.direction ?? 'LR';
  const nodeSep = options.nodeSep ?? 64;
  const rankSep = options.rankSep ?? 120;
  const origin = options.origin ?? { x: 40, y: 40 };

  const visibleNodes = nodes.filter((n) => !n.hidden);
  if (visibleNodes.length === 0) {
    return [...nodes];
  }

  const nodeIds = new Set(visibleNodes.map((n) => n.id));
  const outgoing = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const node of visibleNodes) {
    outgoing.set(node.id, []);
    incoming.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  // Deduplicate edges and ignore self-loops for ranking
  const seenEdges = new Set<string>();
  for (const edge of edges) {
    if (
      edge.hidden ||
      edge.source === edge.target ||
      !nodeIds.has(edge.source) ||
      !nodeIds.has(edge.target)
    ) {
      continue;
    }
    const key = `${edge.source}->${edge.target}`;
    if (seenEdges.has(key)) {
      continue;
    }
    seenEdges.add(key);
    outgoing.get(edge.source)!.push(edge.target);
    incoming.get(edge.target)!.push(edge.source);
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
  }

  // Kahn topological ranking (cycle-safe)
  const rank = new Map<string, number>();
  const remainingIn = new Map(inDegree);
  const queue: string[] = [];

  for (const node of visibleNodes) {
    if ((remainingIn.get(node.id) ?? 0) === 0) {
      rank.set(node.id, 0);
      queue.push(node.id);
    }
  }

  // If the graph is purely cyclic, seed with the first node
  if (queue.length === 0) {
    rank.set(visibleNodes[0].id, 0);
    queue.push(visibleNodes[0].id);
  }

  const processed = new Set<string>();
  while (processed.size < visibleNodes.length) {
    if (queue.length === 0) {
      // Break remaining cycles cleanly by picking lowest remaining in-degree node
      let fallbackId: string | null = null;
      let minDeg = Number.POSITIVE_INFINITY;
      for (const node of visibleNodes) {
        if (!processed.has(node.id)) {
          const deg = remainingIn.get(node.id) ?? 0;
          if (deg < minDeg) {
            minDeg = deg;
            fallbackId = node.id;
          }
        }
      }
      if (!fallbackId) {
        break;
      }
      if (!rank.has(fallbackId)) {
        rank.set(fallbackId, 0);
      }
      queue.push(fallbackId);
    }

    const current = queue.shift()!;
    if (processed.has(current)) {
      continue;
    }
    processed.add(current);

    const currentRank = rank.get(current) ?? 0;
    for (const nextId of outgoing.get(current) ?? []) {
      if (processed.has(nextId)) {
        continue;
      }
      const nextRank = Math.max(rank.get(nextId) ?? 0, currentRank + 1);
      rank.set(nextId, nextRank);
      const nextDeg = Math.max(0, (remainingIn.get(nextId) ?? 1) - 1);
      remainingIn.set(nextId, nextDeg);
      if (nextDeg === 0) {
        queue.push(nextId);
      }
    }
  }

  // Group into ordered layers
  const maxRank = Math.max(0, ...rank.values());
  const layers: NFlowNode<TNodeData>[][] = Array.from(
    { length: maxRank + 1 },
    () => [],
  );
  for (const node of visibleNodes) {
    const r = rank.get(node.id) ?? 0;
    layers[r].push(node);
  }

  // Barycenter ordering sweep to minimize edge crossings
  const orderIndex = new Map<string, number>();
  layers[0].forEach((n, idx) => orderIndex.set(n.id, idx));

  for (let r = 1; r < layers.length; r++) {
    layers[r].sort((a, b) => {
      const parentsA = incoming.get(a.id) ?? [];
      const parentsB = incoming.get(b.id) ?? [];
      const avgA =
        parentsA.length > 0
          ? parentsA.reduce((sum, p) => sum + (orderIndex.get(p) ?? 0), 0) /
            parentsA.length
          : Number.MAX_SAFE_INTEGER;
      const avgB =
        parentsB.length > 0
          ? parentsB.reduce((sum, p) => sum + (orderIndex.get(p) ?? 0), 0) /
            parentsB.length
          : Number.MAX_SAFE_INTEGER;
      return avgA - avgB;
    });
    layers[r].forEach((n, idx) => orderIndex.set(n.id, idx));
  }

  const isHorizontal = direction === 'LR' || direction === 'RL';
  const isReversed = direction === 'RL' || direction === 'BT';
  const orderedLayers = isReversed ? [...layers].reverse() : layers;

  // Measure each layer's primary depth and secondary total span
  const layerMeta = orderedLayers.map((layer) => {
    const dimsList = layer.map((n) => getNodeDimensions(n, measured));
    const maxPrimary = Math.max(
      0,
      ...dimsList.map((d) => (isHorizontal ? d.width : d.height)),
    );
    const totalSecondary =
      dimsList.reduce(
        (sum, d) => sum + (isHorizontal ? d.height : d.width),
        0,
      ) +
      Math.max(0, layer.length - 1) * nodeSep;
    return { layer, dimsList, maxPrimary, totalSecondary };
  });

  const maxSecondarySpan = Math.max(
    0,
    ...layerMeta.map((m) => m.totalSecondary),
  );

  const positions = new Map<string, { x: number; y: number }>();
  let primaryCursor = isHorizontal ? origin.x : origin.y;

  for (const meta of layerMeta) {
    let secondaryCursor =
      (isHorizontal ? origin.y : origin.x) +
      (maxSecondarySpan - meta.totalSecondary) / 2;

    for (let i = 0; i < meta.layer.length; i++) {
      const node = meta.layer[i];
      const dims = meta.dimsList[i];

      if (isHorizontal) {
        positions.set(node.id, {
          x: Math.round(primaryCursor + (meta.maxPrimary - dims.width) / 2),
          y: Math.round(secondaryCursor),
        });
        secondaryCursor += dims.height + nodeSep;
      } else {
        positions.set(node.id, {
          x: Math.round(secondaryCursor),
          y: Math.round(primaryCursor + (meta.maxPrimary - dims.height) / 2),
        });
        secondaryCursor += dims.width + nodeSep;
      }
    }

    primaryCursor += meta.maxPrimary + rankSep;
  }

  const sides = getLayoutSides(direction);

  return nodes.map((node) => {
    const pos = positions.get(node.id);
    if (!pos) {
      return node;
    }
    return {
      ...node,
      position: pos,
      sourcePosition: node.sourcePosition ?? sides.source,
      targetPosition: node.targetPosition ?? sides.target,
    };
  });
}
