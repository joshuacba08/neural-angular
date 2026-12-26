import type { NEditorSlashCommand } from '../types.js';
import { handleEditorImageFiles, pickImageFiles } from './image-upload.js';

/**
 * Built-in Notion-style `/` slash command catalog (Phase 1 + Phase 2 rich blocks).
 * Consumers can filter, extend, or override entries via `provideNeuralEditor()` or `[slashCommands]`.
 */
export const DEFAULT_NEURAL_SLASH_COMMANDS: readonly NEditorSlashCommand[] = [
  {
    id: 'ai-assist',
    title: 'Ask Neural AI',
    description: 'Stream drafts, summaries, translations, or explanations inline',
    group: 'Rich blocks',
    keywords: ['ai', 'ask', 'gemini', 'openai', 'generate', 'write', 'draft', 'sparkle'],
    shortcut: '/ai',
    icon: '✦',
    run: () => {
      // Handled directly by <n-editor-root> / studio to open the streaming AI panel
    },
  },
  {
    id: 'heading-1',
    title: 'Heading 1',
    description: 'Large section title',
    group: 'Basic blocks',
    keywords: ['h1', 'title', 'heading', 'header', '#'],
    shortcut: '#',
    icon: 'H1',
    run: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: 'heading-2',
    title: 'Heading 2',
    description: 'Medium section heading',
    group: 'Basic blocks',
    keywords: ['h2', 'subtitle', 'heading', '##'],
    shortcut: '##',
    icon: 'H2',
    run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: 'heading-3',
    title: 'Heading 3',
    description: 'Subsection heading',
    group: 'Basic blocks',
    keywords: ['h3', 'heading', '###'],
    shortcut: '###',
    icon: 'H3',
    run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'paragraph',
    title: 'Text',
    description: 'Plain body paragraph',
    group: 'Basic blocks',
    keywords: ['p', 'paragraph', 'text', 'body'],
    icon: '¶',
    run: (editor) => editor.chain().focus().setParagraph().run(),
  },
  {
    id: 'bullet-list',
    title: 'Bullet list',
    description: 'Unordered list with nesting',
    group: 'Lists & Tasks',
    keywords: ['ul', 'bullet', 'list', 'unordered', '-'],
    shortcut: '-',
    icon: '•',
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'ordered-list',
    title: 'Numbered list',
    description: 'Sequential ordered list',
    group: 'Lists & Tasks',
    keywords: ['ol', 'number', 'ordered', 'list', '1.'],
    shortcut: '1.',
    icon: '1.',
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    id: 'task-list',
    title: 'To-do checklist',
    description: 'Interactive task checkboxes',
    group: 'Lists & Tasks',
    keywords: ['todo', 'task', 'check', 'checkbox', '[]'],
    shortcut: '[]',
    icon: '☑',
    run: (editor) => editor.chain().focus().toggleTaskList().run(),
  },
  {
    id: 'toggle',
    title: 'Toggle section',
    description: 'Collapsible Notion accordion block',
    group: 'Rich blocks',
    keywords: ['toggle', 'collapse', 'accordion', 'details', 'spoiler'],
    shortcut: ':::toggle',
    icon: '▸',
    run: (editor) => editor.chain().focus().insertToggle().run(),
  },
  {
    id: 'columns-2',
    title: '2 Columns',
    description: 'Side-by-side responsive grid layout',
    group: 'Rich blocks',
    keywords: ['columns', '2col', 'grid', 'layout', 'split'],
    shortcut: '2×',
    icon: '▥',
    run: (editor) => editor.chain().focus().insertColumns(2).run(),
  },
  {
    id: 'columns-3',
    title: '3 Columns',
    description: 'Three-column bento layout block',
    group: 'Rich blocks',
    keywords: ['columns', '3col', 'grid', 'layout', 'bento'],
    shortcut: '3×',
    icon: '▦',
    run: (editor) => editor.chain().focus().insertColumns(3).run(),
  },
  {
    id: 'callout-info',
    title: 'Callout (Info)',
    description: 'Highlighted info note block',
    group: 'Rich blocks',
    keywords: ['callout', 'info', 'note', 'alert', 'aside', ':::info'],
    shortcut: ':::info',
    icon: 'ℹ',
    run: (editor) => editor.chain().focus().toggleCallout({ tone: 'info' }).run(),
  },
  {
    id: 'callout-tip',
    title: 'Callout (Tip)',
    description: 'Best-practice emerald callout',
    group: 'Rich blocks',
    keywords: ['callout', 'tip', 'pro', 'hint', ':::tip'],
    shortcut: ':::tip',
    icon: '✦',
    run: (editor) => editor.chain().focus().toggleCallout({ tone: 'tip' }).run(),
  },
  {
    id: 'callout-warning',
    title: 'Callout (Warning)',
    description: 'Amber caution or breaking change note',
    group: 'Rich blocks',
    keywords: ['callout', 'warning', 'caution', ':::warning'],
    shortcut: ':::warning',
    icon: '⚠',
    run: (editor) => editor.chain().focus().toggleCallout({ tone: 'warning' }).run(),
  },
  {
    id: 'blockquote',
    title: 'Quote',
    description: 'Capture a blockquote or excerpt',
    group: 'Rich blocks',
    keywords: ['quote', 'blockquote', '>'],
    shortcut: '>',
    icon: '❝',
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    id: 'code-block',
    title: 'Code block',
    description: 'Fenced monospace code snippet',
    group: 'Rich blocks',
    keywords: ['code', 'snippet', 'pre', 'ts', '```'],
    shortcut: '```',
    icon: '</>',
    run: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: 'math-katex',
    title: 'Math equation (KaTeX)',
    description: 'Display LaTeX formula with live edit',
    group: 'Media & Structure',
    keywords: ['math', 'katex', 'latex', 'formula', 'equation', '$$'],
    shortcut: '$$',
    icon: '∑',
    run: (editor) => editor.chain().focus().insertMathBlock().run(),
  },
  {
    id: 'mermaid-diagram',
    title: 'Mermaid diagram',
    description: 'Live flowchart, sequence, or state SVG',
    group: 'Media & Structure',
    keywords: ['mermaid', 'diagram', 'flowchart', 'architecture', 'chart'],
    shortcut: 'mmd',
    icon: '◇',
    run: (editor) => editor.chain().focus().insertMermaidBlock().run(),
  },
  {
    id: 'embed-chart',
    title: 'Live Chart (<n-chart>)',
    description: 'Interactive ECharts SVG block with live JSON editor',
    group: 'Media & Structure',
    keywords: ['chart', 'graph', 'echarts', 'analytics', 'n-chart', 'metric'],
    shortcut: ':::chart',
    icon: '📊',
    run: (editor) => editor.chain().focus().insertChartBlock().run(),
  },
  {
    id: 'embed-flow',
    title: 'Live Flow (<n-flow>)',
    description: 'Embedded Neural Flow node-graph pipeline',
    group: 'Media & Structure',
    keywords: ['flow', 'workflow', 'nodes', 'pipeline', 'n-flow', 'agent'],
    shortcut: ':::flow',
    icon: '⑂',
    run: (editor) => editor.chain().focus().insertFlowBlock().run(),
  },
  {
    id: 'table',
    title: 'Table (3×3)',
    description: 'Structured GFM comparison table',
    group: 'Media & Structure',
    keywords: ['table', 'grid', 'matrix', 'columns'],
    icon: '⊞',
    run: (editor) =>
      editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    id: 'image-embed',
    title: 'Image block',
    description: 'Choose an image, or drop it here',
    group: 'Media & Structure',
    keywords: ['image', 'img', 'photo', 'picture', 'media', 'upload'],
    icon: '▣',
    run: (editor) => {
      void pickImageFiles(editor.view.dom.ownerDocument).then((files) =>
        handleEditorImageFiles(editor, files),
      );
    },
  },
  {
    id: 'divider',
    title: 'Divider',
    description: 'Horizontal section rule',
    group: 'Media & Structure',
    keywords: ['hr', 'divider', 'line', 'separator', '---'],
    shortcut: '---',
    icon: '—',
    run: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
];

/** Removes accents and capital letters, so `titulo` finds `Título`. */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

/** Filters the commands by title, keyword, group or description. The best matches go first. */
export function filterSlashCommands(
  commands: readonly NEditorSlashCommand[],
  query: string,
): NEditorSlashCommand[] {
  const q = plain(query.trim());
  if (!q) return [...commands];
  const rank = (command: NEditorSlashCommand): number => {
    const title = plain(command.title);
    const keywords = command.keywords.map(plain);
    if (title === q || keywords.includes(q)) return 0;
    if (title.startsWith(q)) return 1;
    if (keywords.some((keyword) => keyword.startsWith(q))) return 2;
    if (title.includes(q) || keywords.some((keyword) => keyword.includes(q))) return 3;
    if (plain(command.group).includes(q)) return 4;
    return plain(command.description).includes(q) ? 5 : -1;
  };
  return commands
    .map((command) => ({ command, rank: rank(command) }))
    .filter((item) => item.rank !== -1)
    .sort((a, b) => a.rank - b.rank)
    .map((item) => item.command);
}
