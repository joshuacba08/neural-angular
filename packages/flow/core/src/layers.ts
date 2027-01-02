import type { NFlowEdge, NFlowLayer, NFlowNode } from './types.js';

/**
 * Returns the layer of each node that is in one. A node without a layer is in
 * the one of its group, if that has one.
 */
export function resolveNodeLayers(
  nodes: readonly NFlowNode[],
  layers: readonly NFlowLayer[],
): ReadonlyMap<string, NFlowLayer> {
  const result = new Map<string, NFlowLayer>();
  if (layers.length === 0) {
    return result;
  }
  const byName = new Map(layers.map((layer) => [layer.id, layer]));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  for (const node of nodes) {
    const seen = new Set<string>();
    let current: NFlowNode | undefined = node;
    while (current && !seen.has(current.id)) {
      const layer: NFlowLayer | undefined = byName.get(current.layer ?? '');
      if (layer) {
        result.set(node.id, layer);
        break;
      }
      seen.add(current.id);
      current = byId.get(current.parentId ?? '');
    }
  }
  return result;
}

/** Returns the layer of an edge: its own, or the one that its two nodes share. */
export function getEdgeLayer(
  edge: NFlowEdge,
  nodeLayers: ReadonlyMap<string, NFlowLayer>,
  layers: readonly NFlowLayer[],
): NFlowLayer | null {
  const own = edge.layer && layers.find(({ id }) => id === edge.layer);
  if (own) {
    return own;
  }
  const source = nodeLayers.get(edge.source);
  return source && source === nodeLayers.get(edge.target) ? source : null;
}
