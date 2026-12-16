import { getNodesBounds, getNodeDimensions } from './viewport.js';
import { getShapeAnchor, getShapeGeometry } from './shapes.js';
import { getEdgePath } from './paths.js';
import { resolveAbsolutePositions } from './hierarchy.js';
import { layoutWorkflowGraph } from './layout.js';
import type {
  NFlowEdge,
  NFlowEdgeType,
  NFlowLayoutDirection,
  NFlowNode,
} from './types.js';

export interface NFlowMermaidExportOptions {
  direction?: NFlowLayoutDirection;
  includeSubgraphs?: boolean;
}

export interface NFlowSvgExportOptions {
  padding?: number;
  background?: string;
  edgeType?: NFlowEdgeType;
  theme?: 'dark' | 'light';
}

function sanitizeMermaidId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_]/g, '_');
  return /^[0-9]/.test(cleaned) ? `n_${cleaned}` : cleaned || 'node';
}

function escapeMermaidLabel(label: string): string {
  return label.replace(/"/g, "'").replace(/\r?\n/g, ' ').trim();
}

function getNodeLabel(node: NFlowNode): string {
  const data = node.data ?? {};
  const raw = data['title'] ?? data['label'];
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : node.id;
}

/**
 * Exports a Neural Flow graph to valid Mermaid flowchart syntax,
 * preserving subflow groups as Mermaid `subgraph` blocks.
 */
export function exportFlowToMermaid(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  options: NFlowMermaidExportOptions = {},
): string {
  const direction = options.direction ?? 'LR';
  const includeSubgraphs = options.includeSubgraphs ?? true;
  const lines: string[] = [`flowchart ${direction}`];

  const idMap = new Map<string, string>();
  for (const node of nodes) {
    idMap.set(node.id, sanitizeMermaidId(node.id));
  }

  const groupNodes = nodes.filter((n) => n.type === 'group' && !n.hidden);
  const groupedChildIds = new Set<string>();

  if (includeSubgraphs) {
    for (const group of groupNodes) {
      const children = nodes.filter((n) => n.parentId === group.id && !n.hidden);
      const gid = idMap.get(group.id) ?? sanitizeMermaidId(group.id);
      const gLabel = escapeMermaidLabel(getNodeLabel(group));
      lines.push(`  subgraph ${gid}["${gLabel}"]`);
      for (const child of children) {
        groupedChildIds.add(child.id);
        const cid = idMap.get(child.id) ?? sanitizeMermaidId(child.id);
        lines.push(`    ${cid}["${escapeMermaidLabel(getNodeLabel(child))}"]`);
      }
      lines.push('  end');
    }
  }

  for (const node of nodes) {
    if (node.hidden || node.type === 'group' || groupedChildIds.has(node.id)) {
      continue;
    }
    const nid = idMap.get(node.id) ?? sanitizeMermaidId(node.id);
    lines.push(`  ${nid}["${escapeMermaidLabel(getNodeLabel(node))}"]`);
  }

  for (const edge of edges) {
    if (edge.hidden) {
      continue;
    }
    const sid = idMap.get(edge.source) ?? sanitizeMermaidId(edge.source);
    const tid = idMap.get(edge.target) ?? sanitizeMermaidId(edge.target);
    if (edge.label && edge.label.trim().length > 0) {
      lines.push(`  ${sid} -->|"${escapeMermaidLabel(edge.label)}"| ${tid}`);
    } else {
      lines.push(`  ${sid} --> ${tid}`);
    }
  }

  return lines.join('\n');
}

/**
 * Parses Mermaid flowchart syntax (`flowchart LR/TB`, `graph LR/TB`, nodes, edges, subgraphs)
 * back into auto-laid-out Neural Flow nodes and edges.
 */
export function importMermaidToFlow(
  mermaidSource: string,
): { nodes: NFlowNode[]; edges: NFlowEdge[]; direction: NFlowLayoutDirection } {
  const lines = mermaidSource
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('%%'));

  let direction: NFlowLayoutDirection = 'LR';
  const nodeMap = new Map<string, NFlowNode>();
  const edges: NFlowEdge[] = [];
  const groupStack: string[] = [];

  const ensureNode = (rawId: string, label?: string): void => {
    const id = rawId.trim();
    if (!id) return;
    const existing = nodeMap.get(id);
    const cleanLabel = label?.replace(/^["']|["']$/g, '').trim();
    if (existing) {
      if (cleanLabel && existing.data['label'] === existing.id) {
        existing.data = { ...existing.data, label: cleanLabel, title: cleanLabel };
      }
      return;
    }
    nodeMap.set(id, {
      id,
      type: 'default',
      position: { x: 0, y: 0 },
      parentId: groupStack.length > 0 ? groupStack[groupStack.length - 1] : undefined,
      data: {
        label: cleanLabel || id,
        title: cleanLabel || id,
      },
    });
  };

  const parseNodeToken = (token: string): string => {
    const match = token
      .trim()
      .match(/^([a-zA-Z0-9_-]+)(?:\[\s*"?([^"\]]+)"?\s*\]|\(\s*"?([^")]+)"?\s*\)|\{\s*"?([^"}]+)"?\s*\})?$/);
    if (!match) {
      const fallbackId = token.trim().replace(/[^a-zA-Z0-9_-]/g, '');
      ensureNode(fallbackId);
      return fallbackId;
    }
    const id = match[1];
    const label = match[2] ?? match[3] ?? match[4];
    ensureNode(id, label);
    return id;
  };

  for (const line of lines) {
    const headerMatch = line.match(/^(?:flowchart|graph)\s+(LR|RL|TB|TD|BT)\b/i);
    if (headerMatch) {
      const dir = headerMatch[1].toUpperCase();
      direction = dir === 'TD' ? 'TB' : (dir as NFlowLayoutDirection);
      continue;
    }

    const subgraphMatch = line.match(/^subgraph\s+([a-zA-Z0-9_-]+)(?:\s*\["?([^"\]]+)"?\])?/i);
    if (subgraphMatch) {
      const gid = subgraphMatch[1];
      const gLabel = subgraphMatch[2] ?? gid;
      nodeMap.set(gid, {
        id: gid,
        type: 'group',
        position: { x: 0, y: 0 },
        width: 300,
        height: 220,
        data: { label: gLabel },
      });
      groupStack.push(gid);
      continue;
    }

    if (line === 'end') {
      groupStack.pop();
      continue;
    }

    // Edge statement: A -->|label| B or A --> B or A -.-> B
    const edgeMatch = line.match(
      /^(.+?)\s*(?:-->|-\.->|==>)\s*(?:\|\s*"?([^"|]+)"?\s*\|\s*)?(.+)$/,
    );
    if (edgeMatch) {
      const sourceId = parseNodeToken(edgeMatch[1]);
      const edgeLabel = edgeMatch[2]?.trim();
      const targetId = parseNodeToken(edgeMatch[3]);
      if (sourceId && targetId) {
        edges.push({
          id: `e-${sourceId}-${targetId}-${edges.length + 1}`,
          source: sourceId,
          target: targetId,
          label: edgeLabel || undefined,
        });
      }
      continue;
    }

    // Standalone node declaration
    parseNodeToken(line);
  }

  const rawNodes = [...nodeMap.values()];
  const rootNodes = rawNodes.filter((n) => !n.parentId && n.type !== 'group');
  const laidOutRoots = layoutWorkflowGraph(rootNodes, edges, undefined, {
    direction,
  });
  const posById = new Map(laidOutRoots.map((n) => [n.id, n.position]));

  // Position subflow children neatly inside their parent group
  const childrenByGroup = new Map<string, NFlowNode[]>();
  for (const n of rawNodes) {
    if (n.parentId) {
      const list = childrenByGroup.get(n.parentId) ?? [];
      list.push(n);
      childrenByGroup.set(n.parentId, list);
    }
  }

  let groupCursorX = 320;
  const finalNodes = rawNodes.map((n) => {
    if (n.type === 'group') {
      const children = childrenByGroup.get(n.id) ?? [];
      const h = Math.max(180, 76 + children.length * 108);
      const pos = { x: groupCursorX, y: 40 };
      groupCursorX += 340;
      return { ...n, position: pos, width: 280, height: h };
    }
    if (n.parentId) {
      const siblings = childrenByGroup.get(n.parentId) ?? [];
      const idx = siblings.findIndex((s) => s.id === n.id);
      return {
        ...n,
        position: { x: 24, y: 64 + idx * 104 },
        extent: 'parent' as const,
        expandParent: true,
      };
    }
    return { ...n, position: posById.get(n.id) ?? n.position };
  });

  return { nodes: finalNodes, edges, direction };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a crisp, self-contained standalone SVG document from any Neural Flow graph.
 * Zero DOM dependencies — works identically in Node.js SSR, tests, and browsers.
 */
export function exportFlowToSvg(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
  options: NFlowSvgExportOptions = {},
): string {
  const padding = options.padding ?? 48;
  const theme = options.theme ?? 'dark';
  const bg = options.background ?? (theme === 'dark' ? '#070812' : '#f8fafc');
  const cardFill = theme === 'dark' ? '#14172b' : '#ffffff';
  const cardStroke = theme === 'dark' ? 'rgba(148,163,184,0.3)' : 'rgba(15,23,42,0.18)';
  const textPrimary = theme === 'dark' ? '#f8fafc' : '#0f172a';
  const textMuted = theme === 'dark' ? '#94a3b8' : '#475569';
  const defaultEdgeStroke = theme === 'dark' ? '#669df6' : '#2563eb';

  const visibleNodes = nodes.filter((n) => !n.hidden);
  const absPositions = resolveAbsolutePositions(visibleNodes);
  const bounds = getNodesBounds(visibleNodes);
  const width = Math.max(400, Math.ceil(bounds.width + padding * 2));
  const height = Math.max(240, Math.ceil(bounds.height + padding * 2));
  const ox = bounds.x - padding;
  const oy = bounds.y - padding;

  const nodeById = new Map(visibleNodes.map((n) => [n.id, n]));
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${ox} ${oy} ${width} ${height}">`,
    `  <defs>`,
    `    <marker id="nf-export-arrow" viewBox="-10 -6 12 12" refX="0" refY="0" markerWidth="10" markerHeight="10" orient="auto">`,
    `      <polyline points="-8,-4 0,0 -8,4 -8,-4" fill="${defaultEdgeStroke}" />`,
    `    </marker>`,
    `  </defs>`,
    `  <rect x="${ox}" y="${oy}" width="${width}" height="${height}" fill="${bg}" />`,
  ];

  // Groups first
  for (const node of visibleNodes) {
    if (node.type !== 'group') continue;
    const pos = absPositions.get(node.id) ?? node.position;
    const dims = getNodeDimensions(node);
    parts.push(
      `  <g data-group-id="${escapeXml(node.id)}">`,
      `    <rect x="${pos.x}" y="${pos.y}" width="${dims.width}" height="${dims.height}" rx="14" fill="rgba(123,92,246,0.08)" stroke="#7b5cf6" stroke-width="1.5" stroke-dasharray="6 4" />`,
      `    <text x="${pos.x + 14}" y="${pos.y + 24}" fill="${textPrimary}" font-family="system-ui, sans-serif" font-size="12" font-weight="700">${escapeXml(getNodeLabel(node))}</text>`,
      `  </g>`,
    );
  }

  // Edges
  for (const edge of edges) {
    if (edge.hidden) continue;
    const src = nodeById.get(edge.source);
    const tgt = nodeById.get(edge.target);
    if (!src || !tgt) continue;
    const sp = absPositions.get(src.id) ?? src.position;
    const tp = absPositions.get(tgt.id) ?? tgt.position;
    const sd = getNodeDimensions(src);
    const td = getNodeDimensions(tgt);
    const edgeType =
      edge.type && edge.type !== 'smart'
        ? edge.type
        : options.edgeType && options.edgeType !== 'smart'
          ? options.edgeType
          : 'smoothstep';
    const start = getShapeAnchor(src, sp, sd, 'source', edge.sourceHandle);
    const end = getShapeAnchor(tgt, tp, td, 'target', edge.targetHandle);
    const res = getEdgePath(edgeType, {
      sourceX: start?.x ?? sp.x + sd.width,
      sourceY: start?.y ?? sp.y + sd.height / 2,
      sourcePosition: 'right',
      targetX: end?.x ?? tp.x,
      targetY: end?.y ?? tp.y + td.height / 2,
      targetPosition: 'left',
    });
    const stroke = edge.strokeColor ?? edge.pulseColor ?? defaultEdgeStroke;
    parts.push(
      `  <path d="${res.path}" fill="none" stroke="${escapeXml(stroke)}" stroke-width="${edge.strokeWidth ?? 2}" marker-end="url(#nf-export-arrow)" />`,
    );
    if (edge.label) {
      parts.push(
        `  <rect x="${res.labelX - 34}" y="${res.labelY - 10}" width="68" height="20" rx="10" fill="${cardFill}" stroke="${cardStroke}" />`,
        `  <text x="${res.labelX}" y="${res.labelY + 4}" text-anchor="middle" fill="${textMuted}" font-family="ui-monospace, monospace" font-size="10">${escapeXml(edge.label)}</text>`,
      );
    }
  }

  // Regular nodes
  for (const node of visibleNodes) {
    if (node.type === 'group') continue;
    const pos = absPositions.get(node.id) ?? node.position;
    const dims = getNodeDimensions(node);
    const title = getNodeLabel(node);
    if (node.type === 'shape') {
      const { path, color } = getShapeGeometry(node, dims);
      parts.push(
        `  <g data-node-id="${escapeXml(node.id)}" transform="translate(${pos.x} ${pos.y})">`,
        `    <path d="${path}" fill="${cardFill}" stroke="${color}" stroke-width="2" />`,
        `    <text x="${dims.width/2}" y="${dims.height/2+4}" text-anchor="middle" fill="${textPrimary}" font-family="system-ui, sans-serif" font-size="13">${escapeXml(title)}</text>`,
        '  </g>',
      );
      continue;
    }
    const subtitle =
      typeof node.data?.['subtitle'] === 'string' ? node.data['subtitle'] : '';
    parts.push(
      `  <g data-node-id="${escapeXml(node.id)}">`,
      `    <rect x="${pos.x}" y="${pos.y}" width="${dims.width}" height="${dims.height}" rx="12" fill="${cardFill}" stroke="${cardStroke}" stroke-width="1.25" />`,
      `    <text x="${pos.x + 14}" y="${pos.y + 28}" fill="${textPrimary}" font-family="system-ui, sans-serif" font-size="13" font-weight="700">${escapeXml(title)}</text>`,
    );
    if (subtitle) {
      parts.push(
        `    <text x="${pos.x + 14}" y="${pos.y + 48}" fill="${textMuted}" font-family="system-ui, sans-serif" font-size="11">${escapeXml(subtitle)}</text>`,
      );
    }
    parts.push(`  </g>`);
  }

  parts.push('</svg>');
  return parts.join('\n');
}

/**
 * Exports a portable workflow blueprint manifest with JSON Schema metadata.
 */
export function exportFlowToJsonSchema(
  nodes: readonly NFlowNode[],
  edges: readonly NFlowEdge[],
): Record<string, unknown> {
  return {
    $schema: 'https://neuralangular.oroyajs.com/schemas/flow-blueprint-v0.5.json',
    engine: '@neuralangular/angular-flow',
    version: '0.5.0',
    stats: {
      nodeCount: nodes.length,
      edgeCount: edges.length,
      subflowCount: nodes.filter((n) => n.type === 'group').length,
    },
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type ?? 'default',
      position: { ...n.position },
      parentId: n.parentId ?? null,
      collapsed: Boolean(n.collapsed),
      data: { ...n.data },
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      sourceHandle: e.sourceHandle ?? null,
      target: e.target,
      targetHandle: e.targetHandle ?? null,
      type: e.type ?? 'bezier',
      label: e.label ?? null,
      waypoints: e.waypoints?.map((p) => ({ ...p })) ?? [],
    })),
  };
}
