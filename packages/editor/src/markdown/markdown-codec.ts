import type { JSONContent } from '@tiptap/core';

import type { NEditorHeadingItem, NEditorStats } from '../types.js';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(raw: string): string {
  return escapeHtml(raw).replace(/\n/g, '&#10;');
}

/** Blocks unsafe URI schemes (e.g. `javascript:`, `vbscript:`, `data:text/html`). */
export function sanitizeEditorUrl(raw: string, allowImageData = false): string {
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  const lower = trimmed.toLowerCase().replace(/[\u0000-\u001f\s]+/g, '');
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('mailto:') || lower.startsWith('/') || lower.startsWith('#') || lower.startsWith('./') || lower.startsWith('../')) {
    return trimmed;
  }
  if (allowImageData && lower.startsWith('data:image/')) {
    return trimmed;
  }
  return '#';
}

function renderInlineMarkdown(text: string): string {
  let out = escapeHtml(text);
  // Inline code first so markers inside backticks stay literal
  const codeSlots: string[] = [];
  out = out.replace(/`([^`]+)`/g, (_m, code: string) => {
    const idx = codeSlots.push(`<code>${code}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });

  // Images: ![alt](src)
  out = out.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_m, alt: string, src: string) =>
      `<img src="${escapeAttr(sanitizeEditorUrl(src, true))}" alt="${alt}" class="n-ed-image" />`,
  );
  // Links: [label](href)
  out = out.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_m, label: string, href: string) =>
      `<a href="${escapeAttr(sanitizeEditorUrl(href))}" target="_blank" rel="noopener noreferrer nofollow">${label}</a>`,
  );
  // Underline <u>text</u>
  out = out.replace(/&lt;u&gt;([\s\S]+?)&lt;\/u&gt;/g, '<u>$1</u>');
  // Highlight ==text==
  out = out.replace(/==([^=]+)==/g, '<mark>$1</mark>');
  // Bold + Italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  // Strikethrough
  out = out.replace(/~~([^~]+)~~/g, '<s>$1</s>');
  // Italic
  out = out.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
  // Inline @mentions (word boundary before @ so emails aren't matched)
  out = out.replace(
    /(^|[\s(])@([a-zA-Z0-9_-]{2,30})\b/g,
    (_m, prefix: string, handle: string) =>
      `${prefix}<span data-n-mention="" data-id="${handle}" data-handle="${handle}" data-label="${handle}" class="n-ed-mention">@${handle}</span>`,
  );

  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx: string) => codeSlots[Number(idx)] ?? '');
  return out;
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
}

function splitTableRow(line: string): string[] {
  const placeholder = '\u0000PIPE\u0000';
  return line
    .trim()
    .replace(/\\\|/g, placeholder)
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.replace(new RegExp(placeholder, 'g'), '|').trim());
}

/**
 * Pure SSR-safe Markdown → HTML converter calibrated for Neural Editor's ProseMirror schema
 * (supports GFM tables, task lists, `:::tone` callouts, `:::toggle` blocks, `:::columns` grids,
 * `$$` KaTeX math blocks, ```` ```mermaid ```` diagrams, `@mentions`, headings, quotes, and images).
 */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Display Math Block $$ ... $$
    if (trimmed.startsWith('$$')) {
      const singleLine = /^\$\$(.+)\$\$\s*$/.exec(trimmed);
      if (singleLine) {
        const latex = singleLine[1].trim();
        html.push(
          `<div data-n-math="" data-latex="${escapeAttr(latex)}" class="n-ed-math"><code class="n-ed-math-fallback">${escapeHtml(latex)}</code></div>`,
        );
        i++;
        continue;
      }
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && (lines[i] ?? '').trim() !== '$$') {
        mathLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      const latex = mathLines.join('\n').trim();
      html.push(
        `<div data-n-math="" data-latex="${escapeAttr(latex)}" class="n-ed-math"><code class="n-ed-math-fallback">${escapeHtml(latex)}</code></div>`,
      );
      continue;
    }

    // Fenced code block ```lang (special-cases ```mermaid as live NMermaidBlock)
    const fenceMatch = /^```(\w+)?\s*$/.exec(trimmed);
    if (fenceMatch) {
      const lang = (fenceMatch[1] ?? '').toLowerCase();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test((lines[i] ?? '').trim())) {
        codeLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      const body = codeLines.join('\n');
      if (lang === 'mermaid') {
        html.push(
          `<div data-n-mermaid="" data-code="${escapeAttr(body)}" class="n-ed-mermaid"><pre><code class="language-mermaid">${escapeHtml(body)}</code></pre></div>`,
        );
      } else {
        const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
        html.push(`<pre><code${cls}>${escapeHtml(body)}</code></pre>`);
      }
      continue;
    }

    // Toggle block :::toggle Summary ... :::
    const toggleMatch = /^:::toggle(?:\s+(.*))?$/.exec(trimmed);
    if (toggleMatch) {
      const summary = (toggleMatch[1] ?? 'Toggle details').trim() || 'Toggle details';
      const innerLines: string[] = [];
      i++;
      while (i < lines.length && (lines[i] ?? '').trim() !== ':::') {
        innerLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      const innerHtml = markdownToHtml(innerLines.join('\n')) || '<p></p>';
      html.push(
        `<div data-n-toggle="" data-summary="${escapeAttr(summary)}" data-open="true" class="n-ed-toggle">${innerHtml}</div>`,
      );
      continue;
    }

    // Multi-column block :::columns ... ||| ... :::
    if (/^:::columns\s*$/.test(trimmed)) {
      const colChunks: string[][] = [[]];
      i++;
      while (i < lines.length && (lines[i] ?? '').trim() !== ':::') {
        const cur = lines[i] ?? '';
        if (cur.trim() === '|||') {
          colChunks.push([]);
        } else {
          colChunks[colChunks.length - 1].push(cur);
        }
        i++;
      }
      if (i < lines.length) i++;
      while (colChunks.length < 2) colChunks.push(['']);
      const normalized = colChunks.slice(0, 3);
      const colsHtml = normalized
        .map((chunk) => `<div data-n-column="" class="n-ed-column">${markdownToHtml(chunk.join('\n')) || '<p></p>'}</div>`)
        .join('');
      html.push(
        `<div data-n-columns="" data-cols="${normalized.length}" class="n-ed-columns n-ed-columns--${normalized.length}">${colsHtml}</div>`,
      );
      continue;
    }

    // Embedded Live Chart block :::chart ... :::
    if (/^:::chart\s*$/.test(trimmed)) {
      const jsonLines: string[] = [];
      i++;
      while (i < lines.length && (lines[i] ?? '').trim() !== ':::') {
        jsonLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      const specRaw = jsonLines.join('\n').trim();
      html.push(
        `<div data-n-chart-block="" data-spec="${escapeAttr(specRaw)}" class="n-ed-embed n-ed-embed--chart"><div class="n-ed-embed-ssr">Embedded Neural Chart</div></div>`,
      );
      continue;
    }

    // Embedded Live Flow block :::flow ... :::
    if (/^:::flow\s*$/.test(trimmed)) {
      const jsonLines: string[] = [];
      i++;
      while (i < lines.length && (lines[i] ?? '').trim() !== ':::') {
        jsonLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      const specRaw = jsonLines.join('\n').trim();
      html.push(
        `<div data-n-flow-block="" data-spec="${escapeAttr(specRaw)}" class="n-ed-embed n-ed-embed--flow"><div class="n-ed-embed-ssr">Embedded Neural Flow</div></div>`,
      );
      continue;
    }

    // Callout block :::info|tip|warning|danger ... :::
    const calloutMatch = /^:::(info|tip|warning|danger)\s*$/.exec(trimmed);
    if (calloutMatch) {
      const tone = calloutMatch[1] ?? 'info';
      const innerLines: string[] = [];
      i++;
      while (i < lines.length && (lines[i] ?? '').trim() !== ':::') {
        innerLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      const innerHtml = markdownToHtml(innerLines.join('\n')) || '<p></p>';
      html.push(
        `<aside data-n-callout="" data-tone="${tone}" class="n-ed-callout n-ed-callout--${tone}" role="note">${innerHtml}</aside>`,
      );
      continue;
    }

    // Standalone image line
    const imgLine = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(trimmed);
    if (imgLine) {
      html.push(
        `<img src="${escapeAttr(sanitizeEditorUrl(imgLine[2], true))}" alt="${escapeAttr(imgLine[1])}" class="n-ed-image" />`,
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(---|\*\*\*|___)\s*$/.test(trimmed)) {
      html.push('<hr />');
      i++;
      continue;
    }

    // Headings # .. ####
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      html.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    // GFM Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1] ?? '')) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().includes('|')) {
        bodyRows.push(splitTableRow(lines[i] ?? ''));
        i++;
      }
      const headHtml = `<tr>${headers.map((h) => `<th><p>${renderInlineMarkdown(h)}</p></th>`).join('')}</tr>`;
      const bodyHtml = bodyRows
        .map(
          (row) =>
            `<tr>${headers.map((_h, idx) => `<td><p>${renderInlineMarkdown(row[idx] ?? '')}</p></td>`).join('')}</tr>`,
        )
        .join('');
      html.push(`<table class="n-ed-table"><tbody>${headHtml}${bodyHtml}</tbody></table>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i++;
      }
      html.push(`<blockquote>${markdownToHtml(quoteLines.join('\n'))}</blockquote>`);
      continue;
    }

    // Task list - [ ] or - [x]
    if (/^[-*]\s+\[( |x|X)\]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+\[( |x|X)\]\s+/.test((lines[i] ?? '').trim())) {
        const m = /^[-*]\s+\[( |x|X)\]\s+(.*)$/.exec((lines[i] ?? '').trim());
        const checked = m?.[1]?.toLowerCase() === 'x';
        items.push(
          `<li data-type="taskItem" data-checked="${checked ? 'true' : 'false'}"><label><input type="checkbox"${checked ? ' checked="checked"' : ''} /><span></span></label><div><p>${renderInlineMarkdown(m?.[2] ?? '')}</p></div></li>`,
        );
        i++;
      }
      html.push(`<ul data-type="taskList" class="n-ed-task-list">${items.join('')}</ul>`);
      continue;
    }

    // Bullet list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test((lines[i] ?? '').trim())) {
        const text = (lines[i] ?? '').trim().replace(/^[-*+]\s+/, '');
        items.push(`<li><p>${renderInlineMarkdown(text)}</p></li>`);
        i++;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        const text = (lines[i] ?? '').trim().replace(/^\d+\.\s+/, '');
        items.push(`<li><p>${renderInlineMarkdown(text)}</p></li>`);
        i++;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() !== '' &&
      !/^(#{1,4}\s|```|:::|\$\$|>|[-*+]\s|\d+\.\s|---|\*\*\*|___)/.test((lines[i] ?? '').trim())
    ) {
      paraLines.push((lines[i] ?? '').trim());
      i++;
    }
    html.push(`<p>${renderInlineMarkdown(paraLines.join(' '))}</p>`);
  }

  return html.join('\n');
}

function serializeInline(nodes: readonly JSONContent[] | undefined): string {
  if (!nodes || nodes.length === 0) return '';
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '  \n';
      if (node.type === 'mention') {
        const handle = String(node.attrs?.['handle'] ?? node.attrs?.['id'] ?? 'user');
        return `@${handle}`;
      }
      if (node.type === 'image') {
        const src = String(node.attrs?.['src'] ?? '');
        const alt = String(node.attrs?.['alt'] ?? '');
        return `![${alt}](${src})`;
      }
      if (node.type !== 'text') {
        return serializeInline(node.content);
      }

      let text = node.text ?? '';
      const marks = node.marks ?? [];
      for (const mark of marks) {
        switch (mark.type) {
          case 'code':
            text = `\`${text}\``;
            break;
          case 'bold':
            text = `**${text}**`;
            break;
          case 'italic':
            text = `*${text}*`;
            break;
          case 'strike':
            text = `~~${text}~~`;
            break;
          case 'underline':
            text = `<u>${text}</u>`;
            break;
          case 'highlight':
            text = `==${text}==`;
            break;
          case 'link': {
            const href = String(mark.attrs?.['href'] ?? '');
            text = `[${text}](${href})`;
            break;
          }
          default:
            break;
        }
      }
      return text;
    })
    .join('');
}

function serializeBlock(node: JSONContent, indent = ''): string {
  switch (node.type) {
    case 'doc':
      return (node.content ?? [])
        .map((child) => serializeBlock(child, indent))
        .filter((chunk) => chunk !== '')
        .join('\n\n');

    case 'heading': {
      const level = Math.min(4, Math.max(1, Number(node.attrs?.['level'] ?? 1)));
      return `${'#'.repeat(level)} ${serializeInline(node.content)}`;
    }

    case 'paragraph':
      return `${indent}${serializeInline(node.content)}`;

    case 'horizontalRule':
      return '---';

    case 'blockquote': {
      const inner = (node.content ?? []).map((c) => serializeBlock(c)).join('\n\n');
      return inner
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
    }

    case 'callout': {
      const tone = String(node.attrs?.['tone'] ?? 'info');
      const inner = (node.content ?? []).map((c) => serializeBlock(c)).join('\n\n');
      return `:::${tone}\n${inner}\n:::`;
    }

    case 'toggle': {
      const summary = String(node.attrs?.['summary'] ?? 'Toggle details');
      const inner = (node.content ?? []).map((c) => serializeBlock(c)).join('\n\n');
      return `:::toggle ${summary}\n${inner}\n:::`;
    }

    case 'columns': {
      const colStrings = (node.content ?? []).map((col) =>
        (col.content ?? []).map((c) => serializeBlock(c)).join('\n\n'),
      );
      return `:::columns\n${colStrings.join('\n|||\n')}\n:::`;
    }

    case 'mathBlock': {
      const latex = String(node.attrs?.['latex'] ?? '');
      return `$$\n${latex}\n$$`;
    }

    case 'mermaidBlock': {
      const code = String(node.attrs?.['code'] ?? '');
      return `\`\`\`mermaid\n${code}\n\`\`\``;
    }

    case 'chartBlock': {
      const spec = String(node.attrs?.['spec'] ?? '{}');
      return `:::chart\n${spec}\n:::`;
    }

    case 'flowBlock': {
      const spec = String(node.attrs?.['spec'] ?? '{}');
      return `:::flow\n${spec}\n:::`;
    }

    case 'codeBlock': {
      const lang = String(node.attrs?.['language'] ?? '');
      const code = (node.content ?? []).map((c) => c.text ?? '').join('');
      return `\`\`\`${lang}\n${code}\n\`\`\``;
    }

    case 'bulletList':
      return (node.content ?? [])
        .map((item) => {
          const text = (item.content ?? [])
            .map((c) => serializeBlock(c))
            .join('\n  ');
          return `${indent}- ${text}`;
        })
        .join('\n');

    case 'orderedList':
      return (node.content ?? [])
        .map((item, idx) => {
          const text = (item.content ?? [])
            .map((c) => serializeBlock(c))
            .join('\n   ');
          return `${indent}${idx + 1}. ${text}`;
        })
        .join('\n');

    case 'taskList':
      return (node.content ?? [])
        .map((item) => {
          const checked = Boolean(item.attrs?.['checked']);
          const text = (item.content ?? [])
            .map((c) => serializeBlock(c))
            .join('\n  ');
          return `${indent}- [${checked ? 'x' : ' '}] ${text}`;
        })
        .join('\n');

    case 'table': {
      const rows = (node.content ?? []).map((row) =>
        (row.content ?? []).map((cell) =>
          (cell.content ?? [])
            .map((c) => serializeInline(c.content))
            .join(' ')
            .replace(/\|/g, '\\|'),
        ),
      );
      if (rows.length === 0) return '';
      const head = rows[0] ?? [];
      const sep = head.map(() => '---');
      const lines = [
        `| ${head.join(' | ')} |`,
        `| ${sep.join(' | ')} |`,
        ...rows.slice(1).map((r) => `| ${r.join(' | ')} |`),
      ];
      return lines.join('\n');
    }

    case 'image': {
      const src = String(node.attrs?.['src'] ?? '');
      const alt = String(node.attrs?.['alt'] ?? '');
      return `![${alt}](${src})`;
    }

    default:
      return (node.content ?? []).map((c) => serializeBlock(c, indent)).join('\n');
  }
}

/** Serializes a ProseMirror/Tiptap JSON document back to clean Markdown source. */
export function jsonDocToMarkdown(doc: JSONContent | null | undefined): string {
  if (!doc) return '';
  return serializeBlock(doc).trim();
}

/** Extracts plain-text document metrics (SSR-safe, works from Markdown or plain text). */
export function computeEditorStats(plainText: string, headingCount = 0): NEditorStats {
  const cleaned = plainText.trim();
  const words = cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0;
  const characters = plainText.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(words / 220));
  return {
    words,
    characters,
    readingTimeMinutes,
    headings: headingCount,
  };
}

/** Extracts outline heading items directly from a Markdown string (SSR fallback). */
export function extractMarkdownHeadings(markdown: string): NEditorHeadingItem[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const items: NEditorHeadingItem[] = [];
  let inFence = false;

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (line.startsWith('```') || line === '$$') {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    const m = /^(#{1,4})\s+(.+)$/.exec(line);
    if (m) {
      const level = m[1].length as 1 | 2 | 3 | 4;
      const text = m[2].replace(/[*_`~]/g, '').trim();
      items.push({
        id: `h-${idx}-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        level,
        text,
        pos: idx,
      });
    }
  });

  return items;
}
