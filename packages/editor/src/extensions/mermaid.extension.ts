import { Node, mergeAttributes } from '@tiptap/core';

import { N_EDITOR_MESSAGES_EN, type NEditorMessages } from '../i18n/editor-messages.js';
import { createRichBlock, observeTheme, type RichBlock, usesLightTheme } from './rich-block.js';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nMermaidBlock: {
      /** Inserts a live Mermaid diagram block (` ```mermaid `). */
      insertMermaidBlock: (code?: string) => ReturnType;
    };
  }
}

interface MermaidApi {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, definition: string) => Promise<{ svg: string }>;
}

let mermaidPromise: Promise<MermaidApi> | null = null;
let renderCounter = 0;

function loadMermaid(): Promise<MermaidApi> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => {
      const api = (mod as unknown as { default?: MermaidApi }).default ?? (mod as unknown as MermaidApi);
      return api;
    });
  }
  return mermaidPromise;
}

const DEFAULT_MERMAID = `flowchart LR
  A["Markdown Input"] --> B["Tiptap v3 + ProseMirror"]
  B --> C["Angular 22 Signals"]
  C --> D["WYSIWYG / Source / SSR"]`;

/**
 * Live Mermaid diagram NodeView (` ```mermaid `) with lazy browser loading,
 * Dark/Light theme awareness, and inline diagram source editor.
 */
export const NMermaidBlockExtension = Node.create<{ messages: NEditorMessages }>({
  name: 'mermaidBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addOptions() {
    return { messages: N_EDITOR_MESSAGES_EN };
  },

  addAttributes() {
    return {
      code: {
        default: DEFAULT_MERMAID,
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-code') ?? el.textContent?.trim() ?? DEFAULT_MERMAID,
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-code': String(attrs['code'] ?? DEFAULT_MERMAID),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-n-mermaid]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const code = String(HTMLAttributes['data-code'] ?? '');
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-mermaid': '',
        class: 'n-ed-mermaid',
      }),
      ['pre', ['code', { class: 'language-mermaid' }, code]],
    ];
  },

  addCommands() {
    return {
      insertMermaidBlock:
        (code = DEFAULT_MERMAID) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { code },
          });
        },
    };
  },

  addNodeView() {
    return ({ node, view, getPos }) => {
      const messages = this.options.messages;
      let run = 0;

      const render = (source: string, { preview, setError }: RichBlock) => {
        const code = source.trim();
        const current = ++run;
        if (!code) {
          setError(null);
          preview.textContent = messages.emptyDiagram;
          return;
        }
        loadMermaid().then(
          async (mermaid) => {
            try {
              mermaid.initialize({
                startOnLoad: false,
                // The document can come from other people: no scripts or HTML.
                securityLevel: 'strict',
                suppressErrorRendering: true,
                theme: usesLightTheme(view.dom) ? 'default' : 'dark',
                fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
              });
              const { svg } = await mermaid.render(`n-ed-mmd-${++renderCounter}`, code);
              if (current !== run) return;
              preview.innerHTML = svg;
              setError(null);
            } catch {
              // The last diagram stays on screen while its source has an error.
              if (current !== run) return;
              if (!preview.querySelector('svg')) preview.textContent = '';
              setError(messages.diagramError);
            }
          },
          () => {
            if (current === run) preview.textContent = messages.missingRenderer('mermaid');
          },
        );
      };

      const block = createRichBlock({
        node,
        view,
        getPos,
        messages,
        attribute: 'code',
        marker: 'data-n-mermaid',
        className: 'n-ed-mermaid',
        tag: messages.diagram,
        sourceLabel: messages.editDiagram,
        rows: 5,
        previewClass: 'n-ed-mermaid-preview',
        render: (source, current) => {
          if (!current.preview.childNodes.length) {
            current.preview.textContent = messages.loadingDiagram;
          }
          render(source, current);
        },
      });
      const stop = observeTheme(view, () => render(block.source(), block));
      return block.nodeView({
        destroy: () => {
          run++;
          stop();
        },
      });
    };
  },
});
