# @neuralangular/angular-editor

Complete **Typora-fluid + Notion-modular + AI-native** rich text and Markdown editor for Angular 22 powered by **Tiptap v3 (ProseMirror)** and **Angular Signals**.

Includes SSR-safe hydration, **6 built-in editorial themes** (`auto`, `neural`, `paper`, `sepia`, `nord`, `obsidian`), bidirectional Markdown source sync (XSS-sanitized URLs + escaped GFM table pipes + `<u>` underline round-trip), **Find & Replace** (`Ctrl/Cmd+Shift+H`), contextual **Table Bar**, interactive **Code Blocks** with language selector & 1-click copy, **Typewriter Mode**, reading column widths (`narrow` / `standard` / `wide`), 23 `/` Slash commands, floating Bubble Menu with **`✦ Ask AI`** and **`💬 Comment`**, left block drag handles (`+ ⋮⋮`), collapsible Toggles, 2–3 Column grids, `@mentions`, drop/paste Image uploads, lazy **KaTeX**, **Mermaid**, embedded **`<n-chart>`** & **`<n-flow>`** blocks, real-time collaboration adapters (`BroadcastChannel` + echo-safe **Yjs** bridge), inline comment threads with replies & jump-to-quote, and `.md` / `.html` / PDF exporters.

## Installation

```bash
pnpm add @neuralangular/angular-editor @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extensions @tiptap/extension-table @tiptap/extension-list @tiptap/extension-highlight @tiptap/extension-image @tiptap/extension-typography
```

Optional lazy renderers (only loaded in the browser when those blocks appear):

```bash
pnpm add katex mermaid echarts
```

Import the stylesheets in your global CSS:

```css
@import 'katex/dist/katex.min.css';
@import '@neuralangular/angular-editor/styles';
```

## Quick Start (Drop-in `<n-editor>`)

```ts
import { Component, signal } from '@angular/core';
import {
  NEditor,
  createBroadcastChannelCollabAdapter,
  createFetchSseAiProvider,
} from '@neuralangular/angular-editor';

@Component({
  standalone: true,
  imports: [NEditor],
  template: `
    <n-editor
      [(markdown)]="doc"
      [(mode)]="mode"
      [(theme)]="theme"
      [(contentWidth)]="width"
      [(typewriterMode)]="typewriter"
      [showPresenceBar]="true"
      [aiProvider]="aiProvider"
      [collabAdapter]="collab"
    />
  `,
})
export class SpecDocComponent {
  readonly mode = signal<'typora' | 'notion' | 'classic'>('typora');
  readonly theme = signal<'auto' | 'neural' | 'paper' | 'sepia' | 'nord' | 'obsidian'>('neural');
  readonly width = signal<'narrow' | 'standard' | 'wide'>('standard');
  readonly typewriter = signal(false);
  readonly doc = signal('# Neural Editor\n\nType /ai for AI streaming or / for 23 blocks.');
  readonly aiProvider = createFetchSseAiProvider('/api/ai/editor');
  readonly collab = createBroadcastChannelCollabAdapter('spec-room', {
    id: 'arthur',
    name: 'Arthur',
    avatar: 'AR',
    color: '#7b5cf6',
  });
}
```

## Compound Parts Composition

```html
<n-editor-root [(markdown)]="doc" mode="notion" [(theme)]="theme" [aiProvider]="aiProvider" [collabAdapter]="collab">
  <n-editor-presence-bar />    <!-- Live sync status, peer avatars, Comments & .MD/.HTML/PDF export -->
  <n-editor-toolbar />         <!-- Optional classic formatting bar -->
  <n-editor-table-menu />      <!-- Contextual Table bar (auto-appears when cursor is inside a table) -->
  <n-editor-find-bar />        <!-- Built-in Find & Replace (Ctrl/Cmd+Shift+H) -->

  <div class="n-ed-workspace">
    <n-editor-outline />       <!-- Typora collapsible TOC -->
    <n-editor-content />       <!-- ProseMirror surface + Markdown Source -->
    <n-editor-comments-panel /><!-- Inline comment threads, replies, jump-to-quote & resolve -->
  </div>

  <n-editor-block-handle />    <!-- Notion + ⋮⋮ drag & quick actions -->
  <n-editor-bubble-menu />     <!-- Selection bar + ✦ Ask AI + 💬 Comment -->
  <n-editor-slash-menu />      <!-- 23-block "/" command palette -->
  <n-editor-mention-menu />    <!-- "@" teammate autocomplete -->
  <n-editor-ai-panel />        <!-- Streaming /ai assistant with AbortSignal -->
  <n-editor-status-bar />      <!-- Word count, Focus, Typewriter, Width, Find & WYSIWYG ↔ Source -->
</n-editor-root>
```

## Forms

Import `NEditorFormsDirective` to use the editor with `formControl`, `formControlName` or `ngModel`. The value is the Markdown of the document. This entry needs `@angular/forms`.

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NEditor } from '@neuralangular/angular-editor';
import { NEditorFormsDirective } from '@neuralangular/angular-editor/forms';

@Component({
  selector: 'app-post-form',
  imports: [NEditor, NEditorFormsDirective, ReactiveFormsModule],
  template: `<n-editor ariaLabel="Post" [formControl]="post" />`,
})
export class PostForm {
  readonly post = new FormControl('', { nonNullable: true, validators: Validators.required });
}
```

A disabled control makes the document read-only.

## Languages

The texts are in English. `N_EDITOR_MESSAGES_ES` has them in Spanish, and any text can be changed:

```ts
import { N_EDITOR_MESSAGES_ES, provideNEditorMessages } from '@neuralangular/angular-editor';

export const appConfig = {
  providers: [provideNEditorMessages({ ...N_EDITOR_MESSAGES_ES, placeholder: 'Escribe tu informe…' })],
};
```

## Keyboard

On a Mac, use Cmd instead of Ctrl.

| Keys | Action |
| --- | --- |
| `/` and `@` | Open the menu of blocks or of people |
| Ctrl+K | Add, change or remove a link |
| Ctrl+Alt+M | Comment on the selection |
| Ctrl+Shift+H | Find and replace |
| Ctrl+Shift+M | Change between the document and its Markdown |
| Ctrl+Shift+F | Focus mode |
| Alt+F10 | Go to the toolbar. The arrow keys move through it, and Escape returns to the document |
| Alt+Shift+↑ or ↓ | Move the block |
| Tab and Shift+Tab in a code block | Indent or remove the indentation |
| Ctrl+Enter in a code block | Continue below the block |
| ← and → in a wide diagram or formula, and in wide code in read-only mode | Scroll it. Tab reaches it only when it does not fit |

## Images

Without `uploadImage`, images are saved inside the document as data URLs. If `uploadImage` fails, nothing is inserted and `(imageUploadError)` has the file and the error.

## AI

`createFetchSseAiProvider` reads plain text and server-sent events, including the formats of OpenAI and Gemini. Send the requests to your own server, so that your API key does not reach the browser. Without `aiProvider`, the editor does not show the AI actions. `createDemoNeuralAiProvider()` answers with a sample text, for demos.

## People

Typing `@` shows the people in `mentions`. Without them, there is no menu:

```html
<n-editor [mentions]="[{ id: '7', label: 'Eve Lee', handle: 'eve', role: 'Design', avatar: 'EL' }]" />
```

## Yjs Collaboration & Exporters

```ts
import * as Y from 'yjs';
import {
  createYjsCollabBridge,
  exportEditorHtml,
  exportEditorMarkdown,
  printEditorPdf,
} from '@neuralangular/angular-editor';

const ydoc = new Y.Doc();
const collab = createYjsCollabBridge({
  roomId: 'prod-spec',
  user: { id: 'u1', name: 'Arthur', avatar: 'AR', color: '#7b5cf6' },
  yText: ydoc.getText('markdown'),
});
```

The room keeps the text in Yjs, and only the letters that change are written, so two people can write in the same paragraph.

The `.html` and PDF files have the formulas, diagrams and charts as they are drawn in the editor. If you call `buildStandaloneExportHtml` yourself, pass `renderBlock` to draw them. Without it, the file has their source.

See [docs/editor/architecture.md](../../docs/editor/architecture.md) for architecture diagrams and portable Markdown block specs.
