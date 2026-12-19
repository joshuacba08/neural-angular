import type { AnyExtension } from '@tiptap/core';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import Typography from '@tiptap/extension-typography';
import { CharacterCount, Focus, Placeholder, TrailingNode } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';

import { NCalloutExtension } from './callout.extension.js';
import { NChartBlockExtension } from './chart-block.extension.js';
import { NCodeBlockExtension } from './code-block.extension.js';
import { NColumnExtension, NColumnsExtension } from './columns.extension.js';
import { NCommentMarkExtension } from './comment.extension.js';
import { NFlowBlockExtension } from './flow-block.extension.js';
import { NMathBlockExtension } from './math.extension.js';
import { NMentionExtension } from './mention.extension.js';
import { NMermaidBlockExtension } from './mermaid.extension.js';
import { NToggleExtension } from './toggle.extension.js';

export interface CreateNeuralExtensionsOptions {
  placeholder?: string;
  extraExtensions?: readonly AnyExtension[];
}

/**
 * Builds the modular Tiptap v3 / ProseMirror extension kit powering Neural Editor:
 * Typora Markdown InputRules, Focus mode, GFM Tables, Task Lists, Highlight, Typography,
 * Callouts, Collapsible Toggles, Multi-Column Grids, @Mentions, KaTeX Math, and Mermaid Diagrams.
 */
export function createNeuralEditorExtensions(
  options: CreateNeuralExtensionsOptions = {},
): AnyExtension[] {
  return [
    StarterKit.configure({
      codeBlock: false,
      heading: { levels: [1, 2, 3, 4] },
      link: {
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
          target: '_blank',
        },
      },
    }),
    Placeholder.configure({
      placeholder: options.placeholder ?? 'Type "/" for blocks, "@" to mention, or write Markdown…',
      includeChildren: true,
    }),
    Focus.configure({
      className: 'n-ed-has-focus',
      mode: 'shallowest',
    }),
    CharacterCount,
    TrailingNode,
    Typography,
    Highlight.configure({ multicolor: true }),
    Image.configure({
      inline: false,
      allowBase64: true,
      HTMLAttributes: {
        class: 'n-ed-image',
      },
    }),
    TaskList.configure({
      HTMLAttributes: { class: 'n-ed-task-list' },
    }),
    TaskItem.configure({
      nested: true,
      HTMLAttributes: { class: 'n-ed-task-item' },
    }),
    TableKit.configure({
      table: {
        resizable: true,
        HTMLAttributes: { class: 'n-ed-table' },
      },
    }),
    NCalloutExtension,
    NCodeBlockExtension,
    NToggleExtension,
    NColumnExtension,
    NColumnsExtension,
    NMentionExtension,
    NMathBlockExtension,
    NMermaidBlockExtension,
    NChartBlockExtension,
    NFlowBlockExtension,
    NCommentMarkExtension,
    ...(options.extraExtensions ?? []),
  ];
}

export * from './block-operations.js';
export * from './callout.extension.js';
export * from './chart-block.extension.js';
export * from './code-block.extension.js';
export * from './columns.extension.js';
export * from './comment.extension.js';
export * from './flow-block.extension.js';
export * from './image-upload.js';
export * from './math.extension.js';
export * from './mention.extension.js';
export * from './mermaid.extension.js';
export * from './search-replace.js';
export * from './slash-commands.js';
export * from './toggle.extension.js';
