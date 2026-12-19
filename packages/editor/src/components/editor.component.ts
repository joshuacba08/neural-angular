import { booleanAttribute, ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import type { AnyExtension, Editor } from '@tiptap/core';

import { DEFAULT_NEURAL_MENTIONS } from '../extensions/mention.extension.js';
import type {
  NEditorAiProvider,
  NEditorCollabAdapter,
  NEditorCommentThread,
  NEditorImageUploadHandler,
  NEditorJsonDoc,
  NEditorMentionItem,
  NEditorMode,
  NEditorSlashCommand,
  NEditorTheme,
  NEditorWidth,
} from '../types.js';
import { NEditorAiPanel } from './editor-ai-panel.component.js';
import { NEditorBlockHandle } from './editor-block-handle.component.js';
import { NEditorBubbleMenu } from './editor-bubble-menu.component.js';
import { NEditorCommentsPanel } from './editor-comments-panel.component.js';
import { NEditorContent } from './editor-content.component.js';
import { NEditorFindBar } from './editor-find-bar.component.js';
import { NEditorMentionMenu } from './editor-mention-menu.component.js';
import { NEditorOutline } from './editor-outline.component.js';
import { NEditorPresenceBar } from './editor-presence-bar.component.js';
import { NEditorRoot } from './editor-root.component.js';
import { NEditorSlashMenu } from './editor-slash-menu.component.js';
import { NEditorStatusBar } from './editor-status-bar.component.js';
import { NEditorTableMenu } from './editor-table-menu.component.js';
import { NEditorToolbar } from './editor-toolbar.component.js';

/**
 * Batteries-included drop-in Neural Editor (`<n-editor>`) uniting Typora's
 * distraction-free Markdown flow with Notion's slash/bubble/drag block modularity.
 *
 * For full layout customization, compose `<n-editor-root>` and its parts directly.
 */
@Component({
  selector: 'n-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NEditorRoot,
    NEditorToolbar,
    NEditorOutline,
    NEditorContent,
    NEditorPresenceBar,
    NEditorCommentsPanel,
    NEditorFindBar,
    NEditorTableMenu,
    NEditorBlockHandle,
    NEditorBubbleMenu,
    NEditorSlashMenu,
    NEditorMentionMenu,
    NEditorAiPanel,
    NEditorStatusBar,
  ],
  template: `
    <n-editor-root
      [(markdown)]="markdown"
      [(mode)]="mode"
      [(theme)]="theme"
      [(contentWidth)]="contentWidth"
      [(sourceMode)]="sourceMode"
      [(focusMode)]="focusMode"
      [(typewriterMode)]="typewriterMode"
      [(showOutline)]="showOutline"
      [(comments)]="comments"
      [(showComments)]="showComments"
      [placeholder]="placeholder()"
      [readOnly]="readOnly()"
      [showBlockHandle]="showBlockHandle()"
      [mentions]="mentions()"
      [uploadImage]="uploadImage()"
      [aiProvider]="aiProvider()"
      [collabAdapter]="collabAdapter()"
      [extensions]="extensions()"
      [slashCommands]="slashCommands()"
      (jsonChange)="jsonChange.emit($event)"
      (htmlChange)="htmlChange.emit($event)"
      (editorReady)="editorReady.emit($event)"
    >
      @if (showPresenceBar()) {
        <n-editor-presence-bar />
      }

      @if (mode() === 'classic' || showToolbar()) {
        <n-editor-toolbar />
      }

      <n-editor-table-menu />
      <n-editor-find-bar />

      <div class="n-ed-workspace">
        <n-editor-outline />
        <n-editor-content />
        <n-editor-comments-panel />
      </div>

      <n-editor-block-handle />
      <n-editor-bubble-menu />
      <n-editor-slash-menu />
      <n-editor-mention-menu />
      <n-editor-ai-panel />

      @if (showStatusBar()) {
        <n-editor-status-bar />
      }
    </n-editor-root>
  `,
})
export class NEditor {
  /** Content of the document, as Markdown. */
  readonly markdown = model<string>('');
  /** Layout and interaction preset. */
  readonly mode = model<NEditorMode>('typora');
  /** Editorial color & typography theme (`'auto'`, `'neural'`, `'paper'`, `'sepia'`, `'nord'`, or `'obsidian'`). */
  readonly theme = model<NEditorTheme>('auto');
  /** Editorial reading column width (`'narrow'`, `'standard'`, or `'wide'`). */
  readonly contentWidth = model<NEditorWidth>('standard');
  /** Shows the Markdown source instead of the formatted document. */
  readonly sourceMode = model<boolean>(false);
  /** Dims every block except the active one. */
  readonly focusMode = model<boolean>(false);
  /** Keeps the active line vertically centered while typing (Typora style). */
  readonly typewriterMode = model<boolean>(false);
  /** Shows the table of contents. */
  readonly showOutline = model<boolean>(true);
  /** Comment threads of the document. */
  readonly comments = model<NEditorCommentThread[]>([]);
  /** Shows the comments sidebar. */
  readonly showComments = model<boolean>(false);

  /** Text of an empty paragraph. */
  readonly placeholder = input<string>('Type "/ai" for AI, "/" for blocks, "@" to mention…');
  /** Prevents editing. */
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Shows the formatting toolbar. The `classic` mode always shows it. */
  readonly showToolbar = input(false, { transform: booleanAttribute });
  /** Shows the bar with collaborators, comments and export actions. */
  readonly showPresenceBar = input(false, { transform: booleanAttribute });
  /** Shows the word count, the reading time and the view switches. */
  readonly showStatusBar = input(true, { transform: booleanAttribute });
  /** Shows the handle to add, drag and change blocks. */
  readonly showBlockHandle = input(true, { transform: booleanAttribute });
  /** People or things offered after `@`. */
  readonly mentions = input<readonly NEditorMentionItem[]>(DEFAULT_NEURAL_MENTIONS);
  /** Uploads a pasted or dropped image and returns its URL. By default the image is embedded in the document. */
  readonly uploadImage = input<NEditorImageUploadHandler | undefined>(undefined);
  /** Connects the AI actions to a model. Without it they return sample text. */
  readonly aiProvider = input<NEditorAiProvider | undefined>(undefined);
  /** Synchronizes the document with other people. */
  readonly collabAdapter = input<NEditorCollabAdapter | undefined>(undefined);
  /** More Tiptap extensions. */
  readonly extensions = input<readonly AnyExtension[]>([]);
  /** More commands for the `/` menu. */
  readonly slashCommands = input<readonly NEditorSlashCommand[]>([]);

  /** Emits the document as ProseMirror JSON when it changes. */
  readonly jsonChange = output<NEditorJsonDoc>();
  /** Emits the document as HTML when it changes. */
  readonly htmlChange = output<string>();
  /** Emits the Tiptap editor once it exists in the browser. */
  readonly editorReady = output<Editor>();
}
