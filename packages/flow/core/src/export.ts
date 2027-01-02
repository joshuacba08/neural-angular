import { getNodesBounds, getNodeDimensions } from './viewport.js';
import { getShapeAnchor, getShapeGeometry } from './shapes.js';
import {
  getDashArray,
  getEndLabelPlace,
  getMarkerShape,
  resolveMarker,
} from './edge-style.js';
import { getTrunkLengths } from './orthogonal.js';
import { getPathDirections, getPointOnPath } from './path-geometry.js';
import {
  getEdgePath,
  getHandleAnchorPoint,
  getTreePath,
  getWaypointPath,
} from './paths.js';
import {
  findVisibleCollapsedAncestor,
  getEffectiveHiddenNodeIds,
  resolveAbsolutePositions,
} from './hierarchy.js';
import { getLanesLayout, getNodeLane } from './lanes.js';
import { getEdgeLayer, resolveNodeLayers } from './layers.js';
import { getFloatingEnd, isFloatingEnd } from './floating.js';
import { formatRecordField, getRecordAnchor, getRecordLayout } from './record.js';
import { layoutWorkflowGraph } from './layout.js';
import type {
  NFlowDefaultEdgeOptions,
  NFlowEdge,
  NFlowEdgeType,
  NFlowLayer,
  NFlowLayoutDirection,
  NFlowNode,
  NFlowRect,
  NFlowShapeDefinition,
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
  /** Look of the edges that do not set their own. */
  defaultEdgeOptions?: NFlowDefaultEdgeOptions;
  /** Symbols of the application for the nodes of type `shape`. */
  shapes?: readonly NFlowShapeDefinition[];
  /** Layers of the flow, to leave out the hidden ones and to put the others in order. */
  layers?: readonly NFlowLayer[];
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
 * preserving subflow groups and lanes as Mermaid `subgraph` blocks.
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
    for (const node of nodes) {
      if (!node.lanes || node.hidden) continue;
      const nid = idMap.get(node.id)!;
      const children = nodes.filter((n) => n.parentId === node.id && !n.hidden);
      const addChildren = (laneId: string | null, indent: string): void => {
        for (const child of children) {
          if ((getNodeLane(child, node).lane?.id ?? null) === laneId) {
            groupedChildIds.add(child.id);
            lines.push(
              `${indent}${idMap.get(child.id)}["${escapeMermaidLabel(getNodeLabel(child))}"]`,
            );
          }
        }
      };
      lines.push(`  subgraph ${nid}["${escapeMermaidLabel(getNodeLabel(node))}"]`);
      for (const lane of node.lanes.lanes) {
        lines.push(
          `    subgraph ${nid}_${sanitizeMermaidId(lane.id)}["${escapeMermaidLabel(lane.label)}"]`,
        );
        addChildren(lane.id, '      ');
        lines.push('    end');
      }
      addChildren(null, '    ');
      lines.push('  end');
    }
  }

  for (const node of nodes) {
    if (
      node.hidden ||
      node.type === 'group' ||
      (node.lanes && includeSubgraphs) ||
      groupedChildIds.has(node.id)
    ) {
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

  const layers = options.layers ?? [];
  const hiddenIds = getEffectiveHiddenNodeIds(nodes, { layers });
  const nodeLayers = resolveNodeLayers(nodes, layers);
  const levelOf = (node: NFlowNode) => {
    const layer = nodeLayers.get(node.id);
    return layer ? layers.indexOf(layer) : -1;
  };
  const visibleNodes = nodes
    .filter((n) => !hiddenIds.has(n.id))
    .sort((a, b) => levelOf(a) - levelOf(b));
  const visibleEdges = edges.filter(
    (edge) =>
      !edge.hidden &&
      getEdgeLayer(edge, nodeLayers, layers)?.visible !== false,
  );
  const absPositions = resolveAbsolutePositions(nodes);
  const bounds = getNodesBounds(nodes, undefined, {
    absolutePositions: absPositions,
    hiddenNodeIds: hiddenIds,
  });
  const width = Math.max(400, Math.ceil(bounds.width + padding * 2));
  const height = Math.max(240, Math.ceil(bounds.height + padding * 2));
  const ox = bounds.x - padding;
  const oy = bounds.y - padding;

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  /** The node, or the closed group that has it inside. */
  const shown = (id: string): NFlowNode | null => {
    const node = nodeById.get(id);
    return node && hiddenIds.has(id)
      ? findVisibleCollapsedAncestor(id, nodeById, hiddenIds)
      : (node ?? null);
  };
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${ox} ${oy} ${width} ${height}">`,
    `  <rect x="${ox}" y="${oy}" width="${width}" height="${height}" fill="${bg}" />`,
  ];

  // Groups and lanes first
  for (const node of visibleNodes) {
    const layout = getLanesLayout(node);
    if (layout) {
      const { x, y } = absPositions.get(node.id) ?? node.position;
      const box = (
        rect: { x: number; y: number; width: number; height: number },
        fill: string,
      ) =>
        `    <rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="${rect.height}" fill="${escapeXml(fill)}" stroke="${cardStroke}" />`;
      const name = (
        rect: { x: number; y: number; width: number; height: number },
        text: string,
      ) => {
        const cx = rect.x + rect.width / 2;
        const cy = rect.y + rect.height / 2;
        const turn =
          rect.height > rect.width ? ` transform="rotate(-90 ${cx} ${cy})"` : '';
        return `    <text x="${cx}" y="${cy + 4}" text-anchor="middle"${turn} fill="${textPrimary}" font-family="system-ui, sans-serif" font-size="12" font-weight="600">${escapeXml(text)}</text>`;
      };
      parts.push(
        `  <g data-lanes-id="${escapeXml(node.id)}" transform="translate(${x} ${y})">`,
        box({ x: 0, y: 0, width: layout.width, height: layout.height }, cardFill),
        `    <text x="14" y="23" fill="${textPrimary}" font-family="system-ui, sans-serif" font-size="13" font-weight="700">${escapeXml(getNodeLabel(node))}</text>`,
        ...[...layout.lanes, ...layout.phases].flatMap(({ item, header, rect }) => [
          box(rect, 'none'),
          box(header, 'none'),
          ...('color' in item && item.color
            ? [
                `    <rect x="${header.x}" y="${header.y}" width="${header.width}" height="${header.height}" fill="${escapeXml(String(item.color))}" fill-opacity="0.25" />`,
              ]
            : []),
          name(header, item.label),
        ]),
        '  </g>',
      );
      continue;
    }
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
  const markerIds = new Map<string, string>();
  /** Adds a marker to the document, once, and returns the attribute that uses it. */
  const markerAttribute = (
    end: 'start' | 'end',
    input: NFlowEdge['markerEnd'],
    stroke: string,
  ): string => {
    const marker = resolveMarker(input, stroke);
    if (!marker) return '';
    const key = JSON.stringify(marker);
    let id = markerIds.get(key);
    if (!id) {
      id = `nf-export-marker-${markerIds.size + 1}`;
      markerIds.set(key, id);
      const shape = getMarkerShape(marker.type);
      const color = escapeXml(marker.color);
      const fill =
        shape.fill === 'line' ? color : shape.fill === 'background' ? escapeXml(bg) : 'none';
      parts.push(
        `  <defs><marker id="${id}" viewBox="-12 -8 14 16" refX="0" refY="0" markerWidth="${marker.width}" markerHeight="${marker.height}" markerUnits="userSpaceOnUse" orient="auto-start-reverse">`,
        `    <path d="${shape.path}" fill="${fill}" stroke="${color}" stroke-width="${marker.strokeWidth}" stroke-linejoin="round" />`,
        `  </marker></defs>`,
      );
    }
    return ` marker-${end}="url(#${id})"`;
  };
  const defaults = options.defaultEdgeOptions ?? {};
  const typeOf = (edge: NFlowEdge): NFlowEdgeType => {
    const type = edge.type ?? options.edgeType ?? defaults.type ?? 'smoothstep';
    return type === 'smart' ? 'smoothstep' : type;
  };
  const trunkKey = (edge: NFlowEdge) => `${edge.source}\n${edge.sourceHandle ?? ''}`;
  const trunks = getTrunkLengths(
    visibleEdges.flatMap((edge) => {
      const src = shown(edge.source);
      const tgt = shown(edge.target);
      if (typeOf(edge) !== 'tree' || !src || !tgt) return [];
      const sp = absPositions.get(src.id) ?? src.position;
      const tp = absPositions.get(tgt.id) ?? tgt.position;
      if (edge.floating) return [];
      const position = src.sourcePosition ?? 'right';
      return [
        {
          key: trunkKey(edge),
          source: getHandleAnchorPoint(sp, getNodeDimensions(src), position),
          sourcePosition: position,
          target: getHandleAnchorPoint(
            tp,
            getNodeDimensions(tgt),
            tgt.targetPosition ?? 'left',
          ),
        },
      ];
    }),
  );
  const halo = (x: number, y: number, anchor: string, text: string) =>
    `  <text x="${x}" y="${y}" text-anchor="${anchor}" fill="${textMuted}" stroke="${escapeXml(bg)}" stroke-width="3" paint-order="stroke" font-family="system-ui, sans-serif" font-size="10">${escapeXml(text)}</text>`;
  for (const edge of visibleEdges) {
    const src = shown(edge.source);
    const tgt = shown(edge.target);
    if (!src || !tgt) continue;
    // Both ends are inside the same closed group.
    if (src === tgt && (src.id !== edge.source || tgt.id !== edge.target))
      continue;
    const sp = absPositions.get(src.id) ?? src.position;
    const tp = absPositions.get(tgt.id) ?? tgt.position;
    const sd = getNodeDimensions(src);
    const td = getNodeDimensions(tgt);
    const edgeType = typeOf(edge);
    const ends = [
      { ...sp, ...sd },
      { ...tp, ...td },
    ] as const;
    const getEnd = (
      type: 'source' | 'target',
      node: NFlowNode,
      rect: NFlowRect,
      other: NFlowRect,
    ) => {
      const handleId = edge[`${type}Handle`];
      if (isFloatingEnd(edge, type, node, [], src === tgt)) {
        const end = getFloatingEnd(node, rect, other, edge.floating, options.shapes, handleId);
        return { ...end.point, position: end.position };
      }
      const field = getRecordAnchor(node, rect, handleId, {
        position: type === 'source' ? 'right' : 'left',
      });
      return field
        ? { ...field.point, position: field.position }
        : getShapeAnchor(node, rect, rect, type, handleId, options.shapes);
    };
    const from = getEnd('source', src, ends[0], ends[1]);
    const to = getEnd('target', tgt, ends[1], ends[0]);
    const sourcePosition = from?.position ?? src.sourcePosition ?? 'right';
    const targetPosition = to?.position ?? tgt.targetPosition ?? 'left';
    const start = from ?? getHandleAnchorPoint(sp, sd, sourcePosition);
    const end = to ?? getHandleAnchorPoint(tp, td, targetPosition);
    const borderRadius = edge.borderRadius ?? defaults.borderRadius;
    const offset = edge.pathOffset ?? defaults.pathOffset;
    const params = {
      sourceX: start.x,
      sourceY: start.y,
      sourcePosition,
      targetX: end.x,
      targetY: end.y,
      targetPosition,
      curvature: edge.curvature ?? defaults.curvature,
      borderRadius,
      offset,
    };
    const res = edge.waypoints?.length
      ? getWaypointPath(start, end, edge.waypoints, {
          type: edgeType,
          sourcePosition,
          targetPosition,
          borderRadius,
          offset,
        })
      : edgeType === 'tree'
        ? getTreePath({ ...params, trunk: trunks.get(trunkKey(edge)) })
        : getEdgePath(edgeType, params);
    const stroke =
      edge.strokeColor ??
      defaults.strokeColor ??
      edge.pulseColor ??
      defaultEdgeStroke;
    const width = edge.strokeWidth ?? defaults.strokeWidth ?? 2;
    const dashes = getDashArray(edge.strokeDash ?? defaults.strokeDash, width);
    const markerStart = edge.markerStart ?? defaults.markerStart;
    const markerEnd = edge.markerEnd ?? defaults.markerEnd ?? 'arrowclosed';
    const markers =
      markerAttribute('start', markerStart, stroke) +
      markerAttribute('end', markerEnd, stroke);
    parts.push(
      `  <path d="${res.path}" fill="none" stroke="${escapeXml(stroke)}" stroke-width="${width}" stroke-linecap="${edge.lineCap ?? defaults.lineCap ?? 'round'}"${dashes.length > 0 ? ` stroke-dasharray="${dashes.join(' ')}"` : ''}${markers} />`,
    );
    if (edge.label) {
      const { x, y } =
        edge.labelPosition === undefined
          ? { x: res.labelX, y: res.labelY }
          : getPointOnPath(res.path, edge.labelPosition);
      parts.push(
        `  <rect x="${x - 34}" y="${y - 10}" width="68" height="20" rx="10" fill="${cardFill}" stroke="${cardStroke}" />`,
        `  <text x="${x}" y="${y + 4}" text-anchor="middle" fill="${textMuted}" font-family="ui-monospace, monospace" font-size="10">${escapeXml(edge.label)}</text>`,
      );
    }
    if (edge.startLabel || edge.endLabel) {
      const into = getPathDirections(res.path);
      for (const [text, point, { x, y }, hasMarker] of [
        [edge.startLabel, start, into.start, !!markerStart],
        [edge.endLabel, end, into.end, true],
      ] as const) {
        if (!text) continue;
        const place = getEndLabelPlace(point, { x: -x, y: -y }, hasMarker);
        parts.push(
          halo(
            place.x,
            place.alignY === 'top' ? place.y + 10 : place.y,
            place.alignX === 'left' ? 'start' : 'end',
            text,
          ),
        );
      }
    }
  }

  // Regular nodes
  for (const node of visibleNodes) {
    if (node.type === 'group' || node.lanes) continue;
    const pos = absPositions.get(node.id) ?? node.position;
    const dims = getNodeDimensions(node);
    const title = getNodeLabel(node);
    if (node.type === 'shape') {
      const look = getShapeGeometry(node, dims, options.shapes);
      const line = `stroke="${look.color}" stroke-width="${look.strokeWidth}"${look.dashes.length ? ` stroke-dasharray="${look.dashes.join(' ')}"` : ''} stroke-linejoin="round"`;
      parts.push(
        `  <g data-node-id="${escapeXml(node.id)}" transform="translate(${pos.x} ${pos.y})">`,
        `    <path d="${escapeXml(look.path)}" fill="${look.fill ?? cardFill}" ${line} />`,
      );
      if (look.details) {
        parts.push(`    <path d="${escapeXml(look.details)}" fill="none" ${line} />`);
      }
      parts.push(
        `    <text x="${dims.width / 2}" y="${look.textY + 4}" text-anchor="middle" fill="${look.textColor ?? textPrimary}" font-family="system-ui, sans-serif" font-size="13">${escapeXml(title)}</text>`,
        '  </g>',
      );
      continue;
    }
    const table = getRecordLayout(node);
    if (table && node.record) {
      const { stereotype, abstract } = node.record;
      const write = (
        at: { x: number; y: number; end?: boolean; middle?: boolean },
        text: string,
        look = '',
      ) =>
        `    <text x="${at.x}" y="${at.y}"${at.middle ? ' text-anchor="middle"' : at.end ? ' text-anchor="end"' : ''} fill="${textPrimary}" font-family="system-ui, sans-serif" font-size="12"${look}>${escapeXml(text)}</text>`;
      const isClass = !!node.record.methods;
      parts.push(
        `  <g data-node-id="${escapeXml(node.id)}" transform="translate(${pos.x} ${pos.y})">`,
        `    <rect width="${table.width}" height="${table.height}" rx="6" fill="${cardFill}" stroke="${cardStroke}" stroke-width="1.25" />`,
        ...(stereotype
          ? [write({ x: table.width / 2, y: 18, middle: true }, `«${stereotype}»`)]
          : []),
        write(
          { x: table.width / 2, y: table.header - 13, middle: true },
          title,
          ` font-weight="700"${abstract ? ' font-style="italic"' : ''}`,
        ),
        ...table.lines.map(
          (y) => `    <path d="M0 ${y}H${table.width}" stroke="${cardStroke}" />`,
        ),
        ...table.rows.flatMap(({ field, y }) => {
          const look =
            (field.static ? ' text-decoration="underline"' : '') +
            (field.abstract ? ' font-style="italic"' : '');
          if (isClass) {
            return [write({ x: 10, y: y + 17 }, formatRecordField(field), look)];
          }
          const key = { primary: 'PK', foreign: 'FK', both: 'PK FK' }[field.key!] ?? '';
          const type = `${field.type ?? ''}${field.optional ? '?' : ''}`;
          return [
            ...(key ? [write({ x: 8, y: y + 17 }, key, ' font-weight="700"')] : []),
            write({ x: 44, y: y + 17 }, field.name, look),
            ...(type ? [write({ x: table.width - 10, y: y + 17, end: true }, type)] : []),
          ];
        }),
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
      ...(n.lanes ? { lanes: n.lanes } : {}),
      ...(n.record ? { record: n.record } : {}),
      ...(n.layer ? { layer: n.layer } : {}),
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
      startLabel: e.startLabel ?? null,
      endLabel: e.endLabel ?? null,
      waypoints: e.waypoints?.map((p) => ({ ...p })) ?? [],
    })),
  };
}
