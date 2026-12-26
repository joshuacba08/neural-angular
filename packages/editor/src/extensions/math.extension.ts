import { Node, mergeAttributes } from '@tiptap/core';

import { N_EDITOR_MESSAGES_EN, type NEditorMessages } from '../i18n/editor-messages.js';
import { createRichBlock } from './rich-block.js';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nMathBlock: {
      /** Inserts a KaTeX display math equation block (`$$...$$`). */
      insertMathBlock: (latex?: string) => ReturnType;
    };
  }
}

let katexPromise: Promise<{ renderToString: (tex: string, opts?: Record<string, unknown>) => string }> | null =
  null;

function loadKatex() {
  if (!katexPromise) {
    katexPromise = import('katex').then((mod) => {
      const api = (mod as unknown as { default?: { renderToString: (tex: string, opts?: Record<string, unknown>) => string } }).default ?? mod;
      return api as { renderToString: (tex: string, opts?: Record<string, unknown>) => string };
    });
  }
  return katexPromise;
}

/**
 * KaTeX display math block (`$$ ... $$`) with lazy browser rendering and click-to-edit LaTeX source.
 * 100% SSR-safe: renders raw equation markup on the server and upgrades to KaTeX HTML in the browser.
 */
export const NMathBlockExtension = Node.create<{ messages: NEditorMessages }>({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addOptions() {
    return { messages: N_EDITOR_MESSAGES_EN };
  },

  addAttributes() {
    return {
      latex: {
        default: 'E = mc^2',
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-latex') ?? el.textContent?.trim() ?? 'E = mc^2',
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-latex': String(attrs['latex'] ?? ''),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-n-math]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const latex = String(HTMLAttributes['data-latex'] ?? '');
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-math': '',
        class: 'n-ed-math',
      }),
      ['code', { class: 'n-ed-math-fallback' }, latex],
    ];
  },

  addCommands() {
    return {
      insertMathBlock:
        (latex = '\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V') =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { latex },
          });
        },
    };
  },

  addNodeView() {
    return ({ node, view, getPos }) => {
      const messages = this.options.messages;
      let run = 0;
      const block = createRichBlock({
        node,
        view,
        getPos,
        messages,
        attribute: 'latex',
        marker: 'data-n-math',
        className: 'n-ed-math',
        tag: messages.formula,
        sourceLabel: messages.editFormula,
        rows: 3,
        previewClass: 'n-ed-math-preview',
        editOnClick: true,
        render: (source, { preview }) => {
          const tex = source.trim();
          const current = ++run;
          if (!tex) {
            preview.textContent = messages.emptyFormula;
            return;
          }
          loadKatex()
            .then((katex) => {
              if (current !== run) return;
              preview.innerHTML = katex.renderToString(tex, {
                displayMode: true,
                throwOnError: false,
                output: 'htmlAndMathml',
              });
            })
            .catch(() => {
              if (current === run) preview.textContent = tex;
            });
        },
      });
      return block.nodeView();
    };
  },
});
