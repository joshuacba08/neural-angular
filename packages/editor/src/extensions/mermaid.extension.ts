import { Node, mergeAttributes } from '@tiptap/core';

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
export const NMermaidBlockExtension = Node.create({
  name: 'mermaidBlock',
  group: 'block',
  atom: true,
  selectable: true,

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
      const doc = view.dom.ownerDocument;
      let currentCode = String(node.attrs['code'] ?? DEFAULT_MERMAID);
      let editing = false;

      const dom = doc.createElement('div');
      dom.setAttribute('data-n-mermaid', '');
      dom.className = 'n-ed-mermaid';
      dom.contentEditable = 'false';

      const bar = doc.createElement('div');
      bar.className = 'n-ed-rich-bar';

      const tag = doc.createElement('span');
      tag.className = 'n-ed-rich-tag';
      tag.textContent = 'MERMAID · LIVE DIAGRAM';

      const toggleBtn = doc.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'n-ed-rich-btn';
      toggleBtn.textContent = 'Edit Mermaid';

      bar.append(tag, toggleBtn);

      const preview = doc.createElement('div');
      preview.className = 'n-ed-mermaid-preview';
      preview.textContent = 'Rendering Mermaid diagram…';

      const editorWrap = doc.createElement('div');
      editorWrap.className = 'n-ed-rich-edit';
      editorWrap.hidden = true;

      const textarea = doc.createElement('textarea');
      textarea.className = 'n-ed-rich-textarea';
      textarea.rows = 5;
      textarea.spellcheck = false;
      textarea.value = currentCode;

      editorWrap.append(textarea);
      dom.append(bar, preview, editorWrap);

      const isLightTheme = () => {
        const edRoot = dom.closest('.n-ed-root');
        const edTheme = edRoot?.getAttribute('data-editor-theme');
        if (edTheme === 'paper' || edTheme === 'sepia') return true;
        if (edTheme === 'neural' || edTheme === 'nord' || edTheme === 'obsidian') return false;
        const rootEl = doc.documentElement;
        return (
          rootEl.getAttribute('data-site-theme') === 'light' ||
          rootEl.getAttribute('data-n-theme') === 'light' ||
          rootEl.classList.contains('n-theme-light')
        );
      };

      const renderDiagram = () => {
        const src = currentCode.trim();
        if (!src) {
          preview.textContent = 'Empty diagram — click Edit Mermaid';
          return;
        }
        const renderId = `n-ed-mmd-${++renderCounter}`;
        void loadMermaid()
          .then(async (mmd) => {
            mmd.initialize({
              startOnLoad: false,
              securityLevel: 'loose',
              theme: isLightTheme() ? 'default' : 'dark',
              fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
            });
            const { svg } = await mmd.render(renderId, src);
            preview.innerHTML = svg;
          })
          .catch(() => {
            preview.innerHTML = `<pre class="n-ed-mermaid-err">Syntax preview paused — verify Mermaid definition</pre>`;
          });
      };

      const commitCode = (next: string) => {
        currentCode = next;
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          const tr = view.state.tr.setNodeMarkup(pos, undefined, { code: next });
          view.dispatch(tr);
        }
        renderDiagram();
      };

      const setEditing = (next: boolean) => {
        editing = next;
        editorWrap.hidden = !editing;
        toggleBtn.textContent = editing ? 'Done' : 'Edit Mermaid';
        if (editing) {
          textarea.value = currentCode;
          textarea.focus();
        }
      };

      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setEditing(!editing);
      });

      textarea.addEventListener('input', () => {
        commitCode(textarea.value);
      });

      textarea.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          setEditing(false);
        }
      });

      // Re-render SVG automatically when Dark / Light or editorial theme toggles
      const observer =
        typeof MutationObserver !== 'undefined'
          ? new MutationObserver(() => renderDiagram())
          : null;
      observer?.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ['data-site-theme', 'data-n-theme', 'class'],
      });
      const edRootEl = view.dom.closest('.n-ed-root');
      if (edRootEl) {
        observer?.observe(edRootEl, {
          attributes: true,
          attributeFilter: ['data-editor-theme'],
        });
      }

      renderDiagram();

      return {
        dom,
        stopEvent: (e) => editorWrap.contains(e.target as globalThis.Node),
        ignoreMutation: () => true,
        destroy: () => observer?.disconnect(),
        update: (updated) => {
          if (updated.type !== this.type) return false;
          const nextCode = String(updated.attrs['code'] ?? '');
          if (nextCode !== currentCode) {
            currentCode = nextCode;
            if (!editing) textarea.value = currentCode;
            renderDiagram();
          }
          return true;
        },
      };
    };
  },
});
