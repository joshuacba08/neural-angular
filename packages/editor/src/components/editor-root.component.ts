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
  type WritableSignal,
} from '@angular/core';
import { type AnyExtension, Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';

import {
  exportEditorHtml,
  exportEditorMarkdown,
  printEditorPdf,
} from '../export/exporters.js';
import {
  applyMarkdown,
  createNeuralEditorExtensions,
  DEFAULT_NEURAL_SLASH_COMMANDS,
  deleteTopLevelBlock,
  duplicateTopLevelBlock,
  filterMentions,
  filterSlashCommands,
  findEditorMatches,
  getActiveBlockIndex,
  handleEditorImageFiles,
  highlightEditorMatches,
  insertParagraphAfterBlock,
  jumpToCommentMark,
  moveTopLevelBlock,
  pickImageFiles,
  removeCommentMarkById,
  replaceAllEditorMatches,
  replaceEditorMatch,
  resolveTopLevelBlockAtY,
  selectEditorMatch,
  syncCommentMarks,
} from '../extensions/index.js';
import { usesLightTheme } from '../extensions/rich-block.js';
import { injectNEditorMessages } from '../i18n/editor-messages.provider.js';
import {
  computeEditorStats,
  extractMarkdownHeadings,
  jsonDocToMarkdown,
  markdownToHtml,
  sanitizeEditorUrl,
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
  NEditorDropIndicator,
  NEditorExportBlockRenderer,
  NEditorExportHtmlOptions,
  NEditorFindState,
  NEditorHeadingItem,
  NEditorImageError,
  NEditorImageUploadHandler,
  NEditorJsonDoc,
  NEditorLinkState,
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

const CLOSED_LINK: NEditorLinkState = { open: false, href: '', top: 0, left: 0 };

/** Blocks that contain other blocks. */
const CONTAINERS = new Set(['callout', 'toggle', 'columns', 'column', 'blockquote']);

const builtIn = (id: string) => DEFAULT_NEURAL_SLASH_COMMANDS.find((item) => item.id === id);
const AI_COMMAND = builtIn('ai-assist');
const IMAGE_COMMAND = builtIn('image-embed');

let nextId = 0;

const CLOSED_FIND: NEditorFindState = {
  open: false,
  query: '',
  replacement: '',
  matchCase: false,
  wholeWord: false,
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

  /** Texts of the editor. */
  readonly messages = injectNEditorMessages();
  /** @internal Start of the ids of this editor. */
  readonly uid = `n-ed-${nextId++}`;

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
  /** Name of the document for screen readers. */
  readonly ariaLabel = input<string>('');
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

  /** Emits when an image could not be uploaded. */
  readonly imageUploadError = output<NEditorImageError>();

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
  /** State of the field that edits a link. */
  readonly linkState = signal<NEditorLinkState>(CLOSED_LINK);
  /** Line that shows where a dragged block goes. */
  readonly dropIndicator = signal<NEditorDropIndicator | null>(null);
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
  private commentIds: readonly string[] = [];

  private readonly mountEl = signal<HTMLElement | null>(null);
  private readonly browserReady = signal(false);
  /** Markdown of the document on screen. */
  private lastMarkdown: string | null = null;
  private sourceEdited = false;
  /** Start of the `/` or `@` that people closed with Escape. */
  private dismissedTrigger: { from: number; query: string } | null = null;
  private draggingBlockIndex: number | null = null;
  private handleHeld = false;
  private aiAbort: AbortController | null = null;

  /** Whether the document can change now. */
  readonly canEdit = computed(
    () => this.editor() !== null && !this.readOnly() && !this.sourceMode(),
  );
  readonly canUndo = computed(() => {
    this.txTick();
    return this.canEdit() && Boolean(this.editor()?.can().undo());
  });
  readonly canRedo = computed(() => {
    this.txTick();
    return this.canEdit() && Boolean(this.editor()?.can().redo());
  });

  private readonly activeAiProvider = computed(
    () => this.aiProvider() ?? this.globalConfig.aiProvider,
  );
  /** Whether there is an `aiProvider`. Without it, the AI actions are not shown. */
  readonly hasAi = computed(() => !!this.activeAiProvider());

  /** Commands of the `/` menu. A command replaces the one before it with the same `id`. */
  readonly allSlashCommands = computed<readonly NEditorSlashCommand[]>(() => {
    const { commands } = this.messages;
    const all = new Map<string, NEditorSlashCommand>();
    for (const command of DEFAULT_NEURAL_SLASH_COMMANDS) {
      if (command === AI_COMMAND && !this.hasAi()) continue;
      all.set(command.id, { ...command, ...commands[command.id] });
    }
    for (const command of [...this.globalConfig.slashCommands, ...this.slashCommands()]) {
      all.set(command.id, command);
    }
    return [...all.values()];
  });

  readonly filteredSlashCommands = computed<NEditorSlashCommand[]>(() =>
    filterSlashCommands(this.allSlashCommands(), this.slashState().query),
  );

  readonly filteredMentions = computed<NEditorMentionItem[]>(() =>
    filterMentions(this.mentions(), this.mentionState().query),
  );

  readonly headings = computed<NEditorHeadingItem[]>(() => {
    this.txTick();
    const ed = this.editor();
    if (!ed || this.sourceMode()) {
      return extractMarkdownHeadings(this.markdown());
    }
    const items: NEditorHeadingItem[] = [];
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading') {
        const level = Math.min(6, Math.max(1, Number(node.attrs['level'] ?? 1))) as NEditorHeadingItem['level'];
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
    if (!ed || this.sourceMode()) {
      return computeEditorStats(this.markdown(), headingCount);
    }
    return computeEditorStats(ed.getText({ blockSeparator: '\n' }), headingCount);
  });

  /** Heading of the section that has the cursor. */
  readonly activeHeadingId = computed<string | null>(() => {
    this.txTick();
    const ed = this.editor();
    if (!ed || this.sourceMode()) return null;
    const cursor = ed.state.selection.from;
    const list = this.headings();
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].pos <= cursor) return list[i].id;
    }
    return null;
  });

  /** Comment of the text that has the cursor. */
  readonly activeCommentId = computed<string | null>(() => {
    this.txTick();
    const id: unknown = this.editor()?.getAttributes('comment')['commentId'];
    return typeof id === 'string' ? id : null;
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
        placeholder: this.placeholder() || this.messages.placeholder,
        extraExtensions: [...this.globalConfig.extensions, ...this.extensions()],
        readOnly: this.readOnly(),
        markdown: this.markdown(),
      }));

      const mergedExtensions = createNeuralEditorExtensions({
        placeholder: initial.placeholder,
        extraExtensions: initial.extraExtensions,
        messages: this.messages,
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
            role: 'textbox',
            'aria-multiline': 'true',
          },
          handleKeyDown: (_view, event) => this.handleEditorKeyDown(event),
          handleClick: (_view, _pos, event) => {
            if (!event.ctrlKey && !event.metaKey) return false;
            const link = (event.target as Element | null)?.closest('a[href]');
            if (!link) return false;
            this.openUrl(link.getAttribute('href') ?? '');
            return true;
          },
          handlePaste: (_view, event) => {
            const files = Array.from(event.clipboardData?.files ?? []);
            const hasImages = files.some((f) => f.type.startsWith('image/'));
            if (!hasImages) return false;
            event.preventDefault();
            this.insertImages(files);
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
            this.insertImages(files, coords?.pos);
            return true;
          },
        },
        onUpdate: ({ editor: ed }) => {
          this.txTick.update((n) => n + 1);
          const json = ed.getJSON();
          const nextMd = jsonDocToMarkdown(json);
          this.lastMarkdown = nextMd;
          this.markdown.set(nextMd);
          this.collabAdapter()?.broadcastMarkdown(nextMd);
          this.jsonChange.emit(json);
          this.htmlChange.emit(ed.getHTML());
          this.updateOverlays(ed);
          if (this.findState().open) this.refreshFindMatches(false);
        },
        onTransaction: ({ transaction }) => {
          if (!transaction.docChanged) return;
          const map = (pos: number) => transaction.mapping.map(pos);
          this.commentSelectionFrom = map(this.commentSelectionFrom);
          this.commentSelectionTo = map(this.commentSelectionTo);
          if (untracked(this.aiPanelState).open) {
            this.aiPanelState.update((state) => ({
              ...state,
              selectionFrom: map(state.selectionFrom),
              selectionTo: map(state.selectionTo),
            }));
          }
        },
        onFocus: ({ editor: ed }) => this.updateOverlays(ed),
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
        if (this.draggingBlockIndex === null) return;
        event.preventDefault();
        const target = resolveTopLevelBlockAtY(instance, event.clientY);
        if (!target || target.index === this.draggingBlockIndex) {
          this.dropIndicator.set(null);
          return;
        }
        const host = this.hostRef.nativeElement.getBoundingClientRect();
        const after = target.index > this.draggingBlockIndex;
        this.dropIndicator.set({
          top: (after ? target.rect.bottom : target.rect.top) - host.top,
          left: target.rect.left - host.left,
          width: target.rect.width,
        });
      };
      // The menus are placed over the document, so they move when it scrolls.
      const scroller = el.closest('.n-ed-content-host');
      const onScroll = () => {
        if (this.slashState().open || this.mentionState().open || this.bubbleState().open) {
          this.updateOverlays(instance);
        }
        if (this.blockHandleState().visible) this.blockHandleState.set(HIDDEN_HANDLE);
      };

      el.addEventListener('mousemove', onPointerMove);
      this.hostRef.nativeElement.addEventListener('mouseleave', onPointerLeave);
      el.addEventListener('dragover', onDragOver);
      scroller?.addEventListener('scroll', onScroll, { passive: true });

      this.lastMarkdown = initial.markdown;
      this.editor.set(instance);
      this.txTick.update((n) => n + 1);
      this.editorReady.emit(instance);

      onCleanup(() => {
        el.removeEventListener('mousemove', onPointerMove);
        this.hostRef.nativeElement.removeEventListener('mouseleave', onPointerLeave);
        el.removeEventListener('dragover', onDragOver);
        scroller?.removeEventListener('scroll', onScroll);
        instance.destroy();
        if (this.editor() === instance) {
          this.editor.set(null);
        }
      });
    });

    effect(() => {
      const ed = this.editor();
      if (!ed) return;
      const readOnly = this.readOnly();
      // `false`: it is not a change of the document.
      ed.setEditable(!readOnly, false);
      ed.view.dom.setAttribute('aria-readonly', String(readOnly));
      ed.view.dom.setAttribute('aria-label', this.ariaLabel() || this.messages.document);
      if (readOnly) untracked(() => this.closeOverlays());
    });

    // Tell screen readers which option of the open menu is active.
    effect(() => {
      const dom = this.editor()?.view.dom;
      if (!dom) return;
      const menu = this.slashState().open ? 'slash' : this.mentionState().open ? 'mention' : null;
      const count = menu === 'slash' ? this.filteredSlashCommands().length : this.filteredMentions().length;
      const index = menu === 'slash' ? this.slashSelectedIndex() : this.mentionSelectedIndex();
      const set = (name: string, value: string | null) =>
        value === null ? dom.removeAttribute(name) : dom.setAttribute(name, value);
      set('aria-controls', menu && `${this.uid}-${menu}`);
      set('aria-autocomplete', menu && 'list');
      set('aria-activedescendant', menu && count > 0 ? `${this.uid}-${menu}-${index}` : null);
    });

    // Changes of the Markdown from the application or the source view.
    effect(() => {
      const markdown = this.markdown();
      const ed = this.editor();
      if (!ed || this.sourceMode()) return;
      untracked(() => this.showMarkdown(ed, markdown));
    });

    effect(() => {
      const comments = this.comments();
      const ed = this.editor();
      if (!ed) return;
      untracked(() => {
        const ids = comments.map((comment) => comment.id);
        this.commentIds
          .filter((id) => !ids.includes(id))
          .forEach((id) => removeCommentMarkById(ed, id));
        this.commentIds = ids;
        syncCommentMarks(ed, comments);
      });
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
        onRemoteMarkdown: (remoteMd) =>
          untracked(() => {
            if (remoteMd.trim() === this.markdown().trim()) return;
            this.markdown.set(remoteMd);
            const ed = this.editor();
            if (!ed || this.sourceMode()) return;
            if (this.showMarkdown(ed, remoteMd)) this.emitDocument(ed);
          }),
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

  /** Changes the document to match `markdown`. Returns whether it changed. */
  private showMarkdown(ed: Editor, markdown: string): boolean {
    const edited = this.sourceEdited;
    this.sourceEdited = false;
    if (markdown === this.lastMarkdown) return false;
    this.lastMarkdown = markdown;
    // Undo must not bring back another document.
    if (!applyMarkdown(ed, markdown, { addToHistory: edited })) return false;
    syncCommentMarks(ed, this.comments());
    this.txTick.update((n) => n + 1);
    if (this.findState().open) this.refreshFindMatches(false);
    if (edited) this.emitDocument(ed);
    return true;
  }

  private emitDocument(ed: Editor): void {
    this.jsonChange.emit(ed.getJSON());
    this.htmlChange.emit(ed.getHTML());
  }

  /** Switches between WYSIWYG and raw Markdown Source while keeping both in sync. */
  toggleSourceMode(next?: boolean): void {
    const target = next ?? !this.sourceMode();
    if (target === this.sourceMode()) return;
    const ed = this.editor();
    this.sourceMode.set(target);
    if (!ed) return;
    if (target) {
      this.closeOverlays();
      this.closeAiPanel();
      this.blockHandleState.set(HIDDEN_HANDLE);
    } else {
      this.showMarkdown(ed, this.markdown());
    }
  }

  /** Updates Markdown from the raw Source textarea. */
  updateSourceMarkdown(value: string): void {
    if (this.readOnly()) return;
    this.sourceEdited = true;
    this.markdown.set(value);
    this.collabAdapter()?.broadcastMarkdown(value);
  }

  /** Lets people choose images and inserts them at the cursor. */
  async pickImage(): Promise<void> {
    if (!this.canEdit()) return;
    const files = await pickImageFiles(this.doc);
    if (this.canEdit()) this.insertImages(files);
  }

  private insertImages(files: readonly File[], pos?: number): void {
    const ed = this.editor();
    if (!ed) return;
    const upload = this.uploadImage() ?? this.globalConfig.uploadImage;
    void handleEditorImageFiles(ed, files, upload, pos, (error, file) =>
      this.imageUploadError.emit({ error, file }),
    );
  }

  /** Opens the field that edits the link of the selection. */
  openLinkEditor(): void {
    const ed = this.editor();
    if (!ed || !this.canEdit() || ed.isActive('codeBlock')) return;
    if (ed.isActive('link')) ed.commands.extendMarkRange('link');
    const { from, to } = ed.state.selection;
    const host = this.hostRef.nativeElement.getBoundingClientRect();
    const start = ed.view.coordsAtPos(from);
    const end = ed.view.coordsAtPos(to);
    this.closeOverlays();
    this.linkState.set({
      open: true,
      href: String(ed.getAttributes('link')['href'] ?? ''),
      top: end.bottom - host.top + 8,
      left: this.clampCenter((start.left + end.right) / 2 - host.left, host.width),
    });
  }

  closeLinkEditor(): void {
    if (!this.linkState().open) return;
    this.linkState.set(CLOSED_LINK);
    this.editor()?.commands.focus();
  }

  /** Sets the link of the selection. Returns false if the address is not valid. */
  applyLink(address: string): boolean {
    const ed = this.editor();
    if (!ed || !this.canEdit()) return false;
    let href = address.trim();
    if (!href) {
      this.removeLink();
      return true;
    }
    if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(href)) href = `mailto:${href}`;
    else if (/^[\w-]+(\.[\w-]+)*\.[a-z]{2,}([/?#:]|$)/i.test(href) && !/\.(md|html?)([?#]|$)/i.test(href)) {
      href = `https://${href}`;
    }
    if (/\s/.test(href) || sanitizeEditorUrl(href) === '#') return false;
    this.linkState.set(CLOSED_LINK);
    if (ed.state.selection.empty) {
      ed.chain()
        .focus()
        .insertContent({
          type: 'text',
          text: address.trim(),
          marks: [{ type: 'link', attrs: { href } }],
        })
        .run();
    } else {
      ed.chain().focus().setLink({ href }).run();
    }
    return true;
  }

  removeLink(): void {
    if (!this.canEdit()) return;
    this.linkState.set(CLOSED_LINK);
    this.editor()?.chain().focus().extendMarkRange('link').unsetLink().run();
  }

  /** Opens a link in another tab, if its address is safe. */
  openUrl(address: string): void {
    const href = sanitizeEditorUrl(address);
    if (href !== '#') this.doc.defaultView?.open(href, '_blank', 'noopener,noreferrer');
  }

  /** Executes a slash command, removing the typed `/query` trigger first. */
  runSlashCommand(cmd: NEditorSlashCommand): void {
    const ed = this.editor();
    const slash = this.slashState();
    if (!ed || !this.canEdit()) return;
    if (slash.open && slash.to >= slash.from) {
      ed.chain().focus().deleteRange({ from: slash.from, to: slash.to }).run();
    }
    this.slashState.set(CLOSED_SLASH);
    this.slashSelectedIndex.set(0);
    if (cmd.run === AI_COMMAND?.run) {
      this.openAiPanel();
      return;
    }
    if (cmd.run === IMAGE_COMMAND?.run) {
      void this.pickImage();
      return;
    }
    cmd.run(ed);
    this.txTick.update((n) => n + 1);
  }

  /**
   * Opens the inline AI streaming assistant anchored to the current selection or cursor.
   * Without an `aiProvider`, it does nothing.
   */
  openAiPanel(): void {
    const ed = this.editor();
    if (!ed || !this.hasAi() || this.sourceMode() || this.readOnly()) return;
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
    if (!this.aiPanelState().open) return;
    this.stopAiStream();
    this.aiPanelState.set(CLOSED_AI_PANEL);
    if (!this.sourceMode()) this.editor()?.commands.focus();
  }

  /** Streams tokens from the configured `NEditorAiProvider` into the AI preview panel. */
  async runAiAction(action: NEditorAiAction, customPrompt?: string): Promise<void> {
    const ed = this.editor();
    const state = this.aiPanelState();
    const provider = this.activeAiProvider();
    if (!ed || !provider) return;

    this.stopAiStream();
    const abort = new AbortController();
    this.aiAbort = abort;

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
        const message = err instanceof Error ? err.message : this.messages.aiError;
        this.aiPanelState.update((s) => ({ ...s, error: message }));
      }
    } finally {
      // Another action can be running already.
      if (this.aiAbort === abort) {
        this.aiAbort = null;
        this.aiPanelState.update((s) => ({ ...s, streaming: false }));
      }
    }
  }

  /** Commits the streamed Markdown draft into the ProseMirror document as an undo-safe transaction. */
  commitAiOutput(strategy: 'insert' | 'replace'): void {
    const ed = this.editor();
    const state = this.aiPanelState();
    const md = state.output.trim();
    if (!ed || !md || !this.canEdit()) return;

    const html = markdownToHtml(md);
    if (strategy === 'replace' && state.selectionTo > state.selectionFrom) {
      // A single paragraph goes inside the text, without splitting it.
      const inline = /^<p>([^]*)<\/p>$/.exec(html)?.[1];
      ed.commands.insertContentAt(
        { from: state.selectionFrom, to: state.selectionTo },
        inline !== undefined && !inline.includes('<p>') ? inline : html,
      );
    } else {
      const $pos = ed.state.doc.resolve(Math.min(state.selectionTo, ed.state.doc.content.size));
      let depth = Math.min(1, $pos.depth);
      while (depth < $pos.depth && CONTAINERS.has($pos.node(depth).type.name)) depth++;
      const block = $pos.node(depth);
      const empty = depth > 0 && block.type.name === 'paragraph' && block.content.size === 0;
      const end = depth > 0 ? $pos.after(depth) : $pos.pos;
      ed.commands.insertContentAt(empty ? { from: $pos.before(depth), to: end } : end, html);
    }

    this.closeAiPanel();
    this.txTick.update((n) => n + 1);
  }

  /** Opens the inline comment composer for the currently selected text passage. */
  openCommentComposer(): void {
    const ed = this.editor();
    if (!ed || !this.canEdit()) return;
    const { from, to } = ed.state.selection;
    if (to <= from) return;
    const quote = ed.state.doc.textBetween(from, to, '\n').trim();
    if (!quote) return;
    this.commentSelectionFrom = from;
    this.commentSelectionTo = to;
    this.commentDraftQuote.set(quote);
    this.commentComposerOpen.set(true);
    this.showComments.set(true);
    this.bubbleState.set(CLOSED_BUBBLE);
  }

  cancelCommentComposer(): void {
    this.commentComposerOpen.set(false);
    this.commentDraftQuote.set('');
  }

  /** Person who writes the comments: the user of the collaboration adapter, or "You". */
  private commentAuthor(): { author: string; avatar: string } {
    const user = this.collabAdapter()?.user;
    const author = user?.name ?? this.messages.you;
    return { author, avatar: user?.avatar ?? author.slice(0, 2).toUpperCase() };
  }

  /** Makes an id that no other session can have. */
  private newId(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  submitComment(
    text: string,
    author = this.commentAuthor().author,
    avatar = this.commentAuthor().avatar,
  ): void {
    const ed = this.editor();
    const id = this.newId('c');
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

  replyToComment(
    threadId: string,
    text: string,
    author = this.commentAuthor().author,
    avatar = this.commentAuthor().avatar,
  ): void {
    const reply = {
      id: this.newId('r'),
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
    const ed = this.editor();
    if (!ed || this.sourceMode()) return;
    const { from, to } = ed.state.selection;
    const selected = ed.state.doc.textBetween(from, to, '\n');
    const query = selected && !selected.includes('\n') ? selected : this.findState().query;
    this.closeOverlays();
    this.findState.update((s) => ({ ...s, open: true, query, activeIndex: this.matchNearCursor(query) }));
    this.refreshFindMatches(false);
  }

  closeFindBar(): void {
    if (!this.findState().open) return;
    const ed = this.editor();
    this.findState.set(CLOSED_FIND);
    if (!ed) return;
    highlightEditorMatches(ed, '');
    if (!this.sourceMode()) ed.commands.focus();
  }

  setFindQuery(query: string): void {
    this.findState.update((s) => ({ ...s, query, activeIndex: this.matchNearCursor(query) }));
    this.refreshFindMatches(true);
  }

  setFindReplacement(replacement: string): void {
    this.findState.update((s) => ({ ...s, replacement }));
  }

  /** Changes how the text is searched. */
  setFindOptions(options: Partial<Pick<NEditorFindState, 'matchCase' | 'wholeWord'>>): void {
    this.findState.update((s) => ({ ...s, ...options }));
    this.refreshFindMatches(true);
  }

  stepFindMatch(delta: -1 | 1): void {
    const { matchCount, activeIndex } = this.findState();
    if (matchCount === 0) return;
    this.findState.update((s) => ({
      ...s,
      activeIndex: (activeIndex + delta + matchCount) % matchCount,
    }));
    this.refreshFindMatches(true);
  }

  replaceCurrentMatch(): void {
    const ed = this.editor();
    const s = this.findState();
    if (!ed || !this.canEdit()) return;
    const target = findEditorMatches(ed, s.query, s)[s.activeIndex];
    if (!target) return;
    replaceEditorMatch(ed, target, s.replacement);
    // Continue after the new text, which can contain what is being searched.
    const end = target.from + s.replacement.length;
    const next = findEditorMatches(ed, s.query, s).findIndex((match) => match.from >= end);
    this.findState.update((cur) => ({ ...cur, activeIndex: Math.max(0, next) }));
    this.refreshFindMatches(true);
  }

  replaceAllMatches(): void {
    const ed = this.editor();
    const s = this.findState();
    if (!ed || !this.canEdit()) return;
    replaceAllEditorMatches(ed, s.query, s.replacement, s);
    this.refreshFindMatches(false);
  }

  private matchNearCursor(query: string): number {
    const ed = this.editor();
    if (!ed) return 0;
    const cursor = ed.state.selection.from;
    const matches = findEditorMatches(ed, query, this.findState());
    return Math.max(0, matches.findIndex((match) => match.from >= cursor));
  }

  private refreshFindMatches(jump: boolean): void {
    const ed = this.editor();
    if (!ed) return;
    const s = this.findState();
    const matches = findEditorMatches(ed, s.query, s);
    const activeIndex = Math.max(0, Math.min(s.activeIndex, matches.length - 1));
    this.findState.update((cur) => ({ ...cur, matchCount: matches.length, activeIndex }));
    highlightEditorMatches(ed, s.query, activeIndex, s);
    const match = matches[activeIndex];
    if (jump && match) selectEditorMatch(ed, match);
  }

  private centerActiveLine(ed: Editor): void {
    try {
      const domNode = ed.view.domAtPos(ed.state.selection.from).node;
      const el =
        domNode.nodeType === 1 ? (domNode as HTMLElement) : domNode.parentElement;
      const still = this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    } catch {
      // ignore transient layout errors
    }
  }

  private documentTitle(): string {
    return this.headings()[0]?.text ?? this.messages.untitled;
  }

  /** File name from the title of the document. */
  private fileName(extension: string): string {
    const name = this.documentTitle()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    return `${name || 'document'}.${extension}`;
  }

  /** Finds a formula, diagram or chart that is already drawn, to export it. */
  private readonly drawnBlock: NEditorExportBlockRenderer = (kind, source) => {
    const ed = this.editor();
    let html: string | undefined;
    ed?.state.doc.descendants((node, pos) => {
      if (html !== undefined || node.type.name !== `${kind}Block`) return;
      if (String(node.attrs['latex'] ?? node.attrs['code'] ?? node.attrs['spec']) !== source) return;
      const dom = ed.view.nodeDOM(pos) as Element | null;
      html = dom?.querySelector(kind === 'math' ? '.katex-mathml math' : 'svg')?.outerHTML;
    });
    return html;
  };

  private exportOptions(): NEditorExportHtmlOptions {
    return {
      title: this.documentTitle(),
      lang: this.doc.documentElement.lang || 'en',
      theme: usesLightTheme(this.hostRef.nativeElement) ? 'light' : 'dark',
      renderBlock: this.drawnBlock,
    };
  }

  /** Downloads the document as Markdown (`.md`). */
  exportMarkdown(filename = this.fileName('md')): void {
    exportEditorMarkdown(this.doc, this.markdown(), filename);
  }

  /** Downloads the document as one HTML file, with its formulas, diagrams and charts. */
  exportHtml(filename = this.fileName('html')): void {
    exportEditorHtml(this.doc, this.markdown(), filename, this.exportOptions());
  }

  /** Opens the print dialog, which can save the document as PDF. */
  printPdf(): void {
    printEditorPdf(this.doc, this.markdown(), this.exportOptions());
  }

  /** Inserts a selected `@mention` chip, removing the typed `@query` trigger first. */
  runMentionInsert(item: NEditorMentionItem): void {
    const ed = this.editor();
    const mention = this.mentionState();
    if (!ed || !this.canEdit()) return;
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
    if (!ed) return;
    if (this.sourceMode()) {
      this.jumpToSourceLine(heading.pos);
      return;
    }
    ed.chain().focus().setTextSelection(heading.pos + 1).scrollIntoView().run();
  }

  private jumpToSourceLine(line: number): void {
    const field = this.hostRef.nativeElement.querySelector<HTMLTextAreaElement>(
      '.n-ed-source-textarea',
    );
    if (!field) return;
    const lines = field.value.split('\n');
    const start = lines.slice(0, line).join('\n').length + (line > 0 ? 1 : 0);
    field.focus();
    field.setSelectionRange(start, start + (lines[line]?.length ?? 0));
    field.scrollTop = (field.scrollHeight * line) / lines.length - 24;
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
    this.dropIndicator.set(null);
  }

  toggleBlockHandleMenu(): void {
    this.blockHandleState.update((s) => ({ ...s, menuOpen: !s.menuOpen }));
  }

  insertBlockBelow(blockIndex: number): void {
    const ed = this.editor();
    if (!ed || !this.canEdit()) return;
    this.blockHandleState.update((s) => ({ ...s, menuOpen: false }));
    insertParagraphAfterBlock(ed, blockIndex, true);
    this.updateOverlays(ed);
  }

  /** Runs an action on the block of the handle and returns to the document. */
  private changeActiveBlock(action: (ed: Editor, index: number) => void): void {
    const ed = this.editor();
    const index = this.blockHandleState().blockIndex;
    if (!ed || index < 0 || !this.canEdit()) return;
    action(ed, index);
    this.blockHandleState.set(HIDDEN_HANDLE);
    ed.view.focus();
  }

  moveActiveBlock(delta: -1 | 1): void {
    this.changeActiveBlock((ed, index) => moveTopLevelBlock(ed, index, index + delta));
  }

  duplicateActiveBlock(): void {
    this.changeActiveBlock(duplicateTopLevelBlock);
  }

  deleteActiveBlock(): void {
    this.changeActiveBlock(deleteTopLevelBlock);
  }

  closeOverlays(): void {
    this.slashState.set(CLOSED_SLASH);
    this.mentionState.set(CLOSED_MENTION);
    this.bubbleState.set(CLOSED_BUBBLE);
    this.blockHandleState.update((s) => (s.menuOpen ? { ...s, menuOpen: false } : s));
  }

  private updateBlockHandleFromPointer(ed: Editor, event: MouseEvent): void {
    if (!this.showBlockHandle() || this.sourceMode() || this.readOnly()) return;
    if (this.blockHandleState().menuOpen || this.draggingBlockIndex !== null) return;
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

  /** @internal Shortcuts that also work in the source view. */
  handleShortcut(event: KeyboardEvent): boolean {
    if (event.isComposing) return false;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey) {
      if (key === 'm') this.toggleSourceMode();
      else if (key === 'h' && !this.sourceMode()) this.toggleFindBar(true);
      else if (key === 'f') this.focusMode.set(!this.focusMode());
      else return false;
      event.preventDefault();
      return true;
    }
    return false;
  }

  private handleEditorKeyDown(event: KeyboardEvent): boolean {
    // While an input method is open, its keys choose characters.
    if (event.isComposing) return false;
    if (this.handleShortcut(event)) return true;
    const ed = this.editor();
    if (!ed) return false;

    if ((event.ctrlKey || event.metaKey) && !event.shiftKey) {
      const key = event.key.toLowerCase();
      if (key === 'k' && !event.altKey) {
        event.preventDefault();
        this.openLinkEditor();
        return true;
      }
      if (key === 'm' && event.altKey) {
        event.preventDefault();
        this.openCommentComposer();
        return true;
      }
    }

    if (event.altKey && event.key === 'F10') {
      const toolbar = this.hostRef.nativeElement.querySelector(
        this.bubbleState().open ? '.n-ed-bubble' : '.n-ed-toolbar',
      );
      const button = toolbar?.querySelector<HTMLElement>('button[tabindex="0"]');
      if (!button) return false;
      event.preventDefault();
      button.focus();
      return true;
    }

    if (event.altKey && event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      const index = getActiveBlockIndex(ed);
      if (this.canEdit()) moveTopLevelBlock(ed, index, index + (event.key === 'ArrowUp' ? -1 : 1));
      return true;
    }

    if (this.slashState().open) {
      return this.handleMenuKey(
        event,
        this.filteredSlashCommands(),
        this.slashSelectedIndex,
        (command) => this.runSlashCommand(command),
        this.slashState().from,
      );
    }
    if (this.mentionState().open) {
      return this.handleMenuKey(
        event,
        this.filteredMentions(),
        this.mentionSelectedIndex,
        (item) => this.runMentionInsert(item),
        this.mentionState().from,
      );
    }
    return false;
  }

  private handleMenuKey<T>(
    event: KeyboardEvent,
    items: readonly T[],
    selected: WritableSignal<number>,
    choose: (item: T) => void,
    trigger: number,
  ): boolean {
    if (event.key === 'Escape') {
      // It stays closed until people write another `/` or `@`.
      this.dismissedTrigger = {
        from: trigger,
        query: this.slashState().query || this.mentionState().query,
      };
      this.slashState.set(CLOSED_SLASH);
      this.mentionState.set(CLOSED_MENTION);
      return true;
    }
    if (items.length === 0 || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) {
      return false;
    }
    const last = items.length - 1;
    const index = Math.min(selected(), last);
    const moves: Record<string, number> = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      PageDown: Math.min(last, index + 6),
      PageUp: Math.max(0, index - 6),
    };
    const next = moves[event.key];
    if (next !== undefined) {
      event.preventDefault();
      selected.set(next);
      return true;
    }
    if (event.key !== 'Enter' && event.key !== 'Tab') return false;
    event.preventDefault();
    choose(items[index] as T);
    return true;
  }

  /** Keeps the center of a floating menu where the menu fits. */
  private clampCenter(center: number, width: number): number {
    const half = Math.min(190, width / 2);
    return Math.max(half, Math.min(center, width - half));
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

      const slashMatch = /(?:^|\s)\/([\p{L}\p{N}-]*)$/u.exec(textBefore);
      const mentionMatch = /(?:^|\s)@([\p{L}\p{N}_-]*)$/u.exec(textBefore);
      const query = (slashMatch ?? mentionMatch)?.[1] ?? '';
      const trigger = slashMatch || mentionMatch ? selection.from - query.length - 1 : null;
      const closed = this.dismissedTrigger;
      // Another `/` in the same place opens the menu again.
      if (closed && (trigger !== closed.from || (closed.query && !query))) {
        this.dismissedTrigger = null;
      } else if (closed) {
        closed.query = query;
      }
      const dismissed = this.dismissedTrigger !== null;
      if (slashMatch && !dismissed && $from.parent.type.name === 'paragraph') {
        this.mentionState.set(CLOSED_MENTION);
        const slashFrom = selection.from - query.length - 1;
        if (!this.slashState().open || this.slashState().query !== query) {
          this.slashSelectedIndex.set(0);
        }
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
          return;
        } catch {
          // ignore transient coordinate errors
        }
      }
      if (this.slashState().open) this.slashState.set(CLOSED_SLASH);

      if (mentionMatch && !dismissed && !ed.isActive('codeBlock') && this.mentions().length > 0) {
        const mentionFrom = selection.from - query.length - 1;
        if (!this.mentionState().open || this.mentionState().query !== query) {
          this.mentionSelectedIndex.set(0);
        }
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

    // A search also selects text, but the focus is in its field.
    if (ed.isActive('codeBlock') || !ed.view.hasFocus() || !(selection instanceof TextSelection)) {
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
        left: this.clampCenter(midX - hostRect.left, hostRect.width),
      });
    } catch {
      this.bubbleState.set(CLOSED_BUBBLE);
    }
  }
}
