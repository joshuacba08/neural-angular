import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nColumns: {
      /** Inserts a responsive 2- or 3-column Notion layout block. */
      insertColumns: (cols?: 2 | 3) => ReturnType;
    };
  }
}

/** Single column cell inside `<div data-n-columns>`. */
export const NColumnExtension = Node.create({
  name: 'column',
  content: 'block+',
  isolating: true,

  parseHTML() {
    return [{ tag: 'div[data-n-column]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-column': '',
        class: 'n-ed-column',
      }),
      0,
    ];
  },
});

/**
 * Multi-column Notion-style block container supporting 2 or 3 equal columns
 * (`:::columns ... ||| ... :::`).
 */
export const NColumnsExtension = Node.create({
  name: 'columns',
  group: 'block',
  content: 'column{2,3}',
  isolating: true,

  addAttributes() {
    return {
      cols: {
        default: 2,
        parseHTML: (el: HTMLElement) => {
          const parsed = Number(el.getAttribute('data-cols') ?? '2');
          return parsed === 3 ? 3 : 2;
        },
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-cols': String(attrs['cols'] === 3 ? 3 : 2),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-n-columns]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const cols = HTMLAttributes['data-cols'] === '3' ? '3' : '2';
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-n-columns': '',
        'data-cols': cols,
        class: `n-ed-columns n-ed-columns--${cols}`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertColumns:
        (cols = 2) =>
        ({ commands }) => {
          const count = cols === 3 ? 3 : 2;
          const columns = Array.from({ length: count }, (_, idx) => ({
            type: 'column',
            content: [
              {
                type: 'heading',
                attrs: { level: 3 },
                content: [{ type: 'text', text: `Column ${idx + 1}` }],
              },
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Add structured notes, metrics, or tasks here.' }],
              },
            ],
          }));

          return commands.insertContent({
            type: this.name,
            attrs: { cols: count },
            content: columns,
          });
        },
    };
  },
});
