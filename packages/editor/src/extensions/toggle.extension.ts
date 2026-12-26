import { Node, mergeAttributes } from '@tiptap/core';

import { N_EDITOR_MESSAGES_EN, type NEditorMessages } from '../i18n/editor-messages.js';
import { isControlEvent } from './rich-block.js';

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
export const NToggleExtension = Node.create<{ messages: NEditorMessages }>({
  name: 'toggle',
  group: 'block',
  content: 'block+',
  defining: true,

  addOptions() {
    return { messages: N_EDITOR_MESSAGES_EN };
  },

  addAttributes() {
    return {
      summary: {
        default: '',
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-summary') ??
          el.querySelector(':scope > summary')?.textContent?.trim() ??
          '',
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-summary': String(attrs['summary'] ?? ''),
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
    // The title is an attribute, so it must not be read as content too.
    const contentElement = (element: globalThis.Node) =>
      (element as Element).querySelector<HTMLElement>(':scope > .n-ed-toggle-body') ??
      (element as HTMLElement);
    return [
      { tag: 'div[data-n-toggle]', contentElement },
      { tag: 'details[data-n-toggle]', contentElement },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const summary = String(HTMLAttributes['data-summary'] ?? '');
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
              summary: attrs?.summary ?? '',
              open: attrs?.open ?? true,
            },
            content: [{ type: 'paragraph' }],
          });
        },
    };
  },

  addNodeView() {
    return ({ node, view, editor, getPos }) => {
      const doc = view.dom.ownerDocument;
      const messages = this.options.messages;
      let currentNode = node;
      // Readers can open and close it without changing the document.
      let readerOpen: boolean | null = null;

      const dom = doc.createElement('div');
      dom.setAttribute('data-n-toggle', '');
      dom.className = 'n-ed-toggle';

      const header = doc.createElement('div');
      header.className = 'n-ed-toggle-head';
      header.contentEditable = 'false';

      const chevronBtn = doc.createElement('button');
      chevronBtn.type = 'button';
      chevronBtn.className = 'n-ed-toggle-btn';
      chevronBtn.setAttribute('aria-label', messages.toggleSection);
      chevronBtn.textContent = '▸';

      const summaryInput = doc.createElement('input');
      summaryInput.type = 'text';
      summaryInput.className = 'n-ed-toggle-input';
      summaryInput.placeholder = messages.toggleTitle;
      summaryInput.setAttribute('aria-label', messages.toggleTitle);
      summaryInput.value = String(currentNode.attrs['summary'] ?? '');

      const contentDOM = doc.createElement('div');
      contentDOM.className = 'n-ed-toggle-body';

      const applyState = () => {
        const isOpen = readerOpen ?? currentNode.attrs['open'] !== false;
        summaryInput.readOnly = !view.editable;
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
        if (!view.editable) return;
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
        if (view.editable) {
          updateAttrs({ open: currentNode.attrs['open'] === false });
        } else {
          readerOpen = !(readerOpen ?? currentNode.attrs['open'] !== false);
          applyState();
        }
      });

      summaryInput.addEventListener('focus', () => {
        summaryInput.readOnly = !view.editable;
      });
      summaryInput.addEventListener('input', () => {
        updateAttrs({ summary: summaryInput.value });
      });

      summaryInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing && view.editable) {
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
        stopEvent: (event) =>
          header.contains(event.target as globalThis.Node) && isControlEvent(event),
        ignoreMutation: (mutation) => !contentDOM.contains(mutation.target),
        update: (updated) => {
          if (updated.type !== this.type) return false;
          currentNode = updated;
          readerOpen = null;
          applyState();
          return true;
        },
      };
    };
  },
});
