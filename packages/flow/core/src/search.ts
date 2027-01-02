import { getAccessibleNodeLabel, sortInReadingOrder } from './a11y.js';
import { formatRecordField } from './record.js';
import type { NFlowEdge, NFlowNode, NFlowPoint } from './types.js';

/** A node or an edge that `searchFlow` has found. */
export interface NFlowSearchMatch {
  readonly kind: 'node' | 'edge';
  readonly id: string;
}

export interface NFlowSearchOptions {
  /** Places of the nodes on the canvas, to give them in reading order. */
  absolutePositions?: ReadonlyMap<string, NFlowPoint>;
  /** Nodes that are left out, with their edges. */
  hiddenNodeIds?: ReadonlySet<string>;
  /** Texts of a node to look in. By default, its name, its lanes, its fields, and the texts and numbers of its data. */
  getNodeText?: (node: NFlowNode) => string;
  /** Texts of an edge to look in. By default, its labels. */
  getEdgeText?: (edge: NFlowEdge) => string;
}

/** Writes a text in lower case and without accents, to compare it with others. */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function getNodeText(node: NFlowNode): string {
  return [
    getAccessibleNodeLabel(node),
    ...Object.values(node.data ?? {}).filter(
      (value) => typeof value === 'string' || typeof value === 'number',
    ),
    ...(node.lanes?.lanes ?? []).map(({ label }) => label),
    ...(node.lanes?.phases ?? []).map(({ label }) => label),
    ...(node.record?.fields ?? []).map(formatRecordField),
    ...(node.record?.methods ?? []).map(formatRecordField),
    node.record?.stereotype ?? '',
  ].join('\n');
}

function getEdgeText(edge: NFlowEdge): string {
  return [edge.ariaLabel, edge.startLabel, edge.label, edge.endLabel]
    .filter(Boolean)
    .join('\n');
}

/**
 * Finds the nodes, and then the edges, that have all the words of a text. It
 * does not matter if they have accents or capital letters.
 */
export function searchFlow(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  query: string,
  options: NFlowSearchOptions = {},
): NFlowSearchMatch[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }
  const nodeText = options.getNodeText ?? getNodeText;
  const edgeText = options.getEdgeText ?? getEdgeText;
  const hidden = options.hiddenNodeIds;
  const matches = (text: string): boolean => {
    const folded = foldText(text);
    return words.every((word) => folded.includes(word));
  };
  const found = nodes.filter(
    (node) => !node.hidden && !hidden?.has(node.id) && matches(nodeText(node)),
  );
  return [
    ...sortInReadingOrder(found, options.absolutePositions).map(
      ({ id }) => ({ kind: 'node', id }) as const,
    ),
    ...edges
      .filter(
        (edge) =>
          !edge.hidden &&
          !hidden?.has(edge.source) &&
          !hidden?.has(edge.target) &&
          matches(edgeText(edge)),
      )
      .map(({ id }) => ({ kind: 'edge', id }) as const),
  ];
}
