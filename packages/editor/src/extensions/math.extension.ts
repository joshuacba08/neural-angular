import { Node, mergeAttributes } from '@tiptap/core';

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
export const NMathBlockExtension = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  selectable: true,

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
      const doc = view.dom.ownerDocument;
      let currentLatex = String(node.attrs['latex'] ?? '');
      let editing = false;

      const dom = doc.createElement('div');
      dom.setAttribute('data-n-math', '');
      dom.className = 'n-ed-math';
      dom.contentEditable = 'false';

      const bar = doc.createElement('div');
      bar.className = 'n-ed-rich-bar';

      const tag = doc.createElement('span');
      tag.className = 'n-ed-rich-tag';
      tag.textContent = 'KATEX · FORMULA';

      const toggleBtn = doc.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'n-ed-rich-btn';
      toggleBtn.textContent = 'Edit LaTeX';

      bar.append(tag, toggleBtn);

      const preview = doc.createElement('div');
      preview.className = 'n-ed-math-preview';
      preview.title = 'Click to edit LaTeX formula';

      const editorWrap = doc.createElement('div');
      editorWrap.className = 'n-ed-rich-edit';
      editorWrap.hidden = true;

      const textarea = doc.createElement('textarea');
      textarea.className = 'n-ed-rich-textarea';
      textarea.rows = 3;
      textarea.spellcheck = false;
      textarea.value = currentLatex;

      editorWrap.append(textarea);
      dom.append(bar, preview, editorWrap);

      const renderFormula = () => {
        const tex = currentLatex.trim();
        if (!tex) {
          preview.textContent = 'Empty equation — click Edit LaTeX';
          return;
        }
        void loadKatex()
          .then((katex) => {
            preview.innerHTML = katex.renderToString(tex, {
              displayMode: true,
              throwOnError: false,
              output: 'htmlAndMathml',
            });
          })
          .catch(() => {
            preview.textContent = tex;
          });
      };

      const commitLatex = (next: string) => {
        currentLatex = next;
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          const tr = view.state.tr.setNodeMarkup(pos, undefined, { latex: next });
          view.dispatch(tr);
        }
        renderFormula();
      };

      const setEditing = (next: boolean) => {
        editing = next;
        editorWrap.hidden = !editing;
        toggleBtn.textContent = editing ? 'Done' : 'Edit LaTeX';
        if (editing) {
          textarea.value = currentLatex;
          textarea.focus();
        }
      };

      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setEditing(!editing);
      });

      preview.addEventListener('click', () => {
        if (!editing) setEditing(true);
      });

      textarea.addEventListener('input', () => {
        commitLatex(textarea.value);
      });

      textarea.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          setEditing(false);
        }
      });

      renderFormula();

      return {
        dom,
        stopEvent: (e) => editorWrap.contains(e.target as globalThis.Node),
        ignoreMutation: () => true,
        update: (updated) => {
          if (updated.type !== this.type) return false;
          const nextLatex = String(updated.attrs['latex'] ?? '');
          if (nextLatex !== currentLatex) {
            currentLatex = nextLatex;
            if (!editing) textarea.value = currentLatex;
            renderFormula();
          }
          return true;
        },
      };
    };
  },
});
