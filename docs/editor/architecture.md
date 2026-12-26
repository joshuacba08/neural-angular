# Neural Editor — Architecture & Design Specification (`@neuralangular/angular-editor`)

`@neuralangular/angular-editor` (`v0.6.0`) is Neural Angular’s standalone, SSR-safe, **Typora-fluid + Notion-modular** rich text and Markdown editor built natively on **Tiptap v3 (ProseMirror)** and **Angular 22 Signals**.

## 1. High-Level Architecture

```mermaid
flowchart TD
  subgraph Host["Angular 22 Application (SSR + Browser)"]
    DropIn["<n-editor> (Drop-In)"]
    Root["<n-editor-root> (Signal Store)"]
    DropIn --> Root
    Root --> Pres["<n-editor-presence-bar>"]
    Root --> TB["<n-editor-toolbar>"]
    Root --> Out["<n-editor-outline>"]
    Root --> Cont["<n-editor-content>"]
    Root --> Com["<n-editor-comments-panel>"]
    Root --> Overlays["Block Handle / Bubble / Slash / @Mention / AI Panel"]
    Root --> Stat["<n-editor-status-bar>"]
  end

  subgraph Engine["Core Engine (packages/editor/src)"]
    Codec["Bidirectional Markdown Codec (SSR-Safe)"]
    PM["Tiptap v3 / ProseMirror Schema + Extensions"]
    Lazy["Lazy Browser Renderers (KaTeX, Mermaid, ECharts SVG)"]
    AI["NEditorAiProvider (AsyncIterable<string> + AbortSignal)"]
    Collab["NEditorCollabAdapter (BroadcastChannel / Yjs Bridge)"]
    Export["Exporters (.md / Standalone .html / Print PDF)"]
  end

  Cont -->|SSR Initial Paint| Codec
  Cont -->|afterNextRender| PM
  PM --> Lazy
  Root <--> Codec
  Overlays <--> AI
  Pres <--> Collab
  Pres --> Export
```

## 2. Package Boundaries & SSR Safety

- `@neuralangular/angular-editor` has **zero dependency** on `@neuralangular/angular-ssr` or `@neuralangular/angular-meta`.
- **SSR Initial Paint:** `<n-editor-content>` renders clean semantic HTML via pure TypeScript `markdownToHtml()` on the server.
- **Browser Hydration:** `new Editor(...)` mounts strictly inside `afterNextRender()`, and heavy visual renderers (**KaTeX**, **Mermaid**, **ECharts**) load lazily via dynamic `import()` only when those blocks exist in the document.
- **NodeView Safety:** All custom NodeViews (`NToggleExtension`, `NMathBlockExtension`, `NMermaidBlockExtension`, `NChartBlockExtension`, `NFlowBlockExtension`) derive their `Document` from ProseMirror’s `view.dom.ownerDocument` — never reading unguarded global `window` or `document`.

- **Forms:** `@neuralangular/angular-editor/forms` is a separate entry, so applications without `@angular/forms` do not load it.
- **Untrusted content:** The codec escapes HTML and only accepts safe link and image addresses. Mermaid runs with `securityLevel: 'strict'`, so a diagram cannot run code or have HTML.

### How the document changes from outside

A new value of `markdown`, a change from another person and a restored form all go through `applyMarkdown`. It compares the blocks and replaces only the ones that are different, so the cursor and the open menus stay where they are. These changes are not in the undo history of the person who writes.

`jsonDocToMarkdown(doc)` and `markdownToHtml(markdown)` must give the same document again. When Markdown cannot say something, such as bold that starts in the middle of a word, the codec writes the HTML tag. It accepts `u`, `strong`, `b`, `em`, `i`, `s`, `del` and `mark`.

## 3. Inline `/ai` Streaming Lifecycle

```mermaid
sequenceDiagram
  participant User
  participant Root as NEditorRoot (Signals)
  participant AI as NEditorAiProvider (SSE / Gemini / OpenAI)
  participant PM as ProseMirror View

  User->>Root: Type "/ai" or click "Ask AI" in Bubble Menu
  Root->>AI: provider({ action, prompt, selectionText, documentContext, signal })
  loop Token Stream
    AI-->>Root: AsyncIterable<string> chunk
    Root-->>User: Update aiPanelState().output + blinking cursor
  end
  alt User clicks Stop
    User->>Root: stopAiStream()
    Root->>AI: AbortController.abort()
  else User clicks Insert / Replace
    User->>Root: commitAiOutput('insert' | 'replace')
    Root->>PM: Single undo-safe transaction (markdownToHtml)
  end
```

## 4. Collaboration & Export Flows

```mermaid
flowchart LR
  Local["Local ProseMirror Tx"] -->|jsonDocToMarkdown| Adapter["NEditorCollabAdapter"]
  Adapter -->|Multi-tab Zero-Backend| BC["createBroadcastChannelCollabAdapter()"]
  Adapter -->|Enterprise CRDT| Yjs["createYjsCollabBridge(Y.Text + Awareness)"]
  Local --> Exporters["Exporters"]
  Exporters --> MD["exportEditorMarkdown (.md)"]
  Exporters --> HTML["buildStandaloneExportHtml (.html)"]
  Exporters --> PDF["printEditorPdf (Print / PDF)"]
```

## 5. Supported Blocks & Portable Markdown Syntax

| Block | Extension | Portable Markdown Syntax |
| --- | --- | --- |
| Callout (`info \| tip \| warning \| danger`) | `NCalloutExtension` | `:::tip\n...\n:::` |
| Collapsible Toggle | `NToggleExtension` | `:::toggle Title\n...\n:::` |
| 2–3 Column Grid | `NColumnsExtension` | `:::columns\n...\n|||\n...\n:::` |
| Inline `@mention` | `NMentionExtension` | `@handle` |
| Inline Comment Mark | `NCommentMarkExtension` | `<mark data-n-comment-id="...">` |
| Underline and formats inside a word | StarterKit | `<u>`, `<strong>`, `<em>`, `<s>`, `<mark>` |
| KaTeX Display Formula | `NMathBlockExtension` | `$$\n...\n$$` |
| Live Mermaid Diagram | `NMermaidBlockExtension` | ```` ```mermaid\n...\n``` ```` |
| Embedded Live `<n-chart>` | `NChartBlockExtension` | `:::chart\n{...}\n:::` |
| Embedded Live `<n-flow>` | `NFlowBlockExtension` | `:::flow\n{...}\n:::` |
