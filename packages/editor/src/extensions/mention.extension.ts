import { Node, mergeAttributes } from '@tiptap/core';

import type { NEditorMentionItem } from '../types.js';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nMention: {
      /** Inserts an inline `@mention` chip at the current cursor position. */
      insertMention: (item: Pick<NEditorMentionItem, 'id' | 'label' | 'handle'>) => ReturnType;
    };
  }
}

/** Sample people, for demos and tests. Pass them in `mentions` to use them. */
export const DEFAULT_NEURAL_MENTIONS: readonly NEditorMentionItem[] = [
  { id: 'arthur', label: 'Arthur', handle: 'arthur', role: 'Staff Engineer', avatar: 'AR' },
  { id: 'marvin', label: 'Marvin McKinney', handle: 'marvin', role: 'Principal Model Ops', avatar: 'MM' },
  { id: 'jerome', label: 'Jerome Bell', handle: 'jerome', role: 'Infrastructure Lead', avatar: 'JB' },
  { id: 'ralph', label: 'Ralph Edwards', handle: 'ralph', role: 'Growth & DX', avatar: 'RE' },
  { id: 'neural-bot', label: 'Neural AI', handle: 'neural', role: 'Ecosystem Assistant', avatar: 'AI' },
];

/** Returns the mentions whose name, handle or role contains the text. */
export function filterMentions(
  items: readonly NEditorMentionItem[],
  query: string,
): NEditorMentionItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter(
    (m) =>
      m.label.toLowerCase().includes(q) ||
      m.handle.toLowerCase().includes(q) ||
      (m.role?.toLowerCase().includes(q) ?? false),
  );
}

/**
 * Inline `@mention` chip node triggered by typing `@` inside any paragraph.
 */
export const NMentionExtension = Node.create({
  name: 'mention',
  group: 'inline',
  inline: true,
  selectable: false,
  atom: true,

  addAttributes() {
    return {
      id: {
        default: '',
        parseHTML: (el: HTMLElement) => el.getAttribute('data-id') ?? '',
        renderHTML: (attrs: Record<string, unknown>) => ({ 'data-id': String(attrs['id'] ?? '') }),
      },
      handle: {
        default: '',
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-handle') ?? el.getAttribute('data-id') ?? '',
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-handle': String(attrs['handle'] ?? attrs['id'] ?? ''),
        }),
      },
      label: {
        default: '',
        parseHTML: (el: HTMLElement) =>
          el.getAttribute('data-label') ?? el.textContent?.replace(/^@/, '') ?? '',
        renderHTML: (attrs: Record<string, unknown>) => ({
          'data-label': String(attrs['label'] ?? ''),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-n-mention]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const label = String(node.attrs['label'] || node.attrs['handle'] || 'user');
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-n-mention': '',
        class: 'n-ed-mention',
      }),
      `@${label}`,
    ];
  },

  addCommands() {
    return {
      insertMention:
        (item) =>
        ({ commands }) => {
          return commands.insertContent([
            {
              type: this.name,
              attrs: {
                id: item.id,
                handle: item.handle,
                label: item.label,
              },
            },
            { type: 'text', text: ' ' },
          ]);
        },
    };
  },
});
