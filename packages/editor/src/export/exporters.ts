import { markdownToHtml } from '../markdown/markdown-codec.js';
import type { NEditorExportBlockRenderer, NEditorExportHtmlOptions } from '../types.js';

export type { NEditorExportBlockRenderer };

function escapeHtmlAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlTitle(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function decodeHtmlAttr(raw: string): string {
  return raw
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function applyBlockRenderer(html: string, renderBlock?: NEditorExportBlockRenderer): string {
  if (!renderBlock) return html;
  return html.replace(
    /<div\b([^>]*)\bdata-n-(math|mermaid|chart)="([^"]*)"([^>]*)>[\s\S]*?<\/div>/g,
    (full, _before, kind: 'math' | 'mermaid' | 'chart', encodedSource: string) => {
      const rendered = renderBlock(kind, decodeHtmlAttr(encodedSource));
      return rendered ? `<div class="n-ed-export-${kind}">${rendered}</div>` : full;
    },
  );
}

/**
 * Generates a clean, self-contained editorial HTML document (with Dark/Light CSS
 * and print-ready `@media print` styling) from Neural Editor Markdown source.
 * 100% SSR-safe: pure string transformation usable on both server and client.
 */
export function buildStandaloneExportHtml(
  markdown: string,
  options: NEditorExportHtmlOptions = {},
): string {
  const title = options.title ?? 'Neural Editor Document';
  const lang = escapeHtmlAttr(options.lang ?? 'en');
  const isLight = options.theme === 'light';
  const bodyHtml = applyBlockRenderer(markdownToHtml(markdown), options.renderBlock);

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtmlTitle(title)}</title>
  <style>
    :root {
      color-scheme: ${isLight ? 'light' : 'dark'};
      --bg: ${isLight ? '#ffffff' : '#0b0d17'};
      --surface: ${isLight ? '#f5f7fc' : '#131626'};
      --border: ${isLight ? 'rgba(15,18,36,0.12)' : 'rgba(255,255,255,0.12)'};
      --text: ${isLight ? '#0f1224' : '#f1f5f9'};
      --muted: ${isLight ? '#475569' : '#94a3b8'};
      --accent: ${isLight ? '#6741d9' : '#8b5cf6'};
    }
    body {
      margin: 0;
      padding: 40px 24px 72px;
      background: var(--bg);
      color: var(--text);
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
      line-height: 1.7;
    }
    main { max-width: 780px; margin: 0 auto; }
    h1, h2, h3 { letter-spacing: -0.025em; line-height: 1.25; }
    h2 { border-bottom: 1px solid var(--border); padding-bottom: 6px; margin-top: 2em; }
    code {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 0.88em;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--surface);
      color: var(--accent);
    }
    pre {
      padding: 14px 16px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface);
      overflow-x: auto;
    }
    pre code { padding: 0; background: transparent; color: var(--text); }
    blockquote {
      margin: 1.2em 0;
      padding: 6px 0 6px 16px;
      border-left: 3px solid var(--accent);
      color: var(--muted);
    }
    aside[data-n-callout] {
      padding: 12px 16px;
      border-radius: 12px;
      border: 1px solid var(--border);
      border-left: 4px solid var(--accent);
      background: var(--surface);
      margin: 1.2em 0;
    }
    table { width: 100%; border-collapse: collapse; margin: 1.2em 0; }
    th, td { border: 1px solid var(--border); padding: 9px 12px; text-align: left; }
    th { background: var(--surface); }
    .n-ed-columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .n-ed-column { padding: 12px 14px; border: 1px solid var(--border); border-radius: 10px; }
    .n-ed-mention { color: var(--accent); font-weight: 600; }
    @media print {
      body { background: #ffffff; color: #0f172a; padding: 0; }
      pre, aside, th { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <main>
${bodyHtml}
  </main>
</body>
</html>`;
}

/** Triggers a clean browser file download (`.md` or `.html`) using the provided Document reference. */
export function downloadEditorFile(
  doc: Document | null | undefined,
  content: string,
  filename: string,
  mimeType: string,
): boolean {
  if (!doc || typeof Blob === 'undefined' || typeof URL === 'undefined') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = doc.createElement('a');
  link.href = url;
  link.download = filename;
  doc.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}

/** Downloads the current document as clean portable Markdown (`.md`). */
export function exportEditorMarkdown(
  doc: Document | null | undefined,
  markdown: string,
  filename = 'neural-document.md',
): boolean {
  return downloadEditorFile(doc, markdown, filename, 'text/markdown;charset=utf-8');
}

/** Downloads the current document as a self-contained styled HTML file (`.html`). */
export function exportEditorHtml(
  doc: Document | null | undefined,
  markdown: string,
  filename = 'neural-document.html',
  options?: NEditorExportHtmlOptions,
): boolean {
  const html = buildStandaloneExportHtml(markdown, options);
  return downloadEditorFile(doc, html, filename, 'text/html;charset=utf-8');
}

/** Opens a print-optimized view of the document for 1-click PDF export via browser print dialog. */
export function printEditorPdf(
  doc: Document | null | undefined,
  markdown: string,
  options?: NEditorExportHtmlOptions,
): boolean {
  const view = doc?.defaultView;
  if (!view) return false;
  const html = buildStandaloneExportHtml(markdown, { ...options, theme: 'light' });
  const popup = view.open('', '_blank', 'width=920,height=780');
  if (!popup) return false;
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  popup.focus();
  popup.print();
  return true;
}
