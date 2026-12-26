import type { AnyExtension, Editor, JSONContent } from '@tiptap/core';

/** Layout & interaction preset for `<n-editor>` and `<n-editor-root>`. */
export type NEditorMode = 'notion' | 'typora' | 'classic';

/** Built-in editorial color & typography themes (`'auto'` follows host `--n-*` tokens). */
export type NEditorTheme = 'auto' | 'neural' | 'paper' | 'sepia' | 'nord' | 'obsidian';

/** Reading line-length preset for the document canvas. */
export type NEditorWidth = 'narrow' | 'standard' | 'wide';

/** Semantic visual tone for `<n-editor>` Callout blocks (`:::info`, `:::tip`, etc.). */
export type NEditorCalloutTone = 'info' | 'tip' | 'warning' | 'danger';

/** Live document metrics computed reactively via Angular Signals. */
export interface NEditorStats {
  words: number;
  characters: number;
  readingTimeMinutes: number;
  headings: number;
}

/** Single heading node extracted for the Typora-style Outline sidebar. */
export interface NEditorHeadingItem {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
  pos: number;
}

/** Mentionable entity displayed in the `@` mention pop-over. */
export interface NEditorMentionItem {
  id: string;
  label: string;
  handle: string;
  role?: string;
  avatar?: string;
}

/** Active `@` Mention popover state managed by `<n-editor-root>`. */
export interface NEditorMentionState {
  open: boolean;
  query: string;
  from: number;
  to: number;
  top: number;
  left: number;
}

/** Active Notion-style left block drag/action handle (`+ ⋮⋮`) state. */
export interface NEditorBlockHandleState {
  visible: boolean;
  menuOpen: boolean;
  blockIndex: number;
  blockPos: number;
  blockSize: number;
  top: number;
  left: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

/** Async or sync hook invoked when a user drops or pastes an image file. */
export type NEditorImageUploadHandler = (file: File) => Promise<string> | string;

/** Built-in AI writing actions supported by `<n-editor-ai-panel>` and Bubble Menu. */
export type NEditorAiAction =
  | 'continue'
  | 'improve'
  | 'summarize'
  | 'translate'
  | 'explain'
  | 'custom';

/** Request payload passed to a consumer's `NEditorAiProvider`. */
export interface NEditorAiRequest {
  action: NEditorAiAction;
  prompt: string;
  selectionText?: string;
  documentContext: string;
  signal?: AbortSignal;
}

/** Provider-agnostic streaming AI generator (connect Gemini, OpenAI, Claude, or custom SSE). */
export type NEditorAiProvider = (request: NEditorAiRequest) => AsyncIterable<string>;

/** Live reactive state for the inline `/ai` & Bubble Menu streaming panel. */
export interface NEditorAiPanelState {
  open: boolean;
  top: number;
  left: number;
  selectionText: string;
  selectionFrom: number;
  selectionTo: number;
  prompt: string;
  streaming: boolean;
  output: string;
  error: string | null;
}

/** Structured payload for embedded `<n-chart>` blocks (`:::chart ... :::`). */
export interface NEditorChartBlockSpec {
  title: string;
  chartType: 'line' | 'bar' | 'area' | 'donut';
  labels: string[];
  values: number[];
  unit?: string;
}

/** Structured payload for embedded `<n-flow>` blocks (`:::flow ... :::`). */
export interface NEditorFlowBlockNode {
  id: string;
  label: string;
  kind: 'trigger' | 'llm' | 'tool' | 'output';
  meta?: string;
}

export interface NEditorFlowBlockEdge {
  from: string;
  to: string;
  label?: string;
}

export interface NEditorFlowBlockSpec {
  title: string;
  nodes: NEditorFlowBlockNode[];
  edges: NEditorFlowBlockEdge[];
}

/** Single reply inside an inline comment thread. */
export interface NEditorCommentReply {
  id: string;
  author: string;
  avatar: string;
  text: string;
  createdAt: string;
}

/** Inline comment thread anchored to a ProseMirror `comment` mark (`commentId`). */
export interface NEditorCommentThread {
  id: string;
  quote: string;
  author: string;
  avatar: string;
  text: string;
  createdAt: string;
  resolved: boolean;
  replies: NEditorCommentReply[];
}

/** Collaborator identity & presence metadata for real-time multiplayer rooms. */
export interface NEditorCollabUser {
  id: string;
  name: string;
  avatar: string;
  color: string;
}

export interface NEditorPeerPresence extends NEditorCollabUser {
  status: 'active' | 'idle';
  cursorLabel?: string;
  lastSeen: number;
}

export type NEditorCollabStatus = 'offline' | 'connecting' | 'synced';

/** Provider-agnostic real-time collaboration adapter (BroadcastChannel, Yjs/Hocuspocus, Liveblocks). */
export interface NEditorCollabAdapter {
  readonly roomId: string;
  readonly user: NEditorCollabUser;
  connect: (callbacks: {
    onRemoteMarkdown: (markdown: string, sender: NEditorCollabUser) => void;
    onPeersChange: (peers: NEditorPeerPresence[]) => void;
    onStatusChange: (status: NEditorCollabStatus) => void;
  }) => void;
  broadcastMarkdown: (markdown: string) => void;
  broadcastCursor?: (cursorLabel: string) => void;
  disconnect: () => void;
}

/** Block of the document that needs a library to be drawn. */
export type NEditorDrawnBlock = 'math' | 'mermaid' | 'chart' | 'flow';

/** Returns the HTML of a drawn block from its source, or nothing to show the source. */
export type NEditorExportBlockRenderer = (
  kind: NEditorDrawnBlock,
  source: string,
) => string | undefined;

/** Options of the HTML file and of the printed document. */
export interface NEditorExportHtmlOptions {
  title?: string;
  theme?: 'dark' | 'light';
  /** Language of the document, such as `en`. */
  lang?: string;
  /** Theme of the drawings, if it is not the one of the file. */
  drawnTheme?: 'dark' | 'light';
  /** Draws the formulas, diagrams and charts. Without it, the file has their source. */
  renderBlock?: NEditorExportBlockRenderer;
}

/** Reactive state for the built-in Find & Replace bar. */
export interface NEditorFindState {
  open: boolean;
  query: string;
  replacement: string;
  /** Whether `A` and `a` are different. */
  matchCase: boolean;
  /** Whether the match must not be part of a longer word. */
  wholeWord: boolean;
  matchCount: number;
  activeIndex: number;
}

/** Extensible command item shown in the Notion-style `/` Slash Menu. */
export interface NEditorSlashCommand {
  id: string;
  title: string;
  description: string;
  group: 'Basic blocks' | 'Lists & Tasks' | 'Rich blocks' | 'Media & Structure';
  keywords: readonly string[];
  shortcut?: string;
  icon: string;
  run: (editor: Editor) => void;
}

/** Active Slash Menu state managed by `<n-editor-root>`. */
export interface NEditorSlashState {
  open: boolean;
  query: string;
  from: number;
  to: number;
  top: number;
  left: number;
}

/** State of the field that edits a link. */
export interface NEditorLinkState {
  open: boolean;
  /** Address of the link under the cursor, or an empty text. */
  href: string;
  top: number;
  left: number;
}

/** Line that shows where a dragged block goes. */
export interface NEditorDropIndicator {
  top: number;
  left: number;
  width: number;
}

/** Image that could not be uploaded. */
export interface NEditorImageError {
  file: File;
  error: unknown;
}

/** Active floating Bubble Menu state managed by `<n-editor-root>`. */
export interface NEditorBubbleState {
  open: boolean;
  top: number;
  left: number;
}

/** Global configuration injected via `provideNeuralEditor()`. */
export interface NeuralEditorConfig {
  /** Default visual/interaction preset (`'notion'`, `'typora'`, or `'classic'`). */
  mode: NEditorMode;
  /** Default editorial theme (`'auto'`, `'neural'`, `'paper'`, `'sepia'`, `'nord'`, or `'obsidian'`). */
  theme: NEditorTheme;
  /** Default prose column width (`'narrow'`, `'standard'`, or `'wide'`). */
  contentWidth: NEditorWidth;
  /** Placeholder shown in empty paragraphs. If it is empty, the one of `NEditorMessages`. */
  placeholder: string;
  /** Enables Typora-style Focus Mode by default (dims inactive blocks). */
  focusMode: boolean;
  /** Enables Typora-style Typewriter Mode (keeps active line vertically centered). */
  typewriterMode: boolean;
  /** Enables the collapsible Typora-style Outline TOC panel by default. */
  showOutline: boolean;
  /** Enables the bottom status bar (word count, reading time, Source toggle). */
  showStatusBar: boolean;
  /** Enables Notion-style left block handles (`+ ⋮⋮`) for drag & quick block actions. */
  showBlockHandle: boolean;
  /** Default `@` mention directory (can be overridden per `<n-editor [mentions]="...">`). */
  mentions: readonly NEditorMentionItem[];
  /** Optional custom handler for image paste/drop uploads (defaults to local DataURL). */
  uploadImage?: NEditorImageUploadHandler;
  /** Optional provider-agnostic AsyncIterable<string> streaming AI backend for `/ai`. */
  aiProvider?: NEditorAiProvider;
  /** Optional real-time collaboration adapter (BroadcastChannel, Yjs, or custom WebSocket). */
  collabAdapter?: NEditorCollabAdapter;
  /** Additional Tiptap/ProseMirror extensions registered on every editor instance. */
  extensions: readonly AnyExtension[];
  /** Custom slash commands appended to (or overriding) the built-in catalog. */
  slashCommands: readonly NEditorSlashCommand[];
}

export type NEditorJsonDoc = JSONContent;
