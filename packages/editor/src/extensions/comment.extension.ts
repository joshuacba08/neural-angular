import { Mark, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nComment: {
      /** Attaches an inline comment thread highlight to the current selection. */
      setComment: (commentId: string) => ReturnType;
      /** Removes the inline comment highlight from the current selection. */
      unsetComment: () => ReturnType;
    };
  }
}

/**
 * Inline comment highlight mark (`<mark data-n-comment-id="...">`) linking
 * selected document passages to `<n-editor-comments-panel>` threads.
 */
export const NCommentMarkExtension = Mark.create({
  name: 'comment',
  inclusive: false,
  // Two comments can share text.
  excludes: '',

  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute('data-n-comment-id'),
        renderHTML: (attrs: Record<string, unknown>) => {
          if (!attrs['commentId']) return {};
          return { 'data-n-comment-id': String(attrs['commentId']) };
        },
      },
      resolved: {
        default: false,
        parseHTML: (el: HTMLElement) => el.hasAttribute('data-resolved'),
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs['resolved'] ? { 'data-resolved': '' } : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: 'mark[data-n-comment-id]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'mark',
      mergeAttributes(HTMLAttributes, {
        class: 'n-ed-comment-mark',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setComment:
        (commentId: string) =>
        ({ commands }) => {
          return commands.setMark(this.name, { commentId });
        },
      unsetComment:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
    };
  },
});
