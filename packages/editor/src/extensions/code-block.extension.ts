import { type Editor, Node, mergeAttributes, textblockTypeInputRule } from '@tiptap/core';

import { N_EDITOR_MESSAGES_EN, type NEditorMessages } from '../i18n/editor-messages.js';
import { isControlEvent, observeEditable, observeScroll } from './rich-block.js';

export const CODE_BLOCK_LANGUAGES: readonly { value: string; label: string }[] = [
  { value: '', label: 'Plain text' },
  { value: 'ts', label: 'TypeScript' },
  { value: 'js', label: 'JavaScript' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'bash', label: 'Bash' },
  { value: 'json', label: 'JSON' },
  { value: 'sql', label: 'SQL' },
  { value: 'python', label: 'Python' },
  { value: 'md', label: 'Markdown' },
];

const BACKTICK_INPUT_REGEX = /^```([^\s`]*)?[\s\n]$/;

/** Adds or removes two spaces at the start of the selected lines. */
function indentCode(editor: Editor, direction: 1 | -1): boolean {
  const { state, view } = editor;
  const { $from, $to, empty } = state.selection;
  if (!$from.sameParent($to)) return false;
  if (empty && direction === 1) return editor.commands.insertContent('  ');

  const code = $from.parent.textContent;
  const start = $from.start();
  const tr = state.tr;
  let line = code.lastIndexOf('\n', $from.parentOffset - 1) + 1;
  const lines: number[] = [];
  while (line <= $to.parentOffset) {
    lines.push(line);
    const next = code.indexOf('\n', line);
    if (next === -1) break;
    line = next + 1;
  }
  for (const offset of lines.reverse()) {
    if (direction === 1) tr.insertText('  ', start + offset);
    else {
      const spaces = /^ {1,2}/.exec(code.slice(offset))?.[0].length ?? 0;
      if (spaces) tr.delete(start + offset, start + offset + spaces);
    }
  }
  view.dispatch(tr);
  return true;
}

/**
 * Enhanced fenced Code Block (`NCodeBlockExtension`) featuring a sleek header chrome
 * with an interactive language selector and 1-click Copy button.
 */
export const NCodeBlockExtension = Node.create<{ messages: NEditorMessages }>({
  name: 'codeBlock',
  group: 'block',
  content: 'text*',
  marks: '',
  code: true,
  defining: true,

  addOptions() {
    return { messages: N_EDITOR_MESSAGES_EN };
  },

  addAttributes() {
    return {
      language: {
        default: '',
        parseHTML: (el: HTMLElement) => {
          const codeEl = el.querySelector('code');
          const cls = codeEl?.className ?? el.getAttribute('data-language') ?? '';
          const match = /language-(\S+)/.exec(cls);
          return match?.[1] ?? el.getAttribute('data-language') ?? '';
        },
        renderHTML: (attrs: Record<string, unknown>) => {
          const lang = String(attrs['language'] ?? '');
          return lang ? { 'data-language': lang } : {};
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: 'pre', preserveWhitespace: 'full' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const lang = String(node.attrs['language'] ?? '');
    return [
      'pre',
      mergeAttributes(HTMLAttributes, { class: 'n-ed-codeblock-pre' }),
      ['code', lang ? { class: `language-${lang}` } : {}, 0],
    ];
  },

  addCommands() {
    return {
      setCodeBlock:
        (attrs) =>
        ({ commands }) => {
          return commands.setNode(this.name, attrs);
        },
      toggleCodeBlock:
        (attrs) =>
        ({ commands }) => {
          return commands.toggleNode(this.name, 'paragraph', attrs);
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Alt-c': () => this.editor.commands.toggleCodeBlock(),
      Tab: () => {
        if (!this.editor.isActive(this.name)) return false;
        return indentCode(this.editor, 1);
      },
      'Shift-Tab': () => this.editor.isActive(this.name) && indentCode(this.editor, -1),
      'Mod-Enter': () => this.editor.isActive(this.name) && this.editor.commands.exitCode(),
      Backspace: () => {
        const { empty, $anchor } = this.editor.state.selection;
        if (!empty || $anchor.parent.type.name !== this.name) return false;
        if ($anchor.parentOffset === 0 && $anchor.parent.textContent.length === 0) {
          return this.editor.commands.clearNodes();
        }
        return false;
      },
    };
  },

  addInputRules() {
    return [
      textblockTypeInputRule({
        find: BACKTICK_INPUT_REGEX,
        type: this.type,
        getAttributes: (match) => ({
          language: (match[1] ?? '').toLowerCase(),
        }),
      }),
    ];
  },

  addNodeView() {
    return ({ node, view, getPos }) => {
      const doc = view.dom.ownerDocument;
      const messages = this.options.messages;
      let currentNode = node;

      const dom = doc.createElement('div');
      dom.className = 'n-ed-codeblock';

      const bar = doc.createElement('div');
      bar.className = 'n-ed-codeblock-bar';
      bar.contentEditable = 'false';

      const select = doc.createElement('select');
      select.className = 'n-ed-codeblock-lang';
      select.setAttribute('aria-label', messages.codeLanguage);
      for (const opt of CODE_BLOCK_LANGUAGES) {
        const o = doc.createElement('option');
        o.value = opt.value;
        o.textContent = opt.value ? opt.label : messages.plainText;
        select.append(o);
      }

      const copyBtn = doc.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'n-ed-rich-btn';
      copyBtn.textContent = messages.copy;
      copyBtn.setAttribute('aria-live', 'polite');

      bar.append(select, copyBtn);

      const pre = doc.createElement('pre');
      pre.className = 'n-ed-codeblock-pre';
      const contentDOM = doc.createElement('code');
      pre.append(contentDOM);
      dom.append(bar, pre);

      const syncLang = () => {
        const lang = String(currentNode.attrs['language'] ?? '');
        if (lang && !CODE_BLOCK_LANGUAGES.some((l) => l.value === lang)) {
          const custom = doc.createElement('option');
          custom.value = lang;
          custom.textContent = lang.toUpperCase();
          select.append(custom);
        }
        select.value = lang;
        contentDOM.className = lang ? `language-${lang}` : '';
      };

      select.addEventListener('change', () => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos !== 'number' || !view.editable) return;
        const tr = view.state.tr.setNodeMarkup(pos, undefined, {
          ...currentNode.attrs,
          language: select.value,
        });
        view.dispatch(tr);
      });

      copyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const show = (text: string) => {
          copyBtn.textContent = text;
          doc.defaultView?.setTimeout(() => {
            copyBtn.textContent = messages.copy;
          }, 1800);
        };
        // Browsers only have a clipboard in secure pages.
        const clipboard = doc.defaultView?.navigator.clipboard as Clipboard | undefined;
        if (!clipboard) {
          show(messages.copyFailed);
          return;
        }
        clipboard.writeText(currentNode.textContent).then(
          () => show(messages.copied),
          () => show(messages.copyFailed),
        );
      });

      syncLang();
      const stopEditable = observeEditable(view, () => {
        select.disabled = !view.editable;
      });
      // While the document is edited, the cursor scrolls the code.
      const stopScroll = observeScroll(view, pre, messages.codeBlock, true);

      return {
        dom,
        contentDOM,
        destroy: () => {
          stopEditable();
          stopScroll();
        },
        stopEvent: isControlEvent,
        ignoreMutation: (mutation) => !contentDOM.contains(mutation.target),
        update: (updated) => {
          if (updated.type !== this.type) return false;
          currentNode = updated;
          syncLang();
          return true;
        },
      };
    };
  },
});
