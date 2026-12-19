import { Node, mergeAttributes, textblockTypeInputRule } from '@tiptap/core';

export const CODE_BLOCK_LANGUAGES: readonly { value: string; label: string }[] = [
  { value: '', label: 'Plain' },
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

const BACKTICK_INPUT_REGEX = /^```([a-zA-Z0-9_-]*)?[\s\n]$/;

/**
 * Enhanced fenced Code Block (`NCodeBlockExtension`) featuring a sleek header chrome
 * with an interactive language selector and 1-click Copy button.
 */
export const NCodeBlockExtension = Node.create({
  name: 'codeBlock',
  group: 'block',
  content: 'text*',
  marks: '',
  code: true,
  defining: true,

  addAttributes() {
    return {
      language: {
        default: '',
        parseHTML: (el: HTMLElement) => {
          const codeEl = el.querySelector('code');
          const cls = codeEl?.className ?? el.getAttribute('data-language') ?? '';
          const match = /language-([a-zA-Z0-9_-]+)/.exec(cls);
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
        return this.editor.commands.insertContent('  ');
      },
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
      let currentNode = node;

      const dom = doc.createElement('div');
      dom.className = 'n-ed-codeblock';

      const bar = doc.createElement('div');
      bar.className = 'n-ed-codeblock-bar';
      bar.contentEditable = 'false';

      const select = doc.createElement('select');
      select.className = 'n-ed-codeblock-lang';
      select.setAttribute('aria-label', 'Code language');
      for (const opt of CODE_BLOCK_LANGUAGES) {
        const o = doc.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        select.append(o);
      }

      const copyBtn = doc.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'n-ed-rich-btn';
      copyBtn.textContent = 'Copy';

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
        if (typeof pos !== 'number') return;
        const tr = view.state.tr.setNodeMarkup(pos, undefined, {
          ...currentNode.attrs,
          language: select.value,
        });
        view.dispatch(tr);
      });

      copyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const text = currentNode.textContent;
        const nav = doc.defaultView?.navigator;
        void nav?.clipboard?.writeText(text).then(() => {
          copyBtn.textContent = 'Copied ✓';
          doc.defaultView?.setTimeout(() => {
            copyBtn.textContent = 'Copy';
          }, 1500);
        });
      });

      syncLang();

      return {
        dom,
        contentDOM,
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
