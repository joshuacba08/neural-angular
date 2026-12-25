import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import { type AnyExtension, Editor } from '@tiptap/core';

import { createDemoNeuralAiProvider } from '../ai/ai-providers.js';
import {
  exportEditorHtml,
  exportEditorMarkdown,
  printEditorPdf,
} from '../export/exporters.js';
import {
  createNeuralEditorExtensions,
  DEFAULT_NEURAL_SLASH_COMMANDS,
  deleteTopLevelBlock,
  duplicateTopLevelBlock,
  filterMentions,
  filterSlashCommands,
  findEditorMatches,
  handleEditorImageFiles,
  insertParagraphAfterBlock,
  jumpToCommentMark,
  moveTopLevelBlock,
  removeCommentMarkById,
  replaceAllEditorMatches,
  replaceEditorMatch,
  resolveTopLevelBlockAtY,
  selectEditorMatch,
} from '../extensions/index.js';
import {
  computeEditorStats,
  extractMarkdownHeadings,
  jsonDocToMarkdown,
  markdownToHtml,
} from '../markdown/markdown-codec.js';
import { NEURAL_EDITOR_CONFIG } from '../provide-editor.js';
import type {
  NEditorAiAction,
  NEditorAiPanelState,
  NEditorAiProvider,
  NEditorBlockHandleState,
  NEditorBubbleState,
  NEditorCollabAdapter,
  NEditorCollabStatus,
  NEditorCommentThread,
  NEditorFindState,
  NEditorHeadingItem,
  NEditorImageUploadHandler,
  NEditorJsonDoc,
  NEditorMentionItem,
  NEditorMentionState,
  NEditorMode,
  NEditorPeerPresence,
  NEditorSlashCommand,
  NEditorSlashState,
  NEditorStats,
  NEditorTheme,
  NEditorWidth,
} from '../types.js';

const CLOSED_SLASH: NEditorSlashState = {
  open: false,
  query: '',
  from: 0,
  to: 0,
  top: 0,
  left: 0,
};

const CLOSED_MENTION: NEditorMentionState = {
  open: false,
  query: '',
  from: 0,
  to: 0,
  top: 0,
  left: 0,
};

const CLOSED_BUBBLE: NEditorBubbleState = {
  open: false,
  top: 0,
  left: 0,
};

const CLOSED_AI_PANEL: NEditorAiPanelState = {
  open: false,
  top: 0,
  left: 0,
  selectionText: '',
  selectionFrom: 0,
  selectionTo: 0,
  prompt: '',
  streaming: false,
  output: '',
  error: null,
};

const HIDDEN_HANDLE: NEditorBlockHandleState = {
  visible: false,
  menuOpen: false,
  blockIndex: -1,
  blockPos: 0,
  blockSize: 0,
  top: 0,
  left: 8,
  canMoveUp: false,
  canMoveDown: false,
};

const CLOSED_FIND: NEditorFindState = {
  open: false,
  query: '',
  replacement: '',
  matchCount: 0,
  activeIndex: 0,
};

/**
 * Stateful Signal root for composing Neural Editor parts (`<n-editor-toolbar>`,
 * `<n-editor-outline>`, `<n-editor-content>`, `<n-editor-block-handle>`,
 * `<n-editor-bubble-menu>`, `<n-editor-slash-menu>`, `<n-editor-mention-menu>`,
 * and `<n-editor-status-bar>`).
 *
 * Powered by Tiptap v3 (ProseMirror), SSR-safe via `afterNextRender`, and styled via `--n-*` tokens.
 */
@Component({
  selector: 'n-editor-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-root',
    '[class.n-ed-root--focus]': 'focusMode()',
    '[class.n-ed-root--typewriter]': 'typewriterMode()',
    '[class.n-ed-root--source]': 'sourceMode()',
    '[attr.data-editor-mode]': 'mode()',
    '[attr.data-editor-theme]': 'theme()',
    '[attr.data-editor-width]': 'contentWidth()',
  },
  template: `<ng-content />`,
})
export class NEditorRoot {
  private readonly globalConfig = inject(NEURAL_EDITOR_CONFIG);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** Two-way bound Markdown source (Typora-first single source of truth). */
  readonly markdown = model<string>('');
  /** Visual & interaction preset (`'notion'`, `'typora'`, or `'classic'`). */
  readonly mode = model<NEditorMode>(this.globalConfig.mode);
  /** Editorial color & typography theme (`'auto'`, `'neural'`, `'paper'`, `'sepia'`, `'nord'`, `'obsidian'`). */
  readonly theme = model<NEditorTheme>(this.globalConfig.theme);
  /** Prose reading width (`'narrow'`, `'standard'`, `'wide'`). */
  readonly contentWidth = model<NEditorWidth>(this.globalConfig.contentWidth);
  /** Toggles between live WYSIWYG and raw Markdown source editing. */
  readonly sourceMode = model<boolean>(false);
  /** Typora-style Focus Mode: softens inactive blocks around the active paragraph. */
  readonly focusMode = model<boolean>(this.globalConfig.focusMode);
  /** Typora-style Typewriter Mode: keeps the active line vertically centered while writing. */
  readonly typewriterMode = model<boolean>(this.globalConfig.typewriterMode);
  /** Controls visibility of the collapsible Typora Outline panel. */
  readonly showOutline = model<boolean>(this.globalConfig.showOutline);

  /** Placeholder shown when the active block is empty. */
  readonly placeholder = input<string>(this.globalConfig.placeholder);
  /** Disables editing when true. */
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Enables Notion-style left block drag/action handles (`+ ⋮⋮`). */
  readonly showBlockHandle = input<boolean>(this.globalConfig.showBlockHandle);
  /** Mentionable directory for `@` inline autocomplete. */
  readonly mentions = input<readonly NEditorMentionItem[]>(this.globalConfig.mentions);
  /** Optional custom async upload hook for pasted/dropped images. */
  readonly uploadImage = input<NEditorImageUploadHandler | undefined>(this.globalConfig.uploadImage);
  /** Provider-agnostic streaming AI generator for `/ai` and Bubble Menu actions. */
  readonly aiProvider = input<NEditorAiProvider | undefined>(this.globalConfig.aiProvider);
  /** Optional real-time collaboration adapter (BroadcastChannel, Yjs, or WebSocket). */
  readonly collabAdapter = input<NEditorCollabAdapter | undefined>(this.globalConfig.collabAdapter);
  /** Two-way bound inline comment threads. */
  readonly comments = model<NEditorCommentThread[]>([]);
  /** Controls visibility of the inline Comments sidebar. */
  readonly showComments = model<boolean>(false);
  /** Extra Tiptap/ProseMirror extensions merged after the built-in kit. */
  readonly extensions = input<readonly AnyExtension[]>([]);
  /** Custom slash commands merged with the built-in Notion command catalog. */
  readonly slashCommands = input<readonly NEditorSlashCommand[]>([]);

  /** Emits the serialized ProseMirror JSON document on every content update. */
  readonly jsonChange = output<NEditorJsonDoc>();
  /** Emits sanitized HTML output on every content update. */
  readonly htmlChange = output<string>();
  /** Emits when the underlying Tiptap `Editor` instance is ready in the browser. */
  readonly editorReady = output<Editor>();

  /** Reactive reference to the live browser Tiptap `Editor` (null on SSR). */
  readonly editor = signal<Editor | null>(null);
  /** Increments on every ProseMirror transaction so toolbar/bubble active marks stay reactive. */
  readonly txTick = signal(0);
  /** Active Notion-style `/` Slash Menu state. */
  readonly slashState = signal<NEditorSlashState>(CLOSED_SLASH);
  /** Highlighted row index inside the `/` Slash Menu. */
  readonly slashSelectedIndex = signal(0);
  /** Active `@` Mention popover state. */
  readonly mentionState = signal<NEditorMentionState>(CLOSED_MENTION);
  /** Highlighted row index inside the `@` Mention popover. */
  readonly mentionSelectedIndex = signal(0);
  /** Active Notion-style floating Bubble Menu state. */
  readonly bubbleState = signal<NEditorBubbleState>(CLOSED_BUBBLE);
  /** Active Notion-style left block drag/action handle state. */
  readonly blockHandleState = signal<NEditorBlockHandleState>(HIDDEN_HANDLE);
  /** Active Phase 3 inline `/ai` & Bubble Menu streaming assistant state. */
  readonly aiPanelState = signal<NEditorAiPanelState>(CLOSED_AI_PANEL);
  /** Connected collaborators from the active `collabAdapter`. */
  readonly peers = signal<NEditorPeerPresence[]>([]);
  /** Current real-time collaboration sync status. */
  readonly collabStatus = signal<NEditorCollabStatus>('offline');
  /** Active inline comment composer state. */
  readonly commentComposerOpen = signal(false);
  readonly commentDraftQuote = signal('');
  /** Built-in Find & Replace bar state. */
  readonly findState = signal<NEditorFindState>(CLOSED_FIND);

  readonly openCommentsCount = computed(
    () => this.comments().filter((t) => !t.resolved).length,
  );

  private commentSelectionFrom = 0;
  private commentSelectionTo = 0;
  private commentCounter = 0;

  private readonly mountEl = signal<HTMLElement | null>(null);
  private readonly browserReady = signal(false);
  private suppressExternalSync = false;
  private draggingBlockIndex: number | null = null;
  private handleHeld = false;
  private aiAbort: AbortController | null = null;

  readonly allSlashCommands = computed<readonly NEditorSlashCommand[]>(() => [
    ...DEFAULT_NEURAL_SLASH_COMMANDS,
    ...this.globalConfig.slashCommands,
    ...this.slashCommands(),
  ]);

  readonly filteredSlashCommands = computed<NEditorSlashCommand[]>(() =>
    filterSlashCommands(this.allSlashCommands(), this.slashState().query),
  );

  readonly filteredMentions = computed<NEditorMentionItem[]>(() =>
    filterMentions(this.mentions(), this.mentionState().query),
  );

  readonly headings = computed<NEditorHeadingItem[]>(() => {
    this.txTick();
    const ed = this.editor();
    if (!ed) {
      return extractMarkdownHeadings(this.markdown());
    }
    const items: NEditorHeadingItem[] = [];
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading') {
        const level = Math.min(4, Math.max(1, Number(node.attrs['level'] ?? 1))) as 1 | 2 | 3 | 4;
        const text = node.textContent.trim();
        if (text) {
          items.push({ id: `h-${pos}`, level, text, pos });
        }
      }
    });
    return items;
  });

  readonly stats = computed<NEditorStats>(() => {
    this.txTick();
    const ed = this.editor();
    const headingCount = this.headings().length;
    if (!ed) {
      return computeEditorStats(this.markdown(), headingCount);
    }
    return computeEditorStats(ed.getText(), headingCount);
  });

  /** Rendered HTML snapshot safe for SSR initial paint before browser hydration. */
  readonly ssrHtml = computed<string>(() => markdownToHtml(this.markdown()));

  constructor() {
    afterNextRender(() => {
      this.browserReady.set(true);
    });

    // Mount Tiptap Editor ONCE per host element (untracked initial markdown/readOnly so typing never remounts!)
    effect((onCleanup) => {
      if (!this.browserReady() || !isPlatformBrowser(this.platformId)) return;
      const el = this.mountEl();
      if (!el) return;

      const initial = untracked(() => ({
        placeholder: this.placeholder(),
        extraExtensions: [...this.globalConfig.extensions, ...this.extensions()],
        readOnly: this.readOnly(),
        markdown: this.markdown(),
      }));

      const mergedExtensions = createNeuralEditorExtensions({
        placeholder: initial.placeholder,
        extraExtensions: initial.extraExtensions,
      });

      const instance = new Editor({
        element: el,
        editable: !initial.readOnly,
        extensions: mergedExtensions,
        content: markdownToHtml(initial.markdown),
        editorProps: {
          attributes: {
            class: 'n-ed-prosemirror',
            spellcheck: 'true',
          },
          handleKeyDown: (_view, event) => this.handleEditorKeyDown(event),
          handlePaste: (_view, event) => {
            const files = Array.from(event.clipboardData?.files ?? []);
            const hasImages = files.some((f) => f.type.startsWith('image/'));
            if (!hasImages) return false;
            event.preventDefault();
            void handleEditorImageFiles(instance, files, this.uploadImage());
            return true;
          },
          handleDrop: (view, event) => {
            // 1. Internal Notion block drag reorder
            const blockRaw = event.dataTransfer?.getData('application/x-neural-editor-block');
            if (blockRaw !== undefined && blockRaw !== '') {
              event.preventDefault();
              const fromIdx = Number(blockRaw);
              const target = resolveTopLevelBlockAtY(instance, event.clientY);
              if (target && !Number.isNaN(fromIdx)) {
                moveTopLevelBlock(instance, fromIdx, target.index);
              }
              this.endBlockDrag();
              return true;
            }
            // 2. Dropped image files
            const files = Array.from(event.dataTransfer?.files ?? []);
            const hasImages = files.some((f) => f.type.startsWith('image/'));
            if (!hasImages) return false;
            event.preventDefault();
            const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
            void handleEditorImageFiles(instance, files, this.uploadImage(), coords?.pos);
            return true;
          },
        },
        onUpdate: ({ editor: ed }) => {
          this.txTick.update((n) => n + 1);
          const json = ed.getJSON();
          const nextMd = jsonDocToMarkdown(json);
          this.suppressExternalSync = true;
          this.markdown.set(nextMd);
          this.suppressExternalSync = false;
          this.collabAdapter()?.broadcastMarkdown(nextMd);
          this.jsonChange.emit(json);
          this.htmlChange.emit(ed.getHTML());
          this.updateOverlays(ed);
        },
        onSelectionUpdate: ({ editor: ed }) => {
          this.txTick.update((n) => n + 1);
          this.updateOverlays(ed);
          if (this.typewriterMode()) {
            this.centerActiveLine(ed);
          }
        },
        onBlur: () => {
          const view = this.doc.defaultView;
          view?.setTimeout(() => {
            const active = this.doc.activeElement;
            if (!active || !this.hostRef.nativeElement.contains(active)) {
              this.closeOverlays();
            }
          }, 120);
        },
      });

      const onPointerMove = (event: MouseEvent) => this.updateBlockHandleFromPointer(instance, event);
      const onPointerLeave = () => {
        if (!this.handleHeld && !this.blockHandleState().menuOpen && this.draggingBlockIndex === null) {
          this.blockHandleState.set(HIDDEN_HANDLE);
        }
      };
      const onDragOver = (event: DragEvent) => {
        if (this.draggingBlockIndex !== null) {
          event.preventDefault();
        }
      };

      el.addEventListener('mousemove', onPointerMove);
      this.hostRef.nativeElement.addEventListener('mouseleave', onPointerLeave);
      el.addEventListener('dragover', onDragOver);

      this.editor.set(instance);
      this.txTick.update((n) => n + 1);
      this.editorReady.emit(instance);

      onCleanup(() => {
        el.removeEventListener('mousemove', onPointerMove);
        this.hostRef.nativeElement.removeEventListener('mouseleave', onPointerLeave);
        el.removeEventListener('dragover', onDragOver);
        instance.destroy();
        if (this.editor() === instance) {
          this.editor.set(null);
        }
      });
    });

    // Sync editable state dynamically
    effect(() => {
      const ed = this.editor();
      if (ed) {
        ed.setEditable(!this.readOnly());
      }
    });

    // Sync external markdown updates (e.g., from Markdown Source textarea or parent signal)
    effect(() => {
      const nextMd = this.markdown();
      const ed = this.editor();
      if (!ed || this.suppressExternalSync || this.sourceMode()) return;
      const currentMd = jsonDocToMarkdown(ed.getJSON());
      if (nextMd.trim() !== currentMd.trim()) {
        ed.commands.setContent(markdownToHtml(nextMd), { emitUpdate: false });
        this.txTick.update((n) => n + 1);
      }
    });

    // Connect optional real-time collaboration adapter in the browser
    effect((onCleanup) => {
      if (!this.browserReady() || !isPlatformBrowser(this.platformId)) return;
      const adapter = this.collabAdapter();
      if (!adapter) {
        this.collabStatus.set('offline');
        this.peers.set([]);
        return;
      }

      adapter.connect({
        onRemoteMarkdown: (remoteMd) => {
          const ed = this.editor();
          if (!ed || this.sourceMode()) return;
          if (remoteMd.trim() !== this.markdown().trim()) {
            this.suppressExternalSync = true;
            this.markdown.set(remoteMd);
            ed.commands.setContent(markdownToHtml(remoteMd), { emitUpdate: false });
            this.suppressExternalSync = false;
            this.txTick.update((n) => n + 1);
          }
        },
        onPeersChange: (list) => this.peers.set(list),
        onStatusChange: (status) => this.collabStatus.set(status),
      });

      onCleanup(() => {
        adapter.disconnect();
      });
    });

    this.destroyRef.onDestroy(() => {
      this.stopAiStream();
      this.closeOverlays();
    });
  }

  /** @internal Called by `<n-editor-content>` to attach ProseMirror. */
  registerContentHost(el: HTMLElement | null): void {
    this.mountEl.set(el);
  }

  /** Switches between WYSIWYG and raw Markdown Source while keeping both in sync. */
  toggleSourceMode(next?: boolean): void {
    const target = next ?? !this.sourceMode();
    const ed = this.editor();
    if (!target && ed) {
      ed.commands.setContent(markdownToHtml(this.markdown()), { emitUpdate: false });
      this.txTick.update((n) => n + 1);
    } else if (target && ed) {
      this.suppressExternalSync = true;
      this.markdown.set(jsonDocToMarkdown(ed.getJSON()));
      this.suppressExternalSync = false;
      this.closeOverlays();
      this.blockHandleState.set(HIDDEN_HANDLE);
    }
    this.sourceMode.set(target);
  }

  /** Updates Markdown from the raw Source textarea. */
  updateSourceMarkdown(value: string): void {
    this.markdown.set(value);
  }

  /** Executes a slash command, removing the typed `/query` trigger first. */
  runSlashCommand(cmd: NEditorSlashCommand): void {
    const ed = this.editor();
    const slash = this.slashState();
    if (!ed) return;
    if (slash.open && slash.to >= slash.from) {
      ed.chain().focus().deleteRange({ from: slash.from, to: slash.to }).run();
    }
    this.slashState.set(CLOSED_SLASH);
    this.slashSelectedIndex.set(0);
    if (cmd.id === 'ai-assist') {
      this.openAiPanel();
      return;
    }
    cmd.run(ed);
    this.txTick.update((n) => n + 1);
  }

  /** Opens the inline AI streaming assistant anchored to the current selection or cursor. */
  openAiPanel(): void {
    const ed = this.editor();
    if (!ed || this.sourceMode() || this.readOnly()) return;
    this.stopAiStream();
    this.slashState.set(CLOSED_SLASH);
    this.mentionState.set(CLOSED_MENTION);
    this.bubbleState.set(CLOSED_BUBBLE);

    const { from, to } = ed.state.selection;
    const selectionText = from !== to ? ed.state.doc.textBetween(from, to, ' ') : '';
    const hostRect = this.hostRef.nativeElement.getBoundingClientRect();
    let top = 72;
    let left = Math.max(16, (hostRect.width - 420) / 2);
    try {
      const coords = ed.view.coordsAtPos(to);
      const belowTop = coords.bottom - hostRect.top + 10;
      const flipsUp = belowTop + 260 > hostRect.height && coords.top - hostRect.top > 260;
      top = flipsUp ? Math.max(12, coords.top - hostRect.top - 250) : Math.max(12, belowTop);
      left = Math.max(16, Math.min(coords.left - hostRect.left, Math.max(16, hostRect.width - 440)));
    } catch {
      // fallback center placement
    }

    this.aiPanelState.set({
      open: true,
      top,
      left,
      selectionText,
      selectionFrom: from,
      selectionTo: to,
      prompt: '',
      streaming: false,
      output: '',
      error: null,
    });
  }

  setAiPrompt(prompt: string): void {
    this.aiPanelState.update((s) => ({ ...s, prompt }));
  }

  stopAiStream(): void {
    this.aiAbort?.abort();
    this.aiAbort = null;
    this.aiPanelState.update((s) => (s.streaming ? { ...s, streaming: false } : s));
  }

  closeAiPanel(): void {
    this.stopAiStream();
    this.aiPanelState.set(CLOSED_AI_PANEL);
  }

  /** Streams tokens from the configured `NEditorAiProvider` (or demo simulator) into the AI preview panel. */
  async runAiAction(action: NEditorAiAction, customPrompt?: string): Promise<void> {
    const ed = this.editor();
    const state = this.aiPanelState();
    if (!ed) return;

    this.stopAiStream();
    const abort = new AbortController();
    this.aiAbort = abort;

    const provider = this.aiProvider() ?? createDemoNeuralAiProvider();
    const prompt = customPrompt ?? state.prompt;

    this.aiPanelState.update((s) => ({
      ...s,
      prompt,
      streaming: true,
      output: '',
      error: null,
    }));

    try {
      const stream = provider({
        action,
        prompt,
        selectionText: state.selectionText || undefined,
        documentContext: ed.getText().slice(0, 4000),
        signal: abort.signal,
      });

      for await (const chunk of stream) {
        if (abort.signal.aborted) break;
        this.aiPanelState.update((s) => ({ ...s, output: s.output + chunk }));
      }
    } catch (err) {
      if (!abort.signal.aborted) {
        const message = err instanceof Error ? err.message : 'Unable to stream AI response';
        this.aiPanelState.update((s) => ({ ...s, error: message }));
      }
    } finally {
      if (this.aiAbort === abort) {
        this.aiAbort = null;
      }
      this.aiPanelState.update((s) => ({ ...s, streaming: false }));
    }
  }

  /** Commits the streamed Markdown draft into the ProseMirror document as an undo-safe transaction. */
  commitAiOutput(strategy: 'insert' | 'replace'): void {
    const ed = this.editor();
    const state = this.aiPanelState();
    const md = state.output.trim();
    if (!ed || !md) return;

    const html = markdownToHtml(md);
    if (strategy === 'replace' && state.selectionTo > state.selectionFrom) {
      ed.chain()
        .focus()
        .deleteRange({ from: state.selectionFrom, to: state.selectionTo })
        .insertContentAt(state.selectionFrom, html)
        .run();
    } else {
      const targetPos = Math.min(state.selectionTo, ed.state.doc.content.size);
      ed.chain().focus().insertContentAt(targetPos, html).run();
    }

    this.closeAiPanel();
    this.txTick.update((n) => n + 1);
  }

  /** Opens the inline comment composer for the currently selected text passage. */
  openCommentComposer(): void {
    const ed = this.editor();
    if (!ed) return;
    const { from, to } = ed.state.selection;
    if (to <= from) return;
    const quote = ed.state.doc.textBetween(from, to, ' ').trim();
    if (!quote) return;
    this.commentSelectionFrom = from;
    this.commentSelectionTo = to;
    this.commentDraftQuote.set(quote.length > 96 ? `${quote.slice(0, 93)}…` : quote);
    this.commentComposerOpen.set(true);
    this.showComments.set(true);
    this.bubbleState.set(CLOSED_BUBBLE);
  }

  cancelCommentComposer(): void {
    this.commentComposerOpen.set(false);
    this.commentDraftQuote.set('');
  }

  submitComment(text: string, author = 'You', avatar = 'YO'): void {
    const ed = this.editor();
    const id = `c-${++this.commentCounter}`;
    if (ed && this.commentSelectionTo > this.commentSelectionFrom) {
      ed.chain()
        .focus()
        .setTextSelection({ from: this.commentSelectionFrom, to: this.commentSelectionTo })
        .setComment(id)
        .run();
    }
    const thread: NEditorCommentThread = {
      id,
      quote: this.commentDraftQuote(),
      author,
      avatar,
      text,
      createdAt: new Date().toISOString(),
      resolved: false,
      replies: [],
    };
    this.comments.update((list) => [thread, ...list]);
    this.cancelCommentComposer();
  }

  toggleResolveComment(id: string): void {
    this.comments.update((list) =>
      list.map((t) => (t.id === id ? { ...t, resolved: !t.resolved } : t)),
    );
  }

  deleteComment(id: string): void {
    const ed = this.editor();
    if (ed) removeCommentMarkById(ed, id);
    this.comments.update((list) => list.filter((t) => t.id !== id));
  }

  replyToComment(threadId: string, text: string, author = 'You', avatar = 'YO'): void {
    const reply = {
      id: `r-${++this.commentCounter}`,
      author,
      avatar,
      text,
      createdAt: new Date().toISOString(),
    };
    this.comments.update((list) =>
      list.map((t) => (t.id === threadId ? { ...t, replies: [...t.replies, reply] } : t)),
    );
  }

  jumpToComment(id: string): void {
    const ed = this.editor();
    if (!ed || this.sourceMode()) return;
    jumpToCommentMark(ed, id);
  }

  cycleContentWidth(): void {
    const order: readonly NEditorWidth[] = ['narrow', 'standard', 'wide'];
    const idx = order.indexOf(this.contentWidth());
    this.contentWidth.set(order[(idx + 1) % order.length]);
  }

  toggleFindBar(force?: boolean): void {
    const nextOpen = force ?? !this.findState().open;
    if (!nextOpen) {
      this.closeFindBar();
      return;
    }
    this.findState.update((s) => ({ ...s, open: true }));
    this.refreshFindMatches(false);
  }

  closeFindBar(): void {
    this.findState.set(CLOSED_FIND);
  }

  setFindQuery(query: string): void {
    this.findState.update((s) => ({ ...s, query, activeIndex: 0 }));
    this.refreshFindMatches(true);
  }

  setFindReplacement(replacement: string): void {
    this.findState.update((s) => ({ ...s, replacement }));
  }

  stepFindMatch(delta: -1 | 1): void {
    const ed = this.editor();
    const s = this.findState();
    if (!ed || !s.query.trim()) return;
    const matches = findEditorMatches(ed, s.query);
    if (matches.length === 0) {
      this.findState.update((cur) => ({ ...cur, matchCount: 0, activeIndex: 0 }));
      return;
    }
    const nextIdx = (s.activeIndex + delta + matches.length) % matches.length;
    this.findState.update((cur) => ({ ...cur, matchCount: matches.length, activeIndex: nextIdx }));
    selectEditorMatch(ed, matches[nextIdx]);
  }

  replaceCurrentMatch(): void {
    const ed = this.editor();
    const s = this.findState();
    if (!ed || !s.query.trim()) return;
    const matches = findEditorMatches(ed, s.query);
    const target = matches[s.activeIndex] ?? matches[0];
    if (!target) return;
    replaceEditorMatch(ed, target, s.replacement);
    this.refreshFindMatches(true);
  }

  replaceAllMatches(): void {
    const ed = this.editor();
    const s = this.findState();
    if (!ed || !s.query.trim()) return;
    replaceAllEditorMatches(ed, s.query, s.replacement);
    this.refreshFindMatches(false);
  }

  private refreshFindMatches(jump: boolean): void {
    const ed = this.editor();
    const s = this.findState();
    if (!ed || !s.query.trim()) {
      this.findState.update((cur) => ({ ...cur, matchCount: 0, activeIndex: 0 }));
      return;
    }
    const matches = findEditorMatches(ed, s.query);
    const activeIndex = matches.length > 0 ? Math.min(s.activeIndex, matches.length - 1) : 0;
    this.findState.update((cur) => ({ ...cur, matchCount: matches.length, activeIndex }));
    if (jump && matches[activeIndex]) {
      selectEditorMatch(ed, matches[activeIndex]);
    }
  }

  private centerActiveLine(ed: Editor): void {
    try {
      const domNode = ed.view.domAtPos(ed.state.selection.from).node;
      const el =
        domNode.nodeType === 1 ? (domNode as HTMLElement) : domNode.parentElement;
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch {
      // ignore transient layout errors
    }
  }

  /** Exports the document as clean Markdown (`.md`). */
  exportMarkdown(filename = 'neural-document.md'): void {
    exportEditorMarkdown(this.doc, this.markdown(), filename);
  }

  /** Exports the document as a self-contained styled HTML file (`.html`). */
  exportHtml(filename = 'neural-document.html'): void {
    const isLight =
      this.doc.documentElement?.getAttribute('data-site-theme') === 'light' ||
      this.doc.documentElement?.getAttribute('data-n-theme') === 'light';
    exportEditorHtml(this.doc, this.markdown(), filename, {
      title: this.headings()[0]?.text ?? 'Neural Editor Document',
      theme: isLight ? 'light' : 'dark',
    });
  }

  /** Opens a clean print-ready view for 1-click PDF export. */
  printPdf(): void {
    printEditorPdf(this.doc, this.markdown(), {
      title: this.headings()[0]?.text ?? 'Neural Editor Document',
    });
  }

  /** Inserts a selected `@mention` chip, removing the typed `@query` trigger first. */
  runMentionInsert(item: NEditorMentionItem): void {
    const ed = this.editor();
    const mention = this.mentionState();
    if (!ed) return;
    if (mention.open && mention.to >= mention.from) {
      ed.chain().focus().deleteRange({ from: mention.from, to: mention.to }).run();
    }
    ed.chain().focus().insertMention(item).run();
    this.mentionState.set(CLOSED_MENTION);
    this.mentionSelectedIndex.set(0);
    this.txTick.update((n) => n + 1);
  }

  /** Smoothly scrolls and moves the cursor to a heading from `<n-editor-outline>`. */
  jumpToHeading(heading: NEditorHeadingItem): void {
    const ed = this.editor();
    if (!ed || this.sourceMode()) return;
    ed.chain().focus().setTextSelection(heading.pos + 1).scrollIntoView().run();
  }

  /** Checks whether a Tiptap mark or node is active (reactive via `txTick`). */
  isActive(name: string, attrs?: Record<string, unknown>): boolean {
    this.txTick();
    return this.editor()?.isActive(name, attrs) ?? false;
  }

  holdBlockHandle(held: boolean): void {
    this.handleHeld = held;
  }

  startBlockDrag(blockIndex: number): void {
    this.draggingBlockIndex = blockIndex;
    this.blockHandleState.update((s) => ({ ...s, menuOpen: false }));
  }

  endBlockDrag(): void {
    this.draggingBlockIndex = null;
  }

  toggleBlockHandleMenu(): void {
    this.blockHandleState.update((s) => ({ ...s, menuOpen: !s.menuOpen }));
  }

  insertBlockBelow(blockIndex: number): void {
    const ed = this.editor();
    if (!ed) return;
    this.blockHandleState.update((s) => ({ ...s, menuOpen: false }));
    insertParagraphAfterBlock(ed, blockIndex, true);
    this.updateOverlays(ed);
  }

  moveActiveBlock(delta: -1 | 1): void {
    const ed = this.editor();
    const s = this.blockHandleState();
    if (!ed || s.blockIndex < 0) return;
    const nextIdx = s.blockIndex + delta;
    if (moveTopLevelBlock(ed, s.blockIndex, nextIdx)) {
      this.blockHandleState.set(HIDDEN_HANDLE);
    }
  }

  duplicateActiveBlock(): void {
    const ed = this.editor();
    const s = this.blockHandleState();
    if (!ed || s.blockIndex < 0) return;
    duplicateTopLevelBlock(ed, s.blockIndex);
    this.blockHandleState.set(HIDDEN_HANDLE);
  }

  deleteActiveBlock(): void {
    const ed = this.editor();
    const s = this.blockHandleState();
    if (!ed || s.blockIndex < 0) return;
    deleteTopLevelBlock(ed, s.blockIndex);
    this.blockHandleState.set(HIDDEN_HANDLE);
  }

  closeOverlays(): void {
    this.slashState.set(CLOSED_SLASH);
    this.mentionState.set(CLOSED_MENTION);
    this.bubbleState.set(CLOSED_BUBBLE);
    this.blockHandleState.update((s) => (s.menuOpen ? { ...s, menuOpen: false } : s));
  }

  private updateBlockHandleFromPointer(ed: Editor, event: MouseEvent): void {
    if (!this.showBlockHandle() || this.sourceMode() || this.readOnly()) return;
    if (this.blockHandleState().menuOpen) return;
    const info = resolveTopLevelBlockAtY(ed, event.clientY);
    if (!info) return;
    const hostRect = this.hostRef.nativeElement.getBoundingClientRect();
    const proseRect = ed.view.dom.getBoundingClientRect();
    const top = Math.max(8, info.rect.top - hostRect.top + 3);
    const left = Math.max(8, proseRect.left - hostRect.left - 44);
    this.blockHandleState.set({
      visible: true,
      menuOpen: false,
      blockIndex: info.index,
      blockPos: info.pos,
      blockSize: info.size,
      top,
      left,
      canMoveUp: info.index > 0,
      canMoveDown: info.index < info.childCount - 1,
    });
  }

  private handleEditorKeyDown(event: KeyboardEvent): boolean {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey) {
      const k = event.key.toLowerCase();
      if (k === 'm') {
        event.preventDefault();
        this.toggleSourceMode();
        return true;
      }
      if (k === 'h') {
        event.preventDefault();
        this.toggleFindBar(true);
        return true;
      }
      if (k === 'f') {
        event.preventDefault();
        this.focusMode.set(!this.focusMode());
        return true;
      }
    }

    const slash = this.slashState();
    if (slash.open) {
      const items = this.filteredSlashCommands();
      if (event.key === 'Escape') {
        this.slashState.set(CLOSED_SLASH);
        return true;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (items.length > 0) this.slashSelectedIndex.update((i) => (i + 1) % items.length);
        return true;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (items.length > 0) {
          this.slashSelectedIndex.update((i) => (i - 1 + items.length) % items.length);
        }
        return true;
      }
      if (event.key === 'Enter' && items.length > 0) {
        event.preventDefault();
        const target = items[this.slashSelectedIndex()] ?? items[0];
        if (target) this.runSlashCommand(target);
        return true;
      }
      return false;
    }

    const mention = this.mentionState();
    if (mention.open) {
      const items = this.filteredMentions();
      if (event.key === 'Escape') {
        this.mentionState.set(CLOSED_MENTION);
        return true;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (items.length > 0) this.mentionSelectedIndex.update((i) => (i + 1) % items.length);
        return true;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (items.length > 0) {
          this.mentionSelectedIndex.update((i) => (i - 1 + items.length) % items.length);
        }
        return true;
      }
      if (event.key === 'Enter' && items.length > 0) {
        event.preventDefault();
        const target = items[this.mentionSelectedIndex()] ?? items[0];
        if (target) this.runMentionInsert(target);
        return true;
      }
    }

    return false;
  }

  private updateOverlays(ed: Editor): void {
    if (this.sourceMode() || this.readOnly()) {
      this.closeOverlays();
      return;
    }

    const hostRect = this.hostRef.nativeElement.getBoundingClientRect();
    const { selection } = ed.state;

    // 1. Collapsed cursor -> check `/` Slash Menu or `@` Mention Menu
    if (selection.empty) {
      this.bubbleState.set(CLOSED_BUBBLE);
      const $from = selection.$from;
      const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');

      const clampPopoverTop = (
        coordsTop: number,
        coordsBottom: number,
        menuHeight: number,
      ): number => {
        const minTop = 52;
        const maxBottom = Math.max(minTop + menuHeight, hostRect.height - 46);
        const maxTop = Math.max(minTop, maxBottom - menuHeight);
        const safeTop = Math.max(minTop, Math.min(coordsTop - hostRect.top, maxBottom));
        const safeBottom = Math.max(minTop, Math.min(coordsBottom - hostRect.top, maxBottom));
        if (safeBottom + 8 + menuHeight <= maxBottom) {
          return Math.min(maxTop, safeBottom + 8);
        }
        if (safeTop - 8 - menuHeight >= minTop) {
          return Math.max(minTop, safeTop - 8 - menuHeight);
        }
        return maxTop;
      };

      const slashMatch = /(?:^|\s)\/([a-zA-Z0-9-]*)$/.exec(textBefore);
      if (slashMatch && $from.parent.type.name === 'paragraph') {
        this.mentionState.set(CLOSED_MENTION);
        const query = slashMatch[1] ?? '';
        const slashFrom = selection.from - query.length - 1;
        try {
          const coords = ed.view.coordsAtPos(selection.from);
          this.slashState.set({
            open: true,
            query,
            from: slashFrom,
            to: selection.from,
            top: clampPopoverTop(coords.top, coords.bottom, 332),
            left: Math.max(12, Math.min(coords.left - hostRect.left, Math.max(12, hostRect.width - 280))),
          });
          this.slashSelectedIndex.set(0);
          return;
        } catch {
          // ignore transient coordinate errors
        }
      }
      if (this.slashState().open) this.slashState.set(CLOSED_SLASH);

      const mentionMatch = /(?:^|\s)@([a-zA-Z0-9_-]*)$/.exec(textBefore);
      if (mentionMatch && !ed.isActive('codeBlock')) {
        const query = mentionMatch[1] ?? '';
        const mentionFrom = selection.from - query.length - 1;
        try {
          const coords = ed.view.coordsAtPos(selection.from);
          this.mentionState.set({
            open: true,
            query,
            from: mentionFrom,
            to: selection.from,
            top: clampPopoverTop(coords.top, coords.bottom, 260),
            left: Math.max(12, Math.min(coords.left - hostRect.left, Math.max(12, hostRect.width - 260))),
          });
          this.mentionSelectedIndex.set(0);
          return;
        } catch {
          // ignore
        }
      }
      if (this.mentionState().open) this.mentionState.set(CLOSED_MENTION);
      return;
    }

    // 2. Non-empty text selection -> open Notion Bubble Menu
    if (this.slashState().open) this.slashState.set(CLOSED_SLASH);
    if (this.mentionState().open) this.mentionState.set(CLOSED_MENTION);

    if (ed.isActive('codeBlock')) {
      this.bubbleState.set(CLOSED_BUBBLE);
      return;
    }

    try {
      const startCoords = ed.view.coordsAtPos(selection.from);
      const endCoords = ed.view.coordsAtPos(selection.to);
      const proseRect = ed.view.dom.getBoundingClientRect();
      const midX = (startCoords.left + endCoords.right) / 2;
      const minTop = Math.max(8, proseRect.top - hostRect.top + 4);
      const aboveTop = Math.min(startCoords.top, endCoords.top) - hostRect.top - 48;
      const belowTop = Math.max(startCoords.bottom, endCoords.bottom) - hostRect.top + 8;
      this.bubbleState.set({
        open: true,
        top: aboveTop < minTop ? belowTop : aboveTop,
        left: Math.max(180, Math.min(midX - hostRect.left, Math.max(180, hostRect.width - 180))),
      });
    } catch {
      this.bubbleState.set(CLOSED_BUBBLE);
    }
  }
}
