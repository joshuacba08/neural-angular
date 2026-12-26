/** Title and description of a command of the `/` menu. */
export interface NEditorCommandText {
  title: string;
  description: string;
}

/** Texts of the editor. Change them with `provideNEditorMessages()`. */
export interface NEditorMessages {
  /** Name of the document for screen readers. */
  document: string;
  placeholder: string;

  toolbar: string;
  tableToolbar: string;
  selectionToolbar: string;
  heading: (level: number) => string;
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  inlineCode: string;
  highlight: string;
  link: string;
  bulletList: string;
  numberedList: string;
  taskList: string;
  callout: string;
  quote: string;
  codeBlock: string;
  table: string;
  image: string;
  divider: string;
  undo: string;
  redo: string;

  linkAddress: string;
  linkPlaceholder: string;
  applyLink: string;
  openLink: string;
  removeLink: string;
  invalidLink: string;

  tableTag: string;
  addRow: string;
  addColumn: string;
  deleteRow: string;
  deleteColumn: string;
  headerRow: string;
  deleteTable: string;

  insertBlock: string;
  insertBlockMenu: string;
  noBlocks: (query: string) => string;
  mention: string;
  mentionMenu: string;
  noMentions: (query: string) => string;
  /** Texts of the `/` commands by `id`. Commands that are left out keep their own. */
  commands: Readonly<Record<string, NEditorCommandText>>;
  /** Names of the groups of the `/` menu by `group`. */
  commandGroups: Readonly<Record<string, string>>;

  addBlockBelow: string;
  blockActions: string;
  moveUp: string;
  moveDown: string;
  duplicate: string;
  delete: string;

  findButton: string;
  findBar: string;
  find: string;
  replaceWith: string;
  matchCase: string;
  wholeWord: string;
  previousMatch: string;
  nextMatch: string;
  replace: string;
  replaceAll: string;
  closeFind: string;
  matches: (current: number, total: number) => string;

  outline: string;
  outlineEmpty: string;

  comments: string;
  addComment: string;
  commentText: string;
  comment: string;
  cancel: string;
  commentsEmpty: string;
  resolve: string;
  reopen: string;
  deleteComment: string;
  jumpToComment: string;
  reply: string;
  replyText: string;
  send: string;
  /** Name of the person who comments, when the collaboration adapter has no user. */
  you: string;

  aiTitle: string;
  askAi: string;
  aiPrompt: string;
  aiDefaultPrompt: string;
  aiRun: string;
  aiStop: string;
  aiWriting: string;
  aiReady: string;
  aiSample: string;
  aiError: string;
  aiImprove: string;
  aiSummarize: string;
  aiContinue: string;
  aiTranslate: string;
  aiExplain: string;
  aiInsert: string;
  aiReplace: string;
  aiDiscard: string;
  closeAi: string;

  synced: string;
  connecting: string;
  offline: string;
  collaborators: string;
  downloadMarkdown: string;
  downloadHtml: string;
  printPdf: string;
  untitled: string;

  statusBar: string;
  toggleOutline: string;
  focusMode: string;
  focusModeHint: string;
  typewriterMode: string;
  typewriterModeHint: string;
  width: (width: 'narrow' | 'standard' | 'wide') => string;
  widthHint: string;
  source: string;
  formatted: string;
  sourceHint: string;
  words: (count: number) => string;
  characters: (count: number) => string;
  readingTime: (minutes: number) => string;

  sourceEditor: string;
  sourceTitle: string;
  sourceDescription: string;

  toggleTitle: string;
  toggleSection: string;
  codeLanguage: string;
  plainText: string;
  copy: string;
  copied: string;
  copyFailed: string;
  edit: string;
  done: string;
  formula: string;
  editFormula: string;
  emptyFormula: string;
  diagram: string;
  editDiagram: string;
  emptyDiagram: string;
  loadingDiagram: string;
  diagramError: string;
  chart: string;
  chartType: (type: 'line' | 'bar' | 'area' | 'donut') => string;
  editChart: string;
  chartError: string;
  flow: string;
  editFlow: string;
  flowError: string;
  missingRenderer: (library: string) => string;
}

/** English texts. */
export const N_EDITOR_MESSAGES_EN: NEditorMessages = {
  document: 'Document',
  placeholder: 'Type "/ai" for AI, "/" for blocks, "@" to mention, or write Markdown…',

  toolbar: 'Text formatting',
  tableToolbar: 'Table',
  selectionToolbar: 'Selection formatting',
  heading: (level) => `Heading ${level}`,
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strikethrough',
  inlineCode: 'Inline code',
  highlight: 'Highlight',
  link: 'Link',
  bulletList: 'Bullet list',
  numberedList: 'Numbered list',
  taskList: 'Task list',
  callout: 'Callout',
  quote: 'Quote',
  codeBlock: 'Code block',
  table: 'Insert table',
  image: 'Insert image',
  divider: 'Divider',
  undo: 'Undo',
  redo: 'Redo',

  linkAddress: 'Link address',
  linkPlaceholder: 'Paste or type a link…',
  applyLink: 'Apply',
  openLink: 'Open link',
  removeLink: 'Remove link',
  invalidLink: 'This link is not valid.',

  tableTag: 'TABLE',
  addRow: 'Add row',
  addColumn: 'Add column',
  deleteRow: 'Delete row',
  deleteColumn: 'Delete column',
  headerRow: 'Header',
  deleteTable: 'Delete table',

  insertBlock: 'INSERT BLOCK',
  insertBlockMenu: 'Insert a block',
  noBlocks: (query) => `No blocks match "/${query}"`,
  mention: 'MENTION',
  mentionMenu: 'Mention someone',
  noMentions: (query) => `No matches for "@${query}"`,
  commands: {},
  commandGroups: {},

  addBlockBelow: 'Add block below',
  blockActions: 'Block actions',
  moveUp: 'Move up',
  moveDown: 'Move down',
  duplicate: 'Duplicate',
  delete: 'Delete',

  findButton: 'Find',
  findBar: 'Find and replace in the document',
  find: 'Find in document…',
  replaceWith: 'Replace with…',
  matchCase: 'Match case',
  wholeWord: 'Whole word',
  previousMatch: 'Previous match',
  nextMatch: 'Next match',
  replace: 'Replace',
  replaceAll: 'Replace all',
  closeFind: 'Close find',
  matches: (current, total) => (total ? `${current} of ${total}` : 'No results'),

  outline: 'Outline',
  outlineEmpty: 'Add headings (#, ##, ###) to see them here.',

  comments: 'Comments',
  addComment: 'Add comment',
  commentText: 'Comment',
  comment: 'Comment',
  cancel: 'Cancel',
  commentsEmpty: 'Select text and choose Add comment to start a thread.',
  resolve: 'Resolve',
  reopen: 'Reopen',
  deleteComment: 'Delete comment',
  jumpToComment: 'Go to the commented text',
  reply: 'Reply',
  replyText: 'Write a reply…',
  send: 'Send',
  you: 'You',

  aiTitle: 'AI assistant',
  askAi: 'Ask AI',
  aiPrompt: 'Ask AI to write, refine, translate, or explain…',
  aiDefaultPrompt: 'Continue writing clearly',
  aiRun: 'Run',
  aiStop: 'Stop',
  aiWriting: 'Writing…',
  aiReady: 'The text is ready.',
  aiSample: 'This is sample text. Set aiProvider to connect a model.',
  aiError: 'The AI could not answer. Try again.',
  aiImprove: 'Improve writing',
  aiSummarize: 'Summarize',
  aiContinue: 'Continue',
  aiTranslate: 'Translate',
  aiExplain: 'Explain',
  aiInsert: 'Insert below',
  aiReplace: 'Replace selection',
  aiDiscard: 'Discard',
  closeAi: 'Close AI assistant',

  synced: 'Live Sync',
  connecting: 'Connecting…',
  offline: 'Local',
  collaborators: 'People in this document',
  downloadMarkdown: 'Download Markdown',
  downloadHtml: 'Download HTML',
  printPdf: 'Print or save as PDF',
  untitled: 'Untitled document',

  statusBar: 'Editor view',
  toggleOutline: 'Outline',
  focusMode: 'Focus',
  focusModeHint: 'Dim the blocks around the active one',
  typewriterMode: 'Typewriter',
  typewriterModeHint: 'Keep the active line in the center',
  width: (width) => `Width: ${width}`,
  widthHint: 'Change the width of the text',
  source: 'Markdown Source',
  formatted: 'WYSIWYG',
  sourceHint: 'Switch between the document and its Markdown',
  words: (count) => `${count} ${count === 1 ? 'word' : 'words'}`,
  characters: (count) => `${count} chars`,
  readingTime: (minutes) => `${minutes} min read`,

  sourceEditor: 'Markdown source',
  sourceTitle: 'MARKDOWN SOURCE',
  sourceDescription: 'Switch back to see the document',

  toggleTitle: 'Toggle title…',
  toggleSection: 'Show or hide the section',
  codeLanguage: 'Code language',
  plainText: 'Plain text',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  edit: 'Edit',
  done: 'Done',
  formula: 'FORMULA',
  editFormula: 'LaTeX formula',
  emptyFormula: 'Empty formula',
  diagram: 'DIAGRAM',
  editDiagram: 'Mermaid diagram',
  emptyDiagram: 'Empty diagram',
  loadingDiagram: 'Drawing the diagram…',
  diagramError: 'The diagram has an error.',
  chart: 'CHART',
  chartType: (type) => `Type: ${type}`,
  editChart: 'Chart data (JSON)',
  chartError: 'The data of the chart is not valid.',
  flow: 'FLOW',
  editFlow: 'Flow data (JSON)',
  flowError: 'The data of the flow is not valid.',
  missingRenderer: (library) => `Install ${library} to see this block.`,
};
