import { Node, mergeAttributes } from '@tiptap/core';

import { N_EDITOR_MESSAGES_EN, type NEditorMessages } from '../i18n/editor-messages.js';
import type { NEditorFlowBlockNode, NEditorFlowBlockSpec } from '../types.js';
import { createRichBlock } from './rich-block.js';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nFlowBlock: {
      /** Inserts a live embedded Neural Flow workflow block (`:::flow ... :::`). */
      insertFlowBlock: (spec?: Partial<NEditorFlowBlockSpec>) => ReturnType;
    };
  }
}

export const DEFAULT_EMBEDDED_FLOW_SPEC: NEditorFlowBlockSpec = {
  title: 'AI Document Assistant Pipeline',
  nodes: [
    { id: 'trigger', label: 'Slash /ai', kind: 'trigger', meta: 'Selection + Context' },
    { id: 'llm', label: 'Gemini Stream', kind: 'llm', meta: 'AsyncIterable<string>' },
    { id: 'tool', label: 'Markdown Codec', kind: 'tool', meta: 'ProseMirror AST' },
    { id: 'out', label: 'Inline Commit', kind: 'output', meta: 'Undo-Safe Tx' },
  ],
  edges: [
    { from: 'trigger', to: 'llm' },
    { from: 'llm', to: 'tool' },
    { from: 'tool', to: 'out' },
  ],
};

const FLOW_KINDS: readonly NEditorFlowBlockNode['kind'][] = ['trigger', 'llm', 'tool', 'output'];

/** Reads the data of a flow. Returns null if it is not valid. */
function parseFlowSpec(raw: string | null | undefined): NEditorFlowBlockSpec | null {
  try {
    const parsed = JSON.parse(raw ?? '') as Partial<NEditorFlowBlockSpec> | null;
    if (!Array.isArray(parsed?.nodes) || parsed.nodes.length === 0) return null;
    if (parsed.nodes.some((node) => typeof node?.id !== 'string')) return null;
    return {
      title: typeof parsed.title === 'string' ? parsed.title : '',
      nodes: parsed.nodes.map((node) => ({
        id: node.id,
        label: String(node.label ?? node.id),
        kind: FLOW_KINDS.find((kind) => kind === node.kind) ?? 'tool',
        ...(node.meta ? { meta: String(node.meta) } : {}),
      })),
      edges: Array.isArray(parsed.edges) ? parsed.edges.filter((edge) => edge?.from && edge.to) : [],
    };
  } catch {
    return null;
  }
}

/** Puts JSON in several lines, or leaves it as it is if it has an error. */
function formatJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderFlowSvg(spec: NEditorFlowBlockSpec): string {
  const nodes = spec.nodes;
  const cardW = 152;
  const cardH = 68;
  const gap = 46;
  const padX = 20;
  const padY = 26;
  const totalW = Math.max(360, padX * 2 + nodes.length * cardW + Math.max(0, nodes.length - 1) * gap);
  const totalH = padY * 2 + cardH;

  const positions = new Map<string, { x: number; y: number }>();
  nodes.forEach((n, idx) => {
    positions.set(n.id, { x: padX + idx * (cardW + gap), y: padY });
  });

  const edgesMarkup = spec.edges
    .map((edge) => {
      const from = positions.get(edge.from);
      const to = positions.get(edge.to);
      if (!from || !to) return '';
      const x1 = from.x + cardW;
      const y1 = from.y + cardH / 2;
      const x2 = to.x;
      const y2 = to.y + cardH / 2;
      const c = Math.max(24, Math.abs(x2 - x1) * 0.45);
      const path = `M ${x1} ${y1} C ${x1 + c} ${y1}, ${x2 - c} ${y2}, ${x2} ${y2}`;
      return `<path d="${path}" class="n-ed-flow-edge" fill="none" /><circle cx="${x1}" cy="${y1}" r="3.5" class="n-ed-flow-port" /><circle cx="${x2}" cy="${y2}" r="3.5" class="n-ed-flow-port" />`;
    })
    .join('');

  const nodesMarkup = nodes
    .map((n) => {
      const pos = positions.get(n.id)!;
      const kindLabel = n.kind.toUpperCase();
      return `
        <g class="n-ed-flow-node n-ed-flow-node--${escapeXml(n.kind)}" transform="translate(${pos.x}, ${pos.y})">
          <rect width="${cardW}" height="${cardH}" rx="11" class="n-ed-flow-card" />
          <rect x="10" y="9" width="54" height="15" rx="7.5" class="n-ed-flow-pill" />
          <text x="37" y="19.5" text-anchor="middle" class="n-ed-flow-kind">${escapeXml(kindLabel)}</text>
          <text x="12" y="42" class="n-ed-flow-label">${escapeXml(n.label)}</text>
          <text x="12" y="57" class="n-ed-flow-meta">${escapeXml(n.meta ?? '')}</text>
        </g>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${totalW} ${totalH}" class="n-ed-flow-svg" role="img" aria-label="${escapeXml(`${spec.title}: ${nodes.map((node) => node.label).join(', ')}`)}" style="min-width: ${Math.min(totalW, nodes.length * 130)}px">${edgesMarkup}${nodesMarkup}</svg>`;
}

/**
 * Live embedded Neural Flow block (`:::flow ... :::`) rendering interactive Bezier
 * workflow graphs directly inside Notion/Typora documents with inline JSON editing.
 */
export const NFlowBlockExtension = Node.create<{ messages: NEditorMessages }>({
  name: 'flowBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addOptions() {
    return { messages: N_EDITOR_MESSAGES_EN };
  },

  addAttributes() {
    return {
      spec: {
        default: JSON.stringify(DEFAULT_EMBEDDED_FLOW_SPEC),
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-spec') ?? JSON.stringify(DEFAULT_EMBEDDED_FLOW_SPEC),
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-spec': String(attrs['spec'] ?? JSON.stringify(DEFAULT_EMBEDDED_FLOW_SPEC)),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-n-flow-block]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const spec = parseFlowSpec(String(HTMLAttributes['data-spec'] ?? ''));
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-flow-block': '',
        class: 'n-ed-embed n-ed-embed--flow',
      }),
      ['div', { class: 'n-ed-embed-ssr' }, spec ? `Flow: ${spec.nodes.map((item) => item.label).join(' → ')}` : 'Flow'],
    ];
  },

  addCommands() {
    return {
      insertFlowBlock:
        (partial) =>
        ({ commands }) => {
          const merged: NEditorFlowBlockSpec = {
            ...DEFAULT_EMBEDDED_FLOW_SPEC,
            ...(partial ?? {}),
          };
          return commands.insertContent({
            type: this.name,
            attrs: { spec: JSON.stringify(merged) },
          });
        },
    };
  },

  addNodeView() {
    return ({ node, view, getPos }) => {
      const messages = this.options.messages;
      const title = view.dom.ownerDocument.createElement('strong');
      title.className = 'n-ed-embed-title';

      const block = createRichBlock({
        node,
        view,
        getPos,
        messages,
        attribute: 'spec',
        marker: 'data-n-flow-block',
        className: 'n-ed-embed n-ed-embed--flow',
        tag: messages.flow,
        tagClass: 'n-ed-rich-tag--cyan',
        sourceLabel: messages.editFlow,
        rows: 7,
        previewClass: 'n-ed-flow-stage',
        validate: (source) => (parseFlowSpec(source) ? null : messages.flowError),
        format: formatJson,
        render: (source, { preview, setError }) => {
          const spec = parseFlowSpec(source);
          setError(spec ? null : messages.flowError);
          title.textContent = spec?.title ?? '';
          preview.hidden = !spec;
          preview.innerHTML = spec ? renderFlowSvg(spec) : '';
        },
      });
      block.bar.firstElementChild?.after(title);
      return block.nodeView();
    };
  },
});
