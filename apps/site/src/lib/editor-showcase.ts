import { Editor } from '@tiptap/core';

import { createDemoNeuralAiProvider } from '../../../../packages/editor/src/ai/ai-providers';
import { createBroadcastChannelCollabAdapter } from '../../../../packages/editor/src/collab/collab-adapters';
import {
  exportEditorHtml,
  exportEditorMarkdown,
  printEditorPdf,
} from '../../../../packages/editor/src/export/exporters';
import {
  createNeuralEditorExtensions,
  DEFAULT_NEURAL_MENTIONS,
  DEFAULT_NEURAL_SLASH_COMMANDS,
  deleteTopLevelBlock,
  duplicateTopLevelBlock,
  filterMentions,
  filterSlashCommands,
  findEditorMatches,
  highlightEditorMatches,
  handleEditorImageFiles,
  insertParagraphAfterBlock,
  jumpToCommentMark,
  moveTopLevelBlock,
  removeCommentMarkById,
  replaceAllEditorMatches,
  replaceEditorMatch,
  resolveTopLevelBlockAtY,
  selectEditorMatch,
} from '../../../../packages/editor/src/extensions/index';
import {
  computeEditorStats,
  jsonDocToMarkdown,
  markdownToHtml,
} from '../../../../packages/editor/src/markdown/markdown-codec';
import type {
  NEditorAiAction,
  NEditorCommentThread,
  NEditorMentionItem,
  NEditorMode,
  NEditorSlashCommand,
  NEditorTheme,
  NEditorWidth,
} from '../../../../packages/editor/src/types';
import { editorPresetDocs } from '../data/editor';

export function mountEditorShowcase(): void {
  const root = document.getElementById('ned-editor-root');
  if (!root || root.getAttribute('data-mounted') === 'true') return;
  root.setAttribute('data-mounted', 'true');

  const proseHost = document.getElementById('ned-prose-host');
  const toolbarEl = document.getElementById('ned-toolbar');
  const outlineEl = document.getElementById('ned-outline');
  const outlineNav = document.getElementById('ned-outline-nav');
  const outlineCount = document.getElementById('ned-outline-count');
  const sourceWrap = document.getElementById('ned-source-wrap');
  const sourceTextarea = document.getElementById('ned-source-textarea') as HTMLTextAreaElement | null;
  const bubbleEl = document.getElementById('ned-bubble');
  const slashEl = document.getElementById('ned-slash');
  const slashList = document.getElementById('ned-slash-list');
  const slashQueryEl = document.getElementById('ned-slash-query');
  const mentionEl = document.getElementById('ned-mention');
  const mentionList = document.getElementById('ned-mention-list');
  const mentionQueryEl = document.getElementById('ned-mention-query');
  const blockHandleEl = document.getElementById('ned-block-handle');
  const blockAddBtn = document.getElementById('ned-bh-add');
  const blockDragBtn = document.getElementById('ned-bh-drag');
  const blockMenuEl = document.getElementById('ned-block-menu');
  const bmUpBtn = document.getElementById('ned-bm-up') as HTMLButtonElement | null;
  const bmDownBtn = document.getElementById('ned-bm-down') as HTMLButtonElement | null;
  const bmDupBtn = document.getElementById('ned-bm-dup');
  const bmDelBtn = document.getElementById('ned-bm-del');
  const aiPanelEl = document.getElementById('ned-ai-panel');
  const aiForm = document.getElementById('ned-ai-form') as HTMLFormElement | null;
  const aiInput = document.getElementById('ned-ai-input') as HTMLInputElement | null;
  const aiSendBtn = document.getElementById('ned-ai-send') as HTMLButtonElement | null;
  const aiStopBtn = document.getElementById('ned-ai-stop') as HTMLButtonElement | null;
  const aiCloseBtn = document.getElementById('ned-ai-close');
  const aiOutputWrap = document.getElementById('ned-ai-output-wrap');
  const aiOutputPre = document.getElementById('ned-ai-output-pre');
  const aiActionsWrap = document.getElementById('ned-ai-actions');
  const aiInsertBtn = document.getElementById('ned-ai-insert');
  const aiReplaceBtn = document.getElementById('ned-ai-replace') as HTMLButtonElement | null;
  const aiDiscardBtn = document.getElementById('ned-ai-discard');
  const aiPresetBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ned-ai-action]'));
  const statsEl = document.getElementById('ned-stats');
  const modeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ned-mode]'));
  const themeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ned-theme]'));
  const tableBarEl = document.getElementById('ned-table-bar');
  const findBarEl = document.getElementById('ned-find-bar');
  const findQueryInput = document.getElementById('ned-find-query') as HTMLInputElement | null;
  const findReplaceInput = document.getElementById('ned-find-replace') as HTMLInputElement | null;
  const findCountEl = document.getElementById('ned-find-count');
  const findPrevBtn = document.getElementById('ned-find-prev');
  const findNextBtn = document.getElementById('ned-find-next');
  const findDoOneBtn = document.getElementById('ned-find-do-one');
  const findDoAllBtn = document.getElementById('ned-find-do-all');
  const findCloseBtn = document.getElementById('ned-find-close');
  const presetSelect = document.getElementById('ned-preset-select') as HTMLSelectElement | null;
  const outlineToggle = document.getElementById('ned-toggle-outline');
  const focusToggle = document.getElementById('ned-toggle-focus');
  const typewriterToggle = document.getElementById('ned-toggle-typewriter');
  const widthCycleBtn = document.getElementById('ned-cycle-width');
  const findToggleBtn = document.getElementById('ned-toggle-find');
  const sourceToggle = document.getElementById('ned-toggle-source');
  const copyMdBtn = document.getElementById('ned-copy-md');
  const openAiHeaderBtn = document.getElementById('ned-trigger-ai');
  const openAiBubbleBtn = document.getElementById('ned-bubble-ai');
  const openSlashBtn = document.getElementById('ned-trigger-slash');
  const openMentionBtn = document.getElementById('ned-trigger-mention');
  const uploadImgInput = document.getElementById('ned-image-upload-input') as HTMLInputElement | null;
  const uploadImgBtn = document.getElementById('ned-trigger-image');
  const presenceStatusEl = document.getElementById('ned-presence-status');
  const peerStackEl = document.getElementById('ned-peer-stack');
  const commentsToggleBtn = document.getElementById('ned-toggle-comments');
  const commentsCountBadge = document.getElementById('ned-comments-badge');
  const commentsSidebar = document.getElementById('ned-comments-sidebar');
  const commentsCountHead = document.getElementById('ned-comments-count');
  const commentsListEl = document.getElementById('ned-comments-list');
  const commentComposerForm = document.getElementById('ned-comment-composer') as HTMLFormElement | null;
  const commentQuoteEl = document.getElementById('ned-comment-quote');
  const commentInputEl = document.getElementById('ned-comment-input') as HTMLTextAreaElement | null;
  const commentCancelBtn = document.getElementById('ned-comment-cancel');
  const bubbleCommentBtn = document.getElementById('ned-bubble-comment');
  const exportMdBtn = document.getElementById('ned-export-md');
  const exportHtmlBtn = document.getElementById('ned-export-html');
  const exportPdfBtn = document.getElementById('ned-export-pdf');
  const sidebarPresetLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-editor-nav-preset]'),
  );

  if (!proseHost) return;

  const params = new URLSearchParams(window.location.search);
  const initialPresetId = params.get('preset') ?? 'spec';
  const initialPreset =
    editorPresetDocs.find((p) => p.id === initialPresetId) ?? editorPresetDocs[0];

  let activeMode: NEditorMode = initialPreset.defaultMode;
  let activeTheme: NEditorTheme = 'auto';
  let activeWidth: NEditorWidth = 'standard';
  let sourceMode = false;
  let focusMode = false;
  let typewriterMode = false;
  let findOpen = false;
  let findActiveIdx = 0;
  let showOutline = activeMode === 'typora';
  let currentMarkdown = initialPreset.markdown;

  let slashOpen = false;
  let slashQuery = '';
  let slashFrom = 0;
  let slashTo = 0;
  let slashIndex = 0;
  let filteredSlash: NEditorSlashCommand[] = [...DEFAULT_NEURAL_SLASH_COMMANDS];

  let mentionOpen = false;
  let mentionQuery = '';
  let mentionFrom = 0;
  let mentionTo = 0;
  let mentionIndex = 0;
  let filteredMentions: NEditorMentionItem[] = [...DEFAULT_NEURAL_MENTIONS];

  let hoveredBlockIndex = -1;
  let blockMenuOpen = false;
  let handleHeld = false;
  let draggingBlockIndex: number | null = null;

  const demoAiProvider = createDemoNeuralAiProvider(18);
  let aiAbort: AbortController | null = null;
  let aiOutput = '';
  let aiSelectionText = '';
  let aiSelectionFrom = 0;
  let aiSelectionTo = 0;

  let showComments = false;
  let commentSelFrom = 0;
  let commentSelTo = 0;
  let commentDraftQuote = '';
  let commentCounter = 2;
  let commentThreads: NEditorCommentThread[] = [
    {
      id: 'c-1',
      quote: 'Provider-agnostic AsyncIterable<string> streaming',
      author: 'Arthur',
      avatar: 'AR',
      text: 'Works out of the box with defineNeuralApiRoute() so Gemini keys stay strictly server-side.',
      createdAt: new Date().toISOString(),
      resolved: false,
      replies: [
        {
          id: 'r-1',
          author: 'Marvin',
          avatar: 'MM',
          text: 'Verified with AbortSignal cancellation on slow mobile networks.',
          createdAt: new Date().toISOString(),
        },
      ],
    },
    {
      id: 'c-2',
      quote: 'Embedded Live <n-chart> Telemetry',
      author: 'Jerome Bell',
      avatar: 'JB',
      text: 'Love that clicking Type cycles area → bar → line → donut directly inside the doc.',
      createdAt: new Date().toISOString(),
      resolved: false,
      replies: [],
    },
  ];
  let suppressCollabBroadcast = false;

  function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function stopAiStream(): void {
    aiAbort?.abort();
    aiAbort = null;
    if (aiSendBtn) aiSendBtn.hidden = false;
    if (aiStopBtn) aiStopBtn.hidden = true;
  }

  function closeAiPanel(): void {
    stopAiStream();
    aiOutput = '';
    if (aiPanelEl) aiPanelEl.hidden = true;
    if (aiOutputWrap) aiOutputWrap.hidden = true;
    if (aiActionsWrap) aiActionsWrap.hidden = true;
  }

  function closeOverlays(): void {
    slashOpen = false;
    mentionOpen = false;
    blockMenuOpen = false;
    if (slashEl) slashEl.hidden = true;
    if (mentionEl) mentionEl.hidden = true;
    if (bubbleEl) bubbleEl.hidden = true;
    if (blockMenuEl) blockMenuEl.hidden = true;
  }

  const contentHostEl = root.querySelector<HTMLElement>('.n-ed-content-host');

  function getWorkspaceBounds(hostRect: DOMRect) {
    const wsRect = contentHostEl?.getBoundingClientRect();
    const minTop = wsRect ? Math.max(8, wsRect.top - hostRect.top + 8) : 52;
    const maxBottom = wsRect
      ? Math.min(hostRect.height - 8, wsRect.bottom - hostRect.top - 8)
      : hostRect.height - 48;
    return { minTop, maxBottom };
  }

  function clampPopoverTop(
    coordsTop: number,
    coordsBottom: number,
    hostRect: DOMRect,
    menuHeight: number,
  ): number {
    const { minTop, maxBottom } = getWorkspaceBounds(hostRect);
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
  }

  function openAiPanel(ed: Editor): void {
    if (sourceMode) {
      sourceMode = false;
      syncUiState();
    }
    closeOverlays();
    stopAiStream();
    aiOutput = '';
    if (aiOutputWrap) aiOutputWrap.hidden = true;
    if (aiActionsWrap) aiActionsWrap.hidden = true;
    if (aiOutputPre) aiOutputPre.textContent = '';

    const { from, to } = ed.state.selection;
    aiSelectionFrom = from;
    aiSelectionTo = to;
    aiSelectionText = from !== to ? ed.state.doc.textBetween(from, to, ' ') : '';
    if (aiReplaceBtn) aiReplaceBtn.hidden = !aiSelectionText;

    if (aiPanelEl) {
      const hostRect = root!.getBoundingClientRect();
      let top = 74;
      let left = Math.max(16, (hostRect.width - 440) / 2);
      try {
        const coords = ed.view.coordsAtPos(to);
        top = clampPopoverTop(coords.top, coords.bottom, hostRect, 260);
        left = Math.max(16, Math.min(coords.left - hostRect.left, Math.max(16, hostRect.width - 456)));
      } catch {
        // fallback placement
      }
      aiPanelEl.style.top = `${top}px`;
      aiPanelEl.style.left = `${left}px`;
      aiPanelEl.hidden = false;
      aiInput?.focus();
    }
  }

  async function runAiAction(ed: Editor, action: NEditorAiAction, customPrompt?: string): Promise<void> {
    stopAiStream();
    const abort = new AbortController();
    aiAbort = abort;
    aiOutput = '';

    if (aiSendBtn) aiSendBtn.hidden = true;
    if (aiStopBtn) aiStopBtn.hidden = false;
    if (aiOutputWrap) aiOutputWrap.hidden = false;
    if (aiActionsWrap) aiActionsWrap.hidden = true;
    if (aiOutputPre) aiOutputPre.innerHTML = '<span class="n-ed-ai-cursor">▍</span>';

    try {
      const stream = demoAiProvider({
        action,
        prompt: customPrompt ?? aiInput?.value ?? '',
        selectionText: aiSelectionText || undefined,
        documentContext: ed.getText().slice(0, 4000),
        signal: abort.signal,
      });

      for await (const chunk of stream) {
        if (abort.signal.aborted) break;
        aiOutput += chunk;
        if (aiOutputPre) {
          aiOutputPre.innerHTML = `${escapeHtml(aiOutput)}<span class="n-ed-ai-cursor">▍</span>`;
        }
      }
    } catch {
      // Aborted by user
    } finally {
      if (aiAbort === abort) aiAbort = null;
      if (aiSendBtn) aiSendBtn.hidden = false;
      if (aiStopBtn) aiStopBtn.hidden = true;
      if (aiOutputPre) aiOutputPre.textContent = aiOutput;
      if (aiActionsWrap) aiActionsWrap.hidden = !aiOutput.trim();
    }
  }

  function syncUiState(): void {
    root!.setAttribute('data-editor-mode', activeMode);
    root!.setAttribute('data-editor-theme', activeTheme);
    root!.setAttribute('data-editor-width', activeWidth);
    root!.classList.toggle('n-ed-root--focus', focusMode);
    root!.classList.toggle('n-ed-root--typewriter', typewriterMode);
    root!.classList.toggle('n-ed-root--source', sourceMode);

    if (toolbarEl) toolbarEl.hidden = activeMode !== 'classic';
    if (outlineEl) outlineEl.hidden = !showOutline;
    if (proseHost) proseHost.hidden = sourceMode;
    if (sourceWrap) sourceWrap.hidden = !sourceMode;
    if (findBarEl) findBarEl.hidden = !findOpen || sourceMode;
    if (sourceMode && blockHandleEl) blockHandleEl.hidden = true;
    if (sourceMode && tableBarEl) tableBarEl.hidden = true;

    modeBtns.forEach((btn) => {
      const on = btn.getAttribute('data-ned-mode') === activeMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    themeBtns.forEach((btn) => {
      const on = btn.getAttribute('data-ned-theme') === activeTheme;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    outlineToggle?.classList.toggle('is-active', showOutline);
    focusToggle?.classList.toggle('is-active', focusMode);
    typewriterToggle?.classList.toggle('is-active', typewriterMode);
    findToggleBtn?.classList.toggle('is-active', findOpen);
    if (widthCycleBtn) widthCycleBtn.textContent = `Width: ${activeWidth}`;
    if (sourceToggle) {
      sourceToggle.classList.toggle('is-active', sourceMode);
      sourceToggle.textContent = sourceMode ? 'WYSIWYG View' : 'Markdown Source';
    }
  }

  function renderOutline(ed: Editor): void {
    if (!outlineNav || !outlineCount) return;
    const headings: Array<{ level: number; text: string; pos: number }> = [];
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading') {
        const text = node.textContent.trim();
        if (text) {
          headings.push({ level: Number(node.attrs['level'] ?? 1), text, pos });
        }
      }
    });

    outlineCount.textContent = String(headings.length);
    if (headings.length === 0) {
      outlineNav.innerHTML =
        '<p class="n-ed-outline-empty">Add headings (#, ##, ###) to populate your live outline.</p>';
      return;
    }

    outlineNav.innerHTML = headings
      .map(
        (h) =>
          `<button type="button" class="n-ed-outline-link" data-level="${h.level}" data-jump-pos="${h.pos}">${escapeHtml(h.text)}</button>`,
      )
      .join('');

    outlineNav.querySelectorAll<HTMLButtonElement>('[data-jump-pos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (sourceMode) return;
        const pos = Number(btn.getAttribute('data-jump-pos') ?? '0');
        ed.chain().focus().setTextSelection(pos + 1).scrollIntoView().run();
      });
    });
  }

  function renderStats(ed: Editor): void {
    if (!statsEl) return;
    const text = sourceMode && sourceTextarea ? sourceTextarea.value : ed.getText();
    const s = computeEditorStats(text);
    statsEl.textContent = `${s.words} words · ${s.characters} chars · ${s.readingTimeMinutes} min read`;
  }

  function syncActiveToolbarButtons(ed: Editor): void {
    root!.querySelectorAll<HTMLButtonElement>('[data-ned-action]').forEach((btn) => {
      const act = btn.getAttribute('data-ned-action') ?? '';
      let active = false;
      switch (act) {
        case 'h1': active = ed.isActive('heading', { level: 1 }); break;
        case 'h2': active = ed.isActive('heading', { level: 2 }); break;
        case 'h3': active = ed.isActive('heading', { level: 3 }); break;
        case 'bold': active = ed.isActive('bold'); break;
        case 'italic': active = ed.isActive('italic'); break;
        case 'underline': active = ed.isActive('underline'); break;
        case 'strike': active = ed.isActive('strike'); break;
        case 'code': active = ed.isActive('code'); break;
        case 'highlight': active = ed.isActive('highlight'); break;
        case 'bullet': active = ed.isActive('bulletList'); break;
        case 'ordered': active = ed.isActive('orderedList'); break;
        case 'task': active = ed.isActive('taskList'); break;
        case 'callout': active = ed.isActive('callout'); break;
        case 'toggle': active = ed.isActive('toggle'); break;
        case 'quote': active = ed.isActive('blockquote'); break;
        case 'codeBlock': active = ed.isActive('codeBlock'); break;
      }
      btn.classList.toggle('is-active', active);
    });
  }

  function executeSlashCommand(ed: Editor, cmd: NEditorSlashCommand): void {
    if (slashOpen && slashTo >= slashFrom) {
      ed.chain().focus().deleteRange({ from: slashFrom, to: slashTo }).run();
    }
    closeOverlays();
    if (cmd.id === 'ai-assist') {
      openAiPanel(ed);
      return;
    }
    cmd.run(ed);
    syncActiveToolbarButtons(ed);
  }

  function executeMention(ed: Editor, item: NEditorMentionItem): void {
    if (mentionOpen && mentionTo >= mentionFrom) {
      ed.chain().focus().deleteRange({ from: mentionFrom, to: mentionTo }).run();
    }
    ed.chain().focus().insertMention(item).run();
    closeOverlays();
    syncActiveToolbarButtons(ed);
  }

  function renderSlashMenu(ed: Editor): void {
    if (!slashEl || !slashList || !slashQueryEl) return;
    filteredSlash = filterSlashCommands(DEFAULT_NEURAL_SLASH_COMMANDS, slashQuery);
    slashQueryEl.textContent = `/${slashQuery}`;
    if (slashIndex >= filteredSlash.length) slashIndex = 0;

    if (filteredSlash.length === 0) {
      slashList.innerHTML = `<div class="n-ed-slash-empty">No blocks match "/${escapeHtml(slashQuery)}"</div>`;
      return;
    }

    slashList.innerHTML = filteredSlash
      .map(
        (cmd, idx) => `
        <button type="button" role="option" class="n-ed-slash-item ${idx === slashIndex ? 'is-selected' : ''}" data-slash-idx="${idx}">
          <span class="n-ed-slash-icon" aria-hidden="true">${escapeHtml(cmd.icon)}</span>
          <span class="n-ed-slash-copy">
            <strong>${escapeHtml(cmd.title)}</strong>
            <small>${escapeHtml(cmd.description)}</small>
          </span>
          ${cmd.shortcut ? `<kbd class="n-ed-slash-kbd">${escapeHtml(cmd.shortcut)}</kbd>` : ''}
        </button>`,
      )
      .join('');

    slashList.querySelectorAll<HTMLButtonElement>('[data-slash-idx]').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('mouseenter', () => {
        slashIndex = Number(btn.getAttribute('data-slash-idx') ?? '0');
        slashList.querySelectorAll('.n-ed-slash-item').forEach((el, i) => {
          el.classList.toggle('is-selected', i === slashIndex);
        });
      });
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-slash-idx') ?? '0');
        const target = filteredSlash[idx];
        if (target) executeSlashCommand(ed, target);
      });
    });
  }

  function renderMentionMenu(ed: Editor): void {
    if (!mentionEl || !mentionList || !mentionQueryEl) return;
    filteredMentions = filterMentions(DEFAULT_NEURAL_MENTIONS, mentionQuery);
    mentionQueryEl.textContent = `@${mentionQuery}`;
    if (mentionIndex >= filteredMentions.length) mentionIndex = 0;

    if (filteredMentions.length === 0) {
      mentionList.innerHTML = `<div class="n-ed-slash-empty">No matches for "@${escapeHtml(mentionQuery)}"</div>`;
      return;
    }

    mentionList.innerHTML = filteredMentions
      .map(
        (m, idx) => `
        <button type="button" role="option" class="n-ed-slash-item ${idx === mentionIndex ? 'is-selected' : ''}" data-mention-idx="${idx}">
          <span class="n-ed-mention-avatar" aria-hidden="true">${escapeHtml(m.avatar ?? m.label.slice(0, 2).toUpperCase())}</span>
          <span class="n-ed-slash-copy">
            <strong>${escapeHtml(m.label)}</strong>
            <small>@${escapeHtml(m.handle)}${m.role ? ` · ${escapeHtml(m.role)}` : ''}</small>
          </span>
        </button>`,
      )
      .join('');

    mentionList.querySelectorAll<HTMLButtonElement>('[data-mention-idx]').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('mouseenter', () => {
        mentionIndex = Number(btn.getAttribute('data-mention-idx') ?? '0');
        mentionList.querySelectorAll('.n-ed-slash-item').forEach((el, i) => {
          el.classList.toggle('is-selected', i === mentionIndex);
        });
      });
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-mention-idx') ?? '0');
        const target = filteredMentions[idx];
        if (target) executeMention(ed, target);
      });
    });
  }

  function updateOverlays(ed: Editor): void {
    if (sourceMode) {
      closeOverlays();
      return;
    }
    const hostRect = root!.getBoundingClientRect();
    const { selection } = ed.state;

    if (selection.empty) {
      if (bubbleEl) bubbleEl.hidden = true;
      const $from = selection.$from;
      const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');

      const slashMatch = /(?:^|\s)\/([a-zA-Z0-9-]*)$/.exec(textBefore);
      if (slashMatch && $from.parent.type.name === 'paragraph' && slashEl) {
        mentionOpen = false;
        if (mentionEl) mentionEl.hidden = true;
        slashQuery = slashMatch[1] ?? '';
        slashFrom = selection.from - slashQuery.length - 1;
        slashTo = selection.from;
        slashOpen = true;
        slashIndex = 0;
        try {
          const coords = ed.view.coordsAtPos(selection.from);
          slashEl.style.top = `${clampPopoverTop(coords.top, coords.bottom, hostRect, 332)}px`;
          slashEl.style.left = `${Math.max(14, Math.min(coords.left - hostRect.left, Math.max(14, hostRect.width - 290)))}px`;
          slashEl.hidden = false;
          renderSlashMenu(ed);
        } catch {
          // ignore
        }
        return;
      }
      if (slashOpen) {
        slashOpen = false;
        if (slashEl) slashEl.hidden = true;
      }

      const mentionMatch = /(?:^|\s)@([a-zA-Z0-9_-]*)$/.exec(textBefore);
      if (mentionMatch && !ed.isActive('codeBlock') && mentionEl) {
        mentionQuery = mentionMatch[1] ?? '';
        mentionFrom = selection.from - mentionQuery.length - 1;
        mentionTo = selection.from;
        mentionOpen = true;
        mentionIndex = 0;
        try {
          const coords = ed.view.coordsAtPos(selection.from);
          mentionEl.style.top = `${clampPopoverTop(coords.top, coords.bottom, hostRect, 260)}px`;
          mentionEl.style.left = `${Math.max(14, Math.min(coords.left - hostRect.left, Math.max(14, hostRect.width - 270)))}px`;
          mentionEl.hidden = false;
          renderMentionMenu(ed);
        } catch {
          // ignore
        }
        return;
      }
      if (mentionOpen) {
        mentionOpen = false;
        if (mentionEl) mentionEl.hidden = true;
      }
      return;
    }

    // Selection non-empty -> Bubble Menu
    slashOpen = false;
    mentionOpen = false;
    if (slashEl) slashEl.hidden = true;
    if (mentionEl) mentionEl.hidden = true;
    // A search also selects text, but the focus is in its field.
    if (!bubbleEl || findOpen || ed.isActive('codeBlock')) {
      if (bubbleEl) bubbleEl.hidden = true;
      return;
    }

    try {
      const startCoords = ed.view.coordsAtPos(selection.from);
      const endCoords = ed.view.coordsAtPos(selection.to);
      const { minTop, maxBottom } = getWorkspaceBounds(hostRect);
      const midX = (startCoords.left + endCoords.right) / 2;
      const aboveTop = Math.min(startCoords.top, endCoords.top) - hostRect.top - 46;
      const belowTop = Math.max(startCoords.bottom, endCoords.bottom) - hostRect.top + 8;
      const clampedTop = aboveTop < minTop
        ? Math.min(maxBottom - 40, Math.max(minTop, belowTop))
        : Math.min(maxBottom - 40, aboveTop);
      bubbleEl.style.top = `${clampedTop}px`;
      bubbleEl.style.left = `${Math.max(180, Math.min(midX - hostRect.left, Math.max(180, hostRect.width - 180)))}px`;
      bubbleEl.hidden = false;
    } catch {
      bubbleEl.hidden = true;
    }
  }

  const editor = new Editor({
    element: proseHost,
    extensions: createNeuralEditorExtensions({
      placeholder: 'Type "/ai" for AI, "/" for 23 blocks, "@" to mention, or write Markdown…',
    }),
    content: markdownToHtml(currentMarkdown),
    editorProps: {
      attributes: {
        class: 'n-ed-prosemirror',
        spellcheck: 'true',
      },
      handleKeyDown: (_view, event) => {
        if (slashOpen) {
          if (event.key === 'Escape') {
            closeOverlays();
            return true;
          }
          if (event.key === 'ArrowDown' && filteredSlash.length > 0) {
            event.preventDefault();
            slashIndex = (slashIndex + 1) % filteredSlash.length;
            renderSlashMenu(editor);
            return true;
          }
          if (event.key === 'ArrowUp' && filteredSlash.length > 0) {
            event.preventDefault();
            slashIndex = (slashIndex - 1 + filteredSlash.length) % filteredSlash.length;
            renderSlashMenu(editor);
            return true;
          }
          if (event.key === 'Enter' && filteredSlash.length > 0) {
            event.preventDefault();
            const cmd = filteredSlash[slashIndex] ?? filteredSlash[0];
            if (cmd) executeSlashCommand(editor, cmd);
            return true;
          }
        }

        if (mentionOpen) {
          if (event.key === 'Escape') {
            closeOverlays();
            return true;
          }
          if (event.key === 'ArrowDown' && filteredMentions.length > 0) {
            event.preventDefault();
            mentionIndex = (mentionIndex + 1) % filteredMentions.length;
            renderMentionMenu(editor);
            return true;
          }
          if (event.key === 'ArrowUp' && filteredMentions.length > 0) {
            event.preventDefault();
            mentionIndex = (mentionIndex - 1 + filteredMentions.length) % filteredMentions.length;
            renderMentionMenu(editor);
            return true;
          }
          if (event.key === 'Enter' && filteredMentions.length > 0) {
            event.preventDefault();
            const item = filteredMentions[mentionIndex] ?? filteredMentions[0];
            if (item) executeMention(editor, item);
            return true;
          }
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []);
        if (!files.some((f) => f.type.startsWith('image/'))) return false;
        event.preventDefault();
        void handleEditorImageFiles(editor, files);
        return true;
      },
      handleDrop: (view, event) => {
        const blockRaw = event.dataTransfer?.getData('application/x-neural-editor-block');
        if (blockRaw !== undefined && blockRaw !== '') {
          event.preventDefault();
          const fromIdx = Number(blockRaw);
          const target = resolveTopLevelBlockAtY(editor, event.clientY);
          if (target && !Number.isNaN(fromIdx)) {
            moveTopLevelBlock(editor, fromIdx, target.index);
          }
          draggingBlockIndex = null;
          return true;
        }
        const files = Array.from(event.dataTransfer?.files ?? []);
        if (!files.some((f) => f.type.startsWith('image/'))) return false;
        event.preventDefault();
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        void handleEditorImageFiles(editor, files, undefined, coords?.pos);
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => {
      currentMarkdown = jsonDocToMarkdown(ed.getJSON());
      if (!suppressCollabBroadcast) {
        collab.broadcastMarkdown(currentMarkdown);
      }
      renderOutline(ed);
      renderStats(ed);
      syncActiveToolbarButtons(ed);
      updateOverlays(ed);
    },
    onSelectionUpdate: ({ editor: ed }) => {
      syncActiveToolbarButtons(ed);
      updateOverlays(ed);
      if (tableBarEl) {
        tableBarEl.hidden = sourceMode || !ed.isActive('table');
      }
      if (typewriterMode) {
        try {
          const domNode = ed.view.domAtPos(ed.state.selection.from).node;
          const el = domNode.nodeType === 1 ? (domNode as HTMLElement) : domNode.parentElement;
          el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } catch {
          // ignore
        }
      }
    },
  });

  // Wire AI Panel controls
  openAiHeaderBtn?.addEventListener('click', () => openAiPanel(editor));
  openAiBubbleBtn?.addEventListener('mousedown', (e) => e.preventDefault());
  openAiBubbleBtn?.addEventListener('click', () => openAiPanel(editor));
  aiCloseBtn?.addEventListener('click', () => closeAiPanel());
  aiDiscardBtn?.addEventListener('click', () => closeAiPanel());
  aiStopBtn?.addEventListener('click', () => stopAiStream());

  aiForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const prompt = aiInput?.value.trim() || 'Continue writing clearly';
    void runAiAction(editor, 'custom', prompt);
  });

  aiPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = (btn.getAttribute('data-ned-ai-action') ?? 'improve') as NEditorAiAction;
      void runAiAction(editor, act);
    });
  });

  aiInsertBtn?.addEventListener('click', () => {
    if (!aiOutput.trim()) return;
    const targetPos = Math.min(aiSelectionTo, editor.state.doc.content.size);
    editor.chain().focus().insertContentAt(targetPos, markdownToHtml(aiOutput)).run();
    closeAiPanel();
  });

  aiReplaceBtn?.addEventListener('click', () => {
    if (!aiOutput.trim() || aiSelectionTo <= aiSelectionFrom) return;
    editor
      .chain()
      .focus()
      .deleteRange({ from: aiSelectionFrom, to: aiSelectionTo })
      .insertContentAt(aiSelectionFrom, markdownToHtml(aiOutput))
      .run();
    closeAiPanel();
  });

  // Left Block Handle (+ ⋮⋮) hover tracking & drag-and-drop
  proseHost.addEventListener('mousemove', (event) => {
    if (sourceMode || blockMenuOpen || !blockHandleEl) return;
    const info = resolveTopLevelBlockAtY(editor, event.clientY);
    if (!info) return;
    const hostRect = root.getBoundingClientRect();
    const { minTop, maxBottom } = getWorkspaceBounds(hostRect);
    const relTop = info.rect.top - hostRect.top + 3;
    if (relTop < minTop - 8 || relTop > maxBottom - 20) {
      blockHandleEl.hidden = true;
      return;
    }
    hoveredBlockIndex = info.index;
    const proseRect = editor.view.dom.getBoundingClientRect();
    blockHandleEl.style.top = `${Math.max(minTop, relTop)}px`;
    blockHandleEl.style.left = `${Math.max(8, proseRect.left - hostRect.left - 44)}px`;
    blockHandleEl.hidden = false;
    if (bmUpBtn) bmUpBtn.disabled = info.index <= 0;
    if (bmDownBtn) bmDownBtn.disabled = info.index >= info.childCount - 1;
  });

  contentHostEl?.addEventListener(
    'scroll',
    () => {
      if (!handleHeld && !blockMenuOpen && draggingBlockIndex === null && blockHandleEl) {
        blockHandleEl.hidden = true;
      }
      if (bubbleEl && !bubbleEl.hidden) {
        bubbleEl.hidden = true;
      }
    },
    { passive: true },
  );

  root.addEventListener('mouseleave', () => {
    if (!handleHeld && !blockMenuOpen && draggingBlockIndex === null && blockHandleEl) {
      blockHandleEl.hidden = true;
    }
  });

  proseHost.addEventListener('dragover', (event) => {
    if (draggingBlockIndex !== null) event.preventDefault();
  });

  blockHandleEl?.addEventListener('mouseenter', () => {
    handleHeld = true;
  });

  blockHandleEl?.addEventListener('mouseleave', () => {
    handleHeld = false;
    if (!blockMenuOpen && draggingBlockIndex === null) {
      blockHandleEl.hidden = true;
    }
  });

  blockAddBtn?.addEventListener('mousedown', (e) => e.preventDefault());
  blockAddBtn?.addEventListener('click', () => {
    if (hoveredBlockIndex < 0) return;
    blockMenuOpen = false;
    if (blockMenuEl) blockMenuEl.hidden = true;
    insertParagraphAfterBlock(editor, hoveredBlockIndex, true);
    updateOverlays(editor);
  });

  blockDragBtn?.addEventListener('dragstart', (event) => {
    if (hoveredBlockIndex < 0) return;
    draggingBlockIndex = hoveredBlockIndex;
    blockMenuOpen = false;
    if (blockMenuEl) blockMenuEl.hidden = true;
    event.dataTransfer?.setData('application/x-neural-editor-block', String(hoveredBlockIndex));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  });

  blockDragBtn?.addEventListener('dragend', () => {
    draggingBlockIndex = null;
  });

  blockDragBtn?.addEventListener('click', () => {
    blockMenuOpen = !blockMenuOpen;
    if (blockMenuEl) blockMenuEl.hidden = !blockMenuOpen;
  });

  bmUpBtn?.addEventListener('click', () => {
    if (hoveredBlockIndex > 0) {
      moveTopLevelBlock(editor, hoveredBlockIndex, hoveredBlockIndex - 1);
      blockMenuOpen = false;
      if (blockMenuEl) blockMenuEl.hidden = true;
    }
  });

  bmDownBtn?.addEventListener('click', () => {
    if (hoveredBlockIndex >= 0) {
      moveTopLevelBlock(editor, hoveredBlockIndex, hoveredBlockIndex + 1);
      blockMenuOpen = false;
      if (blockMenuEl) blockMenuEl.hidden = true;
    }
  });

  bmDupBtn?.addEventListener('click', () => {
    if (hoveredBlockIndex >= 0) {
      duplicateTopLevelBlock(editor, hoveredBlockIndex);
      blockMenuOpen = false;
      if (blockMenuEl) blockMenuEl.hidden = true;
    }
  });

  bmDelBtn?.addEventListener('click', () => {
    if (hoveredBlockIndex >= 0) {
      deleteTopLevelBlock(editor, hoveredBlockIndex);
      blockMenuOpen = false;
      if (blockMenuEl) blockMenuEl.hidden = true;
      if (blockHandleEl) blockHandleEl.hidden = true;
    }
  });

  // Wire classic toolbar + floating bubble menu actions
  root.querySelectorAll<HTMLButtonElement>('[data-ned-action]').forEach((btn) => {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      if (sourceMode) return;
      const act = btn.getAttribute('data-ned-action') ?? '';
      switch (act) {
        case 'h1': editor.chain().focus().toggleHeading({ level: 1 }).run(); break;
        case 'h2': editor.chain().focus().toggleHeading({ level: 2 }).run(); break;
        case 'h3': editor.chain().focus().toggleHeading({ level: 3 }).run(); break;
        case 'bold': editor.chain().focus().toggleBold().run(); break;
        case 'italic': editor.chain().focus().toggleItalic().run(); break;
        case 'underline': editor.chain().focus().toggleUnderline().run(); break;
        case 'strike': editor.chain().focus().toggleStrike().run(); break;
        case 'code': editor.chain().focus().toggleCode().run(); break;
        case 'highlight': editor.chain().focus().toggleHighlight().run(); break;
        case 'bullet': editor.chain().focus().toggleBulletList().run(); break;
        case 'ordered': editor.chain().focus().toggleOrderedList().run(); break;
        case 'task': editor.chain().focus().toggleTaskList().run(); break;
        case 'callout': editor.chain().focus().toggleCallout({ tone: 'info' }).run(); break;
        case 'toggle': editor.chain().focus().insertToggle().run(); break;
        case 'columns': editor.chain().focus().insertColumns(2).run(); break;
        case 'math': editor.chain().focus().insertMathBlock().run(); break;
        case 'mermaid': editor.chain().focus().insertMermaidBlock().run(); break;
        case 'chart': editor.chain().focus().insertChartBlock().run(); break;
        case 'flow': editor.chain().focus().insertFlowBlock().run(); break;
        case 'quote': editor.chain().focus().toggleBlockquote().run(); break;
        case 'codeBlock': editor.chain().focus().toggleCodeBlock().run(); break;
        case 'table': editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); break;
        case 'hr': editor.chain().focus().setHorizontalRule().run(); break;
        case 'undo': editor.chain().focus().undo().run(); break;
        case 'redo': editor.chain().focus().redo().run(); break;
      }
      syncActiveToolbarButtons(editor);
    });
  });

  // Mode buttons (Typora | Notion | Classic)
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-ned-mode');
      if (next !== 'typora' && next !== 'notion' && next !== 'classic') return;
      activeMode = next;
      if (activeMode === 'typora') showOutline = true;
      if (activeMode === 'notion') showOutline = false;
      syncUiState();
    });
  });

  // Editorial Theme buttons (Auto | Neural | Paper | Sepia | Nord | Obsidian)
  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-ned-theme') as NEditorTheme | null;
      if (!next) return;
      activeTheme = next;
      syncUiState();
    });
  });

  // Contextual Table Bar actions
  root.querySelectorAll<HTMLButtonElement>('[data-ned-table]').forEach((btn) => {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-ned-table') ?? '';
      switch (act) {
        case 'addRowAfter': editor.chain().focus().addRowAfter().run(); break;
        case 'addColumnAfter': editor.chain().focus().addColumnAfter().run(); break;
        case 'deleteRow': editor.chain().focus().deleteRow().run(); break;
        case 'deleteColumn': editor.chain().focus().deleteColumn().run(); break;
        case 'toggleHeaderRow': editor.chain().focus().toggleHeaderRow().run(); break;
        case 'deleteTable': editor.chain().focus().deleteTable().run(); break;
      }
    });
  });

  // Find & Replace Bar
  function updateFindMatches(jump: boolean): void {
    const query = findQueryInput?.value ?? '';
    const matches = findEditorMatches(editor, query);
    if (matches.length === 0) {
      findActiveIdx = 0;
      highlightEditorMatches(editor, '');
      if (findCountEl) findCountEl.textContent = '0 / 0';
      return;
    }
    findActiveIdx = Math.min(findActiveIdx, matches.length - 1);
    if (findCountEl) findCountEl.textContent = `${findActiveIdx + 1} / ${matches.length}`;
    if (jump) selectEditorMatch(editor, matches[findActiveIdx]);
    highlightEditorMatches(editor, query, findActiveIdx);
  }

  findToggleBtn?.addEventListener('click', () => {
    findOpen = !findOpen;
    syncUiState();
    if (findOpen) {
      findQueryInput?.focus();
      updateFindMatches(false);
    } else {
      highlightEditorMatches(editor, '');
    }
  });

  findCloseBtn?.addEventListener('click', () => {
    findOpen = false;
    highlightEditorMatches(editor, '');
    syncUiState();
  });

  findQueryInput?.addEventListener('input', () => {
    findActiveIdx = 0;
    updateFindMatches(true);
  });

  findNextBtn?.addEventListener('click', () => {
    const matches = findEditorMatches(editor, findQueryInput?.value ?? '');
    if (matches.length === 0) return;
    findActiveIdx = (findActiveIdx + 1) % matches.length;
    updateFindMatches(true);
  });

  findPrevBtn?.addEventListener('click', () => {
    const matches = findEditorMatches(editor, findQueryInput?.value ?? '');
    if (matches.length === 0) return;
    findActiveIdx = (findActiveIdx - 1 + matches.length) % matches.length;
    updateFindMatches(true);
  });

  findDoOneBtn?.addEventListener('click', () => {
    const matches = findEditorMatches(editor, findQueryInput?.value ?? '');
    const target = matches[findActiveIdx] ?? matches[0];
    if (!target) return;
    replaceEditorMatch(editor, target, findReplaceInput?.value ?? '');
    updateFindMatches(true);
  });

  findDoAllBtn?.addEventListener('click', () => {
    replaceAllEditorMatches(editor, findQueryInput?.value ?? '', findReplaceInput?.value ?? '');
    updateFindMatches(false);
  });

  typewriterToggle?.addEventListener('click', () => {
    typewriterMode = !typewriterMode;
    syncUiState();
  });

  widthCycleBtn?.addEventListener('click', () => {
    const order: readonly NEditorWidth[] = ['narrow', 'standard', 'wide'];
    activeWidth = order[(order.indexOf(activeWidth) + 1) % order.length];
    syncUiState();
  });

  function loadPreset(presetId: string): void {
    const preset = editorPresetDocs.find((p) => p.id === presetId);
    if (!preset) return;
    activeMode = preset.defaultMode;
    showOutline = activeMode === 'typora';
    sourceMode = false;
    currentMarkdown = preset.markdown;
    editor.commands.setContent(markdownToHtml(currentMarkdown), { emitUpdate: false });
    if (sourceTextarea) sourceTextarea.value = currentMarkdown;
    if (presetSelect) presetSelect.value = preset.id;
    closeOverlays();
    closeAiPanel();
    syncUiState();
    renderOutline(editor);
    renderStats(editor);
    syncActiveToolbarButtons(editor);
  }

  presetSelect?.addEventListener('change', () => loadPreset(presetSelect.value));

  sidebarPresetLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('data-editor-nav-preset');
      if (!id) return;
      e.preventDefault();
      loadPreset(id);
    });
  });

  outlineToggle?.addEventListener('click', () => {
    showOutline = !showOutline;
    syncUiState();
  });

  focusToggle?.addEventListener('click', () => {
    focusMode = !focusMode;
    syncUiState();
  });

  sourceToggle?.addEventListener('click', () => {
    if (!sourceMode) {
      currentMarkdown = jsonDocToMarkdown(editor.getJSON());
      if (sourceTextarea) sourceTextarea.value = currentMarkdown;
      sourceMode = true;
      closeOverlays();
      closeAiPanel();
    } else {
      currentMarkdown = sourceTextarea?.value ?? currentMarkdown;
      editor.commands.setContent(markdownToHtml(currentMarkdown), { emitUpdate: false });
      sourceMode = false;
      renderOutline(editor);
    }
    syncUiState();
    renderStats(editor);
  });

  sourceTextarea?.addEventListener('input', () => {
    currentMarkdown = sourceTextarea.value;
    renderStats(editor);
  });

  copyMdBtn?.addEventListener('click', () => {
    const md = sourceMode && sourceTextarea ? sourceTextarea.value : jsonDocToMarkdown(editor.getJSON());
    navigator.clipboard?.writeText(md).then(() => {
      (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
        'Copied clean Markdown (including :::chart, :::flow, KaTeX & Toggles)!',
      );
    });
  });

  openSlashBtn?.addEventListener('click', () => {
    if (sourceMode) {
      sourceMode = false;
      syncUiState();
    }
    editor.chain().focus('end').insertContent('\n/').run();
    if (contentHostEl) contentHostEl.scrollTop = contentHostEl.scrollHeight;
    requestAnimationFrame(() => updateOverlays(editor));
  });

  openMentionBtn?.addEventListener('click', () => {
    if (sourceMode) {
      sourceMode = false;
      syncUiState();
    }
    editor.chain().focus('end').insertContent('\n@').run();
    if (contentHostEl) contentHostEl.scrollTop = contentHostEl.scrollHeight;
    requestAnimationFrame(() => updateOverlays(editor));
  });

  uploadImgBtn?.addEventListener('click', () => uploadImgInput?.click());

  uploadImgInput?.addEventListener('change', () => {
    const files = Array.from(uploadImgInput.files ?? []);
    if (files.length > 0) {
      if (sourceMode) {
        sourceMode = false;
        syncUiState();
      }
      void handleEditorImageFiles(editor, files);
      uploadImgInput.value = '';
    }
  });

  // ── Phase 4: Live Multi-Tab Collaboration (BroadcastChannel) & Peer Presence ──
  const sessionPeer = {
    id: `tab-${Math.floor(Math.random() * 100000)}`,
    name: 'You (Active Tab)',
    avatar: 'YO',
    color: '#6d28d9',
  };
  const collab = createBroadcastChannelCollabAdapter('neural-editor-studio', sessionPeer);

  function renderPeers(remotePeers: Array<{ name: string; avatar: string; color: string; cursorLabel?: string }>): void {
    if (!peerStackEl) return;
    const displayPeers = [
      sessionPeer,
      ...(remotePeers.length > 0
        ? remotePeers
        : [
            { name: 'Arthur · Reviewing Spec', avatar: 'AR', color: '#1d4ed8', cursorLabel: 'Reviewing' },
            { name: 'Marvin · Online', avatar: 'MM', color: '#047857', cursorLabel: 'Viewing' },
          ]),
    ];
    peerStackEl.innerHTML = displayPeers
      .map(
        (p) =>
          `<span class="n-ed-peer-avatar" style="background:${p.color};" title="${escapeHtml(p.name)}">${escapeHtml(p.avatar)}</span>`,
      )
      .join('');
  }

  collab.connect({
    onRemoteMarkdown: (remoteMd) => {
      if (sourceMode || remoteMd.trim() === currentMarkdown.trim()) return;
      suppressCollabBroadcast = true;
      currentMarkdown = remoteMd;
      editor.commands.setContent(markdownToHtml(remoteMd), { emitUpdate: false });
      suppressCollabBroadcast = false;
      renderOutline(editor);
      renderStats(editor);
    },
    onPeersChange: (list) => renderPeers(list),
    onStatusChange: (status) => {
      if (!presenceStatusEl) return;
      presenceStatusEl.setAttribute('data-status', status);
      presenceStatusEl.innerHTML = `<span class="n-ed-presence-dot" aria-hidden="true"></span>${status === 'synced' ? 'Live Sync (Multi-Tab)' : status === 'connecting' ? 'Connecting…' : 'Local'}`;
    },
  });
  renderPeers([]);

  // ── Phase 4: Inline Comments Sidebar ──
  function renderComments(): void {
    const openCount = commentThreads.filter((t) => !t.resolved).length;
    if (commentsCountBadge) commentsCountBadge.textContent = String(openCount);
    if (commentsCountHead) commentsCountHead.textContent = String(openCount);
    if (commentsSidebar) commentsSidebar.hidden = !showComments;
    commentsToggleBtn?.classList.toggle('is-active', showComments);
    if (!commentsListEl) return;

    if (commentThreads.length === 0) {
      commentsListEl.innerHTML =
        '<p class="n-ed-outline-empty">Select text and click 💬 in the Bubble Menu to add a comment.</p>';
      return;
    }

    commentsListEl.innerHTML = commentThreads
      .map(
        (t) => `
        <article class="n-ed-comment-card ${t.resolved ? 'is-resolved' : ''}">
          <div class="n-ed-comment-top">
            <span class="n-ed-comment-author">
              <span class="n-ed-peer-avatar" style="background:var(--ne-accent);">${escapeHtml(t.avatar)}</span>
              <strong>${escapeHtml(t.author)}</strong>
            </span>
            <div class="n-ed-comment-btns">
              <button type="button" class="n-ed-rich-btn" data-comment-resolve="${t.id}">${t.resolved ? 'Reopen' : 'Resolve'}</button>
              <button type="button" class="n-ed-ai-close" data-comment-del="${t.id}" aria-label="Delete">✕</button>
            </div>
          </div>
          <div class="n-ed-comment-quote">“${escapeHtml(t.quote)}”</div>
          <p class="n-ed-comment-body">${escapeHtml(t.text)}</p>
          ${t.replies.map((r) => `<div class="n-ed-comment-reply"><strong>${escapeHtml(r.author)}:</strong> ${escapeHtml(r.text)}</div>`).join('')}
        </article>`,
      )
      .join('');

    commentsListEl.querySelectorAll<HTMLButtonElement>('[data-comment-resolve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-comment-resolve');
        commentThreads = commentThreads.map((t) => (t.id === id ? { ...t, resolved: !t.resolved } : t));
        renderComments();
      });
    });

    commentsListEl.querySelectorAll<HTMLButtonElement>('[data-comment-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-comment-del');
        if (id) removeCommentMarkById(editor, id);
        commentThreads = commentThreads.filter((t) => t.id !== id);
        renderComments();
      });
    });

    commentsListEl.querySelectorAll<HTMLButtonElement>('[data-comment-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-comment-jump');
        if (id) jumpToCommentMark(editor, id);
      });
    });
  }

  commentsToggleBtn?.addEventListener('click', () => {
    showComments = !showComments;
    renderComments();
  });

  bubbleCommentBtn?.addEventListener('mousedown', (e) => e.preventDefault());
  bubbleCommentBtn?.addEventListener('click', () => {
    const { from, to } = editor.state.selection;
    if (to <= from) return;
    commentSelFrom = from;
    commentSelTo = to;
    const raw = editor.state.doc.textBetween(from, to, ' ').trim();
    commentDraftQuote = raw.length > 96 ? `${raw.slice(0, 93)}…` : raw;
    showComments = true;
    closeOverlays();
    if (commentQuoteEl) commentQuoteEl.textContent = `“${commentDraftQuote}”`;
    if (commentComposerForm) commentComposerForm.hidden = false;
    renderComments();
    commentInputEl?.focus();
  });

  commentCancelBtn?.addEventListener('click', () => {
    if (commentComposerForm) commentComposerForm.hidden = true;
    if (commentInputEl) commentInputEl.value = '';
  });

  commentComposerForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = commentInputEl?.value.trim() ?? '';
    if (!text) return;
    const id = `c-${++commentCounter}`;
    if (commentSelTo > commentSelFrom) {
      editor
        .chain()
        .focus()
        .setTextSelection({ from: commentSelFrom, to: commentSelTo })
        .setComment(id)
        .run();
    }
    commentThreads = [
      {
        id,
        quote: commentDraftQuote || 'Selected passage',
        author: 'You',
        avatar: 'YO',
        text,
        createdAt: new Date().toISOString(),
        resolved: false,
        replies: [],
      },
      ...commentThreads,
    ];
    if (commentInputEl) commentInputEl.value = '';
    if (commentComposerForm) commentComposerForm.hidden = true;
    renderComments();
  });

  // ── Phase 4: Production Exporters (.MD / .HTML / PDF) ──
  exportMdBtn?.addEventListener('click', () => {
    const md = sourceMode && sourceTextarea ? sourceTextarea.value : jsonDocToMarkdown(editor.getJSON());
    exportEditorMarkdown(document, md, 'neural-editor-spec.md');
    (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
      'Exported neural-editor-spec.md!',
    );
  });

  exportHtmlBtn?.addEventListener('click', () => {
    const md = sourceMode && sourceTextarea ? sourceTextarea.value : jsonDocToMarkdown(editor.getJSON());
    const isLight = document.documentElement.getAttribute('data-site-theme') === 'light';
    exportEditorHtml(document, md, 'neural-editor-spec.html', {
      title: 'Neural Editor Spec',
      theme: isLight ? 'light' : 'dark',
    });
    (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
      'Exported standalone neural-editor-spec.html!',
    );
  });

  exportPdfBtn?.addEventListener('click', () => {
    const md = sourceMode && sourceTextarea ? sourceTextarea.value : jsonDocToMarkdown(editor.getJSON());
    printEditorPdf(document, md, { title: 'Neural Editor Spec' });
  });

  window.addEventListener('beforeunload', () => collab.disconnect());

  if (presetSelect) presetSelect.value = initialPreset.id;
  syncUiState();
  renderOutline(editor);
  renderStats(editor);
  renderComments();
  syncActiveToolbarButtons(editor);
}
