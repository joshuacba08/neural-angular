import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nToggle: {
      /** Inserts a Notion-style collapsible Toggle block. */
      insertToggle: (attrs?: { summary?: string; open?: boolean }) => ReturnType;
    };
  }
}

/**
 * Notion-style collapsible Toggle / Accordion block (`:::toggle Title ... :::`).
 * Renders an interactive chevron header with editable title and collapsible nested ProseMirror blocks.
 */
export const NToggleExtension = Node.create({
  name: 'toggle',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      summary: {
        default: 'Toggle details',
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-summary') ??
          el.querySelector(':scope > summary')?.textContent?.trim() ??
          'Toggle details',
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-summary': String(attrs['summary'] ?? 'Toggle details'),
        }),
      },
      open: {
        default: true,
        parseHTML: (el: HTMLElement) => el.getAttribute('data-open') !== 'false',
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-open': attrs['open'] === false ? 'false' : 'true',
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-n-toggle]' }, { tag: 'details[data-n-toggle]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const summary = String(HTMLAttributes['data-summary'] ?? 'Toggle details');
    const isOpen = HTMLAttributes['data-open'] !== 'false';
    return [
      'details',
      mergeAttributes(HTMLAttributes, {
        'data-n-toggle': '',
        class: 'n-ed-toggle',
        ...(isOpen ? { open: 'open' } : {}),
      }),
      ['summary', { class: 'n-ed-toggle-summary-ssr' }, summary],
      ['div', { class: 'n-ed-toggle-body' }, 0],
    ];
  },

  addCommands() {
    return {
      insertToggle:
        (attrs) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              summary: attrs?.summary ?? 'Collapsible section',
              open: attrs?.open ?? true,
            },
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Hidden details, implementation notes, or nested lists go here…' }],
              },
            ],
          });
        },
    };
  },

  addNodeView() {
    return ({ node, view, editor, getPos }) => {
      const doc = view.dom.ownerDocument;
      let currentNode = node;

      const dom = doc.createElement('div');
      dom.setAttribute('data-n-toggle', '');
      dom.className = 'n-ed-toggle';

      const header = doc.createElement('div');
      header.className = 'n-ed-toggle-head';
      header.contentEditable = 'false';

      const chevronBtn = doc.createElement('button');
      chevronBtn.type = 'button';
      chevronBtn.className = 'n-ed-toggle-btn';
      chevronBtn.setAttribute('aria-label', 'Toggle section');
      chevronBtn.textContent = '▸';

      const summaryInput = doc.createElement('input');
      summaryInput.type = 'text';
      summaryInput.className = 'n-ed-toggle-input';
      summaryInput.placeholder = 'Toggle title…';
      summaryInput.value = String(currentNode.attrs['summary'] ?? 'Toggle details');

      const contentDOM = doc.createElement('div');
      contentDOM.className = 'n-ed-toggle-body';

      const applyState = () => {
        const isOpen = currentNode.attrs['open'] !== false;
        dom.setAttribute('data-open', isOpen ? 'true' : 'false');
        dom.classList.toggle('is-open', isOpen);
        chevronBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        contentDOM.hidden = !isOpen;
        const nextSummary = String(currentNode.attrs['summary'] ?? '');
        if (summaryInput.value !== nextSummary) {
          summaryInput.value = nextSummary;
        }
      };

      const updateAttrs = (patch: Record<string, unknown>) => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos !== 'number') return;
        const tr = view.state.tr.setNodeMarkup(pos, undefined, {
          ...currentNode.attrs,
          ...patch,
        });
        view.dispatch(tr);
      };

      chevronBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        updateAttrs({ open: currentNode.attrs['open'] === false });
      });

      summaryInput.addEventListener('input', () => {
        updateAttrs({ summary: summaryInput.value });
      });

      summaryInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const pos = typeof getPos === 'function' ? getPos() : undefined;
          if (typeof pos === 'number') {
            if (currentNode.attrs['open'] === false) {
              updateAttrs({ open: true });
            }
            editor.chain().focus().setTextSelection(pos + 2).run();
          }
        }
      });

      header.append(chevronBtn, summaryInput);
      dom.append(header, contentDOM);
      applyState();

      return {
        dom,
        contentDOM,
        ignoreMutation: (mutation) => !contentDOM.contains(mutation.target),
        update: (updated) => {
          if (updated.type !== this.type) return false;
          currentNode = updated;
          applyState();
          return true;
        },
      };
    };
  },
});
