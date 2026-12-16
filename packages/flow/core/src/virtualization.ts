import type {
  NFlowDimensions,
  NFlowEdge,
  NFlowLodLevel,
  NFlowLodThresholds,
  NFlowNode,
  NFlowRect,
  NFlowViewport,
} from './types.js';
import type { NFlowQuadtree } from './spatial-index.js';

export const DEFAULT_LOD_THRESHOLDS: Readonly<NFlowLodThresholds> = {
  simplified: 0.55,
  minimal: 0.28,
};

/**
 * Computes the visible canvas rectangle in flow coordinates, expanded by `overscanPx`
 * (screen pixels) so panning never reveals unmounted elements.
 */
export function getVisibleFlowRect(
  viewport: NFlowViewport,
  containerSize: NFlowDimensions,
  overscanPx = 240,
): NFlowRect {
  const zoom = viewport.zoom || 1;
  const overscanFlow = overscanPx / zoom;
  return {
    x: -viewport.x / zoom - overscanFlow,
    y: -viewport.y / zoom - overscanFlow,
    width: containerSize.width / zoom + overscanFlow * 2,
    height: containerSize.height / zoom + overscanFlow * 2,
  };
}

/**
 * Resolves the automatic Level-of-Detail tier for the current zoom factor.
 */
export function resolveLodLevel(
  zoom: number,
  thresholds: NFlowLodThresholds = DEFAULT_LOD_THRESHOLDS,
): NFlowLodLevel {
  if (zoom < thresholds.minimal) {
    return 'minimal';
  }
  if (zoom < thresholds.simplified) {
    return 'simplified';
  }
  return 'full';
}

/**
 * Queries visible node IDs from a Quadtree spatial index, preserving any pinned IDs
 * (such as selected, dragging, or ancestor group nodes).
 */
export function queryVisibleNodeIds(
  spatialIndex: NFlowQuadtree<NFlowNode>,
  visibleRect: NFlowRect,
  pinnedNodeIds?: Iterable<string>,
): Set<string> {
  const visible = new Set<string>();
  for (const hit of spatialIndex.queryRect(visibleRect)) {
    visible.add(hit.id);
  }
  if (pinnedNodeIds) {
    for (const id of pinnedNodeIds) {
      visible.add(id);
    }
  }
  return visible;
}

export interface NFlowStressGraphOptions {
  columns?: number;
  horizontalSpacing?: number;
  verticalSpacing?: number;
  nodeType?: string;
}

/**
 * Deterministic, SSR-safe large-graph generator for high-scale benchmarks
 * and stress testing (500 to 10,000+ nodes without non-deterministic randomness).
 */
export function generateStressGraph(
  nodeCount: number,
  options: NFlowStressGraphOptions = {},
): { nodes: NFlowNode[]; edges: NFlowEdge[] } {
  const count = Math.max(1, Math.floor(nodeCount));
  const columns = options.columns ?? Math.max(4, Math.ceil(Math.sqrt(count)));
  const spacingX = options.horizontalSpacing ?? 320;
  const spacingY = options.verticalSpacing ?? 156;
  const nodeType = options.nodeType ?? 'default';

  const roles = ['Trigger', 'Router', 'RAG', 'Tool', 'Guardrail', 'Output'];
  const statuses = ['idle', 'idle', 'success', 'idle', 'running', 'idle'] as const;

  const nodes: NFlowNode[] = [];
  const edges: NFlowEdge[] = [];

  for (let i = 0; i < count; i++) {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const id = `node-${i + 1}`;
    const role = roles[i % roles.length];

    nodes.push({
      id,
      type: nodeType,
      position: {
        x: col * spacingX + (row % 2 === 1 ? 36 : 0),
        y: row * spacingY,
      },
      width: 224,
      height: 86,
      status: statuses[i % statuses.length],
      data: {
        label: `${role} #${i + 1}`,
        subtitle: `Layer ${col + 1} · Stage ${row + 1}`,
        badge: role,
      },
    });

    // Horizontal forward connection to next column
    if (col > 0) {
      edges.push({
        id: `e-h-${i}`,
        source: `node-${i}`,
        target: id,
        type: 'bezier',
      });
    }

    // Periodic vertical cross-stage edge for realistic DAG density
    if (row > 0 && (col + row) % 3 === 0) {
      const aboveId = `node-${i - columns + 1}`;
      edges.push({
        id: `e-v-${i}`,
        source: aboveId,
        target: id,
        type: 'bezier',
      });
    }
  }

  return { nodes, edges };
}
