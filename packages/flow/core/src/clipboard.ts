import { getNodeDescendants } from './hierarchy.js';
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
 * remapping IDs safely and shifting positions by `offset`. A node whose group
 * is cloned too goes into the new group. To clone a group with its content, get
 * its nodes with `withDescendants`.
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
  for (const node of sourceNodes) {
    idMap.set(node.id, makeUniqueId(node.id, usedNodeIds));
  }
  const clonedNodes: NFlowNode<TNodeData>[] = sourceNodes.map((node) => {
    const clonedParent = node.parentId ? idMap.get(node.parentId) : undefined;
    return {
      ...node,
      id: idMap.get(node.id)!,
      parentId: clonedParent ?? node.parentId,
      // The position of a node in a group counts from the group.
      position: {
        x: node.position.x + (clonedParent ? 0 : offset.x),
        y: node.position.y + (clonedParent ? 0 : offset.y),
      },
      data: structuredCloneSafe(node.data),
      // A group takes its content with it, so selecting the group is enough.
      selected: selectCloned && !clonedParent,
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
      waypoints: edge.waypoints?.map((point) => ({
        x: point.x + offset.x,
        y: point.y + offset.y,
      })),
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

/** Returns the nodes with these ids and everything inside the ones that are groups. */
export function withDescendants(
  ids: Iterable<string>,
  nodes: readonly NFlowNode[],
): NFlowNode[] {
  const all = new Set(ids);
  for (const id of [...all]) {
    for (const child of getNodeDescendants(id, nodes)) all.add(child);
  }
  return nodes.filter((node) => all.has(node.id));
}

/** Nodes and edges in the form in which they go to the system clipboard. */
export interface NFlowFragment {
  nodes: NFlowNode[];
  edges: NFlowEdge[];
}

const FRAGMENT_TYPE = 'neural-flow/fragment';

/** Writes nodes and edges as the text that `parseFlowFragment` reads. */
export function serializeFlowFragment(fragment: NFlowFragment): string {
  return JSON.stringify({
    type: FRAGMENT_TYPE,
    version: 1,
    nodes: fragment.nodes,
    edges: fragment.edges,
  });
}

/**
 * Reads nodes and edges from a text, such as one of the clipboard. Returns
 * `null` when the text is something else or is not valid.
 */
export function parseFlowFragment(text: string): NFlowFragment | null {
  if (!text.includes(FRAGMENT_TYPE)) {
    return null;
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(value) || value['type'] !== FRAGMENT_TYPE) {
    return null;
  }
  const { version, nodes, edges } = value;
  if (version !== 1 || !Array.isArray(nodes) || !Array.isArray(edges)) {
    return null;
  }
  const ids = new Set<unknown>();
  for (const node of nodes) {
    if (
      !isRecord(node) ||
      typeof node['id'] !== 'string' ||
      ids.has(node['id']) ||
      !isPoint(node['position']) ||
      !isRecord(node['data'])
    ) {
      return null;
    }
    ids.add(node['id']);
  }
  if (nodes.some((node) => node.parentId != null && !ids.has(node.parentId))) {
    return null;
  }
  for (const edge of edges) {
    if (
      !isRecord(edge) ||
      typeof edge['id'] !== 'string' ||
      !ids.has(edge['source']) ||
      !ids.has(edge['target']) ||
      (edge['waypoints'] !== undefined &&
        !(
          Array.isArray(edge['waypoints']) && edge['waypoints'].every(isPoint)
        ))
    ) {
      return null;
    }
  }
  return { nodes: nodes as NFlowNode[], edges: edges as NFlowEdge[] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPoint(value: unknown): boolean {
  return (
    isRecord(value) &&
    Number.isFinite(value['x']) &&
    Number.isFinite(value['y'])
  );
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
