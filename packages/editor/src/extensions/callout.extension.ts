import { Node, mergeAttributes, wrappingInputRule } from '@tiptap/core';

import type { NEditorCalloutTone } from '../types.js';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    nCallout: {
      /** Wraps or toggles a semantic Neural Callout block. */
      toggleCallout: (attrs?: { tone?: NEditorCalloutTone }) => ReturnType;
      /** Sets the semantic tone of the active callout block. */
      setCalloutTone: (tone: NEditorCalloutTone) => ReturnType;
    };
  }
}

const VALID_TONES: ReadonlySet<string> = new Set(['info', 'tip', 'warning', 'danger']);

const CALLOUT_INPUT_REGEX = /^:::(info|tip|warning|danger)\s$/;

/**
 * Custom ProseMirror/Tiptap Callout block supporting Typora-style `:::tip `
 * input rules and Notion-style visual callout banners.
 */
export const NCalloutExtension = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      tone: {
        default: 'info' as NEditorCalloutTone,
        parseHTML: (element: HTMLElement) => {
          const raw = element.getAttribute('data-tone') ?? 'info';
          return VALID_TONES.has(raw) ? (raw as NEditorCalloutTone) : 'info';
        },
        renderHTML: (attributes: Record<string, unknown>) => ({
          'data-tone': String(attributes['tone'] ?? 'info'),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'aside[data-n-callout]' }, { tag: 'div[data-n-callout]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const tone = String(HTMLAttributes['data-tone'] ?? 'info');
    return [
      'aside',
      mergeAttributes(HTMLAttributes, {
        'data-n-callout': '',
        class: `n-ed-callout n-ed-callout--${tone}`,
        role: 'note',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      toggleCallout:
        (attrs) =>
        ({ commands }) => {
          return commands.toggleWrap(this.name, { tone: attrs?.tone ?? 'info' });
        },
      setCalloutTone:
        (tone) =>
        ({ commands }) => {
          return commands.updateAttributes(this.name, { tone });
        },
    };
  },

  addInputRules() {
    return [
      wrappingInputRule({
        find: CALLOUT_INPUT_REGEX,
        type: this.type,
        getAttributes: (match) => ({
          tone: (match[1] as NEditorCalloutTone) ?? 'info',
        }),
      }),
    ];
  },
});
