import type { NFlowEdge, NFlowNode, NFlowPoint } from './types.js';

export interface NFlowClonedSubgraph<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
> {
  nodes: NFlowNode<TNodeData>[];
  edges: NFlowEdge<TEdgeData>[];
  idMap: ReadonlyMap<string, string>;
}

export interface NFlowCloneOptions {
  /** Position shift applied to cloned nodes. Default: { x: 40, y: 40 } */
  offset?: NFlowPoint;
  /** Existing node IDs to avoid collisions. */
  existingNodeIds?: ReadonlySet<string>;
  /** Existing edge IDs to avoid collisions. */
  existingEdgeIds?: ReadonlySet<string>;
  /** Whether cloned nodes should be marked selected. Default: true */
  selectCloned?: boolean;
}

function makeUniqueId(baseId: string, existing: Set<string>): string {
  const cleanBase = baseId.replace(/-copy-\d+$/, '');
  let index = 1;
  let candidate = `${cleanBase}-copy-${index}`;
  while (existing.has(candidate)) {
    index += 1;
    candidate = `${cleanBase}-copy-${index}`;
  }
  existing.add(candidate);
  return candidate;
}

/**
 * Clones a selected subgraph of nodes and all internal edges connecting them,
 * remapping IDs safely and shifting positions by `offset`.
 */
export function cloneSubgraph<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
>(
  sourceNodes: readonly NFlowNode<TNodeData>[],
  allEdges: readonly NFlowEdge<TEdgeData>[],
  options: NFlowCloneOptions = {},
): NFlowClonedSubgraph<TNodeData, TEdgeData> {
  const offset = options.offset ?? { x: 40, y: 40 };
  const selectCloned = options.selectCloned ?? true;
  const usedNodeIds = new Set(options.existingNodeIds ?? []);
  const usedEdgeIds = new Set(options.existingEdgeIds ?? []);

  for (const node of sourceNodes) {
    usedNodeIds.add(node.id);
  }
  for (const edge of allEdges) {
    usedEdgeIds.add(edge.id);
  }

  const idMap = new Map<string, string>();
  const clonedNodes: NFlowNode<TNodeData>[] = sourceNodes.map((node) => {
    const newId = makeUniqueId(node.id, usedNodeIds);
    idMap.set(node.id, newId);
    return {
      ...node,
      id: newId,
      position: {
        x: node.position.x + offset.x,
        y: node.position.y + offset.y,
      },
      data: structuredCloneSafe(node.data),
      selected: selectCloned,
    };
  });

  const clonedEdges: NFlowEdge<TEdgeData>[] = [];
  for (const edge of allEdges) {
    const nextSource = idMap.get(edge.source);
    const nextTarget = idMap.get(edge.target);
    if (!nextSource || !nextTarget) {
      continue;
    }
    const newEdgeId = makeUniqueId(edge.id, usedEdgeIds);
    clonedEdges.push({
      ...edge,
      id: newEdgeId,
      source: nextSource,
      target: nextTarget,
      data: edge.data ? structuredCloneSafe(edge.data) : undefined,
      selected: false,
    });
  }

  return {
    nodes: clonedNodes,
    edges: clonedEdges,
    idMap,
  };
}

function structuredCloneSafe<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // Fallback to shallow copy if data contains non-cloneable references
    }
  }
  if (Array.isArray(value)) {
    return [...value] as T;
  }
  if (value && typeof value === 'object') {
    return { ...value };
  }
  return value;
}
