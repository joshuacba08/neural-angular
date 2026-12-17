import { Node, mergeAttributes } from '@tiptap/core';

import type { NEditorFlowBlockSpec } from '../types.js';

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

function safeParseFlowSpec(raw: string | null | undefined): NEditorFlowBlockSpec {
  if (!raw) return { ...DEFAULT_EMBEDDED_FLOW_SPEC };
  try {
    const parsed = JSON.parse(raw) as Partial<NEditorFlowBlockSpec>;
    return {
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title
          : DEFAULT_EMBEDDED_FLOW_SPEC.title,
      nodes:
        Array.isArray(parsed.nodes) && parsed.nodes.length > 0
          ? parsed.nodes
          : [...DEFAULT_EMBEDDED_FLOW_SPEC.nodes],
      edges: Array.isArray(parsed.edges) ? parsed.edges : [...DEFAULT_EMBEDDED_FLOW_SPEC.edges],
    };
  } catch {
    return { ...DEFAULT_EMBEDDED_FLOW_SPEC };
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
  const nodes = spec.nodes.slice(0, 6);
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

  return `<svg viewBox="0 0 ${totalW} ${totalH}" class="n-ed-flow-svg" role="img" aria-label="${escapeXml(spec.title)}">${edgesMarkup}${nodesMarkup}</svg>`;
}

/**
 * Live embedded Neural Flow block (`:::flow ... :::`) rendering interactive Bezier
 * workflow graphs directly inside Notion/Typora documents with inline JSON editing.
 */
export const NFlowBlockExtension = Node.create({
  name: 'flowBlock',
  group: 'block',
  atom: true,
  selectable: true,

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
    const spec = safeParseFlowSpec(String(HTMLAttributes['data-spec'] ?? ''));
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-flow-block': '',
        class: 'n-ed-embed n-ed-embed--flow',
      }),
      ['div', { class: 'n-ed-embed-ssr' }, `Neural Flow: ${spec.title} (${spec.nodes.length} nodes)`],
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
      const doc = view.dom.ownerDocument;
      let currentRaw = String(node.attrs['spec'] ?? JSON.stringify(DEFAULT_EMBEDDED_FLOW_SPEC));
      let editing = false;

      const dom = doc.createElement('div');
      dom.setAttribute('data-n-flow-block', '');
      dom.className = 'n-ed-embed n-ed-embed--flow';
      dom.contentEditable = 'false';

      const bar = doc.createElement('div');
      bar.className = 'n-ed-rich-bar';

      const leftGroup = doc.createElement('div');
      leftGroup.className = 'n-ed-embed-title-group';

      const badge = doc.createElement('span');
      badge.className = 'n-ed-rich-tag n-ed-rich-tag--cyan';
      badge.textContent = 'LIVE <N-FLOW>';

      const titleSpan = doc.createElement('strong');
      titleSpan.className = 'n-ed-embed-title';

      leftGroup.append(badge, titleSpan);

      const editBtn = doc.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'n-ed-rich-btn';
      editBtn.textContent = 'Edit Flow';

      bar.append(leftGroup, editBtn);

      const stage = doc.createElement('div');
      stage.className = 'n-ed-flow-stage';

      const editWrap = doc.createElement('div');
      editWrap.className = 'n-ed-rich-edit';
      editWrap.hidden = true;

      const textarea = doc.createElement('textarea');
      textarea.className = 'n-ed-rich-textarea';
      textarea.rows = 7;
      textarea.spellcheck = false;

      editWrap.append(textarea);
      dom.append(bar, stage, editWrap);

      const renderFlow = () => {
        const spec = safeParseFlowSpec(currentRaw);
        titleSpan.textContent = spec.title;
        stage.innerHTML = renderFlowSvg(spec);
      };

      const commitRaw = (nextRaw: string) => {
        currentRaw = nextRaw;
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          const tr = view.state.tr.setNodeMarkup(pos, undefined, { spec: nextRaw });
          view.dispatch(tr);
        }
        renderFlow();
      };

      editBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        editing = !editing;
        editWrap.hidden = !editing;
        editBtn.textContent = editing ? 'Done' : 'Edit Flow';
        if (editing) {
          textarea.value = JSON.stringify(safeParseFlowSpec(currentRaw), null, 2);
          textarea.focus();
        }
      });

      textarea.addEventListener('input', () => {
        try {
          JSON.parse(textarea.value);
          commitRaw(textarea.value);
        } catch {
          // Wait for valid JSON
        }
      });

      textarea.addEventListener('keydown', (e) => e.stopPropagation());

      renderFlow();

      return {
        dom,
        stopEvent: (e) => editWrap.contains(e.target as globalThis.Node),
        ignoreMutation: () => true,
        update: (updated) => {
          if (updated.type !== this.type) return false;
          const nextSpec = String(updated.attrs['spec'] ?? '');
          if (nextSpec !== currentRaw) {
            currentRaw = nextSpec;
            renderFlow();
          }
          return true;
        },
      };
    };
  },
});
