import type { JSONContent } from '@tiptap/core';

import type { NEditorHeadingItem, NEditorStats } from '../types.js';
import {
  escapeAttr,
  escapeHtml,
  renderInlineMarkdown,
  serializeImage,
  serializeInline,
} from './inline-markdown.js';

export { sanitizeEditorUrl } from './inline-markdown.js';

const CALLOUT = /^:::(info|tip|warning|danger)$/;
const TOGGLE = /^:::toggle(?:\s+(.*))?$/;
const CONTAINER = /^:::(?:(?:info|tip|warning|danger|columns|chart|flow)$|toggle(?:\s|$))/;
const FENCE = /^(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/;
const HEADING = /^(#{1,6})\s+(.*?)(?:\s+#+)?$/;
const RULE = /^(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/;
const LIST_ITEM = /^(\s*)([-*+]|\d{1,9}[.)])(?:(\s+)(.*))?$/;
const TASK = /^\[([ xX])\](?:\s+(.*))?$/;

const indentOf = (line: string): number =>
  (/^\s*/.exec(line)?.[0] ?? '').replace(/\t/g, '    ').length;

/** Removes up to `size` columns of indentation. */
function outdent(line: string, size: number): string {
  const spaces = (/^\s*/.exec(line)?.[0] ?? '').replace(/\t/g, '    ');
  return ' '.repeat(Math.max(0, spaces.length - size)) + line.trimStart();
}

const closesFence = (line: string, fence: string): boolean => {
  const text = line.trim();
  return text.length >= fence.length && text === fence.charAt(0).repeat(text.length);
};

/** Reads the lines up to the `:::` that closes a container, with what it has inside. */
function readContainer(lines: readonly string[], start: number): { body: string[]; next: number } {
  const body: string[] = [];
  let depth = 0;
  let fence = '';
  let i = start;
  for (; i < lines.length; i++) {
    const line = lines[i] ?? '';
    const text = line.trim();
    if (fence) {
      if (closesFence(text, fence)) fence = '';
    } else if (FENCE.test(text)) {
      fence = FENCE.exec(text)?.[1] ?? '';
    } else if (CONTAINER.test(text)) {
      depth++;
    } else if (text === ':::') {
      if (depth === 0) return { body, next: i + 1 };
      depth--;
    }
    body.push(line);
  }
  return { body, next: i };
}

/** Separates the columns at the `|||` lines that are not inside another block. */
function splitColumns(body: readonly string[]): string[][] {
  const columns: string[][] = [[]];
  let depth = 0;
  let fence = '';
  for (const line of body) {
    const text = line.trim();
    if (fence) {
      if (closesFence(text, fence)) fence = '';
    } else if (FENCE.test(text)) {
      fence = FENCE.exec(text)?.[1] ?? '';
    } else if (CONTAINER.test(text)) {
      depth++;
    } else if (text === ':::') {
      depth--;
    } else if (text === '|||' && depth === 0) {
      columns.push([]);
      continue;
    }
    columns[columns.length - 1]?.push(line);
  }
  while (columns.length < 2) columns.push([]);
  // The editor has up to three columns. The rest stay in the last one.
  return [...columns.slice(0, 2), ...(columns.length > 2 ? [columns.slice(2).flat()] : [])];
}

function splitTableRow(line: string): string[] {
  const cells: string[] = [''];
  const text = line.trim().replace(/^\|/, '');
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\' && text[i + 1] === '|') {
      cells[cells.length - 1] += '|';
      i++;
    } else if (text[i] === '|') {
      cells.push('');
    } else {
      cells[cells.length - 1] += text[i];
    }
  }
  if (cells.length > 1 && !cells[cells.length - 1]?.trim()) cells.pop();
  return cells.map((cell) => cell.trim());
}

function isTableStart(lines: readonly string[], index: number): boolean {
  const separator = (lines[index + 1] ?? '').trim();
  return (
    (lines[index] ?? '').includes('|') &&
    separator.includes('|') &&
    /^\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?$/.test(separator) &&
    splitTableRow(lines[index] ?? '').length === splitTableRow(separator).length
  );
}

/** Whether a line ends the paragraph before it. */
function interruptsParagraph(lines: readonly string[], index: number): boolean {
  const text = (lines[index] ?? '').trim();
  const item = LIST_ITEM.exec(text);
  return (
    !text ||
    text.startsWith(':::') ||
    FENCE.test(text) ||
    HEADING.test(text) ||
    RULE.test(text) ||
    text.startsWith('$$') ||
    text.startsWith('>') ||
    Boolean(item?.[4] && !/^(?!1[.)])\d/.test(item[2] ?? '')) ||
    isTableStart(lines, index)
  );
}

interface ListItem {
  lines: string[];
  checked: boolean | null;
}

/** Reads a list with its nested content. */
function readList(
  lines: readonly string[],
  start: number,
): { items: ListItem[]; ordered: boolean; first: number; next: number } {
  const head = LIST_ITEM.exec(lines[start] ?? '') as RegExpExecArray;
  const marker = head[2] ?? '-';
  const ordered = /\d/.test(marker);
  const kind = marker.slice(-1);
  const isTask = !ordered && TASK.test(head[4] ?? '');
  const base = indentOf(lines[start] ?? '');
  const items: ListItem[] = [];
  let i = start;

  const itemAt = (index: number): RegExpExecArray | null => {
    const line = lines[index] ?? '';
    const match = LIST_ITEM.exec(line);
    if (!match || RULE.test(line.trim())) return null;
    if ((match[2] ?? '').slice(-1) !== kind || Math.abs(indentOf(line) - base) > 1) return null;
    return (!ordered && TASK.test(match[4] ?? '')) === isTask ? match : null;
  };

  while (i < lines.length) {
    const match = itemAt(i);
    if (!match) break;
    const task = isTask ? TASK.exec(match[4] ?? '') : null;
    const width = base + (match[2] ?? '').length + 1;
    const body = [task ? (task[2] ?? '') : (match[4] ?? '')];
    let fence = FENCE.exec((body[0] ?? '').trim())?.[1] ?? '';
    i++;

    while (i < lines.length) {
      const line = lines[i] ?? '';
      const text = line.trim();
      if (!text) {
        // A blank line stays in the item if more of the item follows.
        let after = i;
        while (after < lines.length && !(lines[after] ?? '').trim()) after++;
        if (after >= lines.length || indentOf(lines[after] ?? '') < base + 2) break;
        body.push('');
        i++;
        continue;
      }
      const inside = indentOf(line) >= base + 2;
      const continues =
        !fence &&
        Boolean(body[body.length - 1]?.trim()) &&
        !LIST_ITEM.test(line) &&
        !interruptsParagraph(lines, i);
      if (!inside && !continues) break;
      const inner = outdent(line, Math.min(width, indentOf(line)));
      if (fence) {
        if (closesFence(inner, fence)) fence = '';
      } else {
        fence = FENCE.exec(inner.trim())?.[1] ?? '';
      }
      body.push(inner);
      i++;
    }

    items.push({ lines: body, checked: task ? task[1] !== ' ' : null });
    let after = i;
    while (after < lines.length && !(lines[after] ?? '').trim()) after++;
    if (after > i && itemAt(after)) i = after;
  }

  return { items, ordered, first: ordered ? Number.parseInt(marker, 10) : 1, next: i };
}

function renderList(list: ReturnType<typeof readList>): string {
  const isTask = list.items[0]?.checked !== null;
  const items = list.items
    .map(({ lines, checked }) => {
      const content = renderBlocks(lines) || '<p></p>';
      if (checked === null) return `<li>${content}</li>`;
      return `<li data-type="taskItem" data-checked="${checked}"><label><input type="checkbox"${checked ? ' checked="checked"' : ''} /><span></span></label><div>${content}</div></li>`;
    })
    .join('');
  if (isTask) return `<ul data-type="taskList" class="n-ed-task-list">${items}</ul>`;
  if (!list.ordered) return `<ul>${items}</ul>`;
  return `<ol${list.first === 1 ? '' : ` start="${list.first}"`}>${items}</ol>`;
}

function mathHtml(latex: string): string {
  return `<div data-n-math="" data-latex="${escapeAttr(latex)}" class="n-ed-math"><code class="n-ed-math-fallback">${escapeHtml(latex)}</code></div>`;
}

function renderTable(lines: readonly string[], start: number): { html: string; next: number } {
  const headers = splitTableRow(lines[start] ?? '');
  const aligns = splitTableRow(lines[start + 1] ?? '').map((cell) => {
    if (/^:-+:$/.test(cell)) return ' style="text-align: center"';
    if (/^-+:$/.test(cell)) return ' style="text-align: right"';
    return /^:-+$/.test(cell) ? ' style="text-align: left"' : '';
  });
  const cell = (tag: string, text: string, column: number) =>
    `<${tag}${aligns[column] ?? ''}><p>${renderInlineMarkdown(text)}</p></${tag}>`;
  let html = `<tr>${headers.map((text, column) => cell('th', text, column)).join('')}</tr>`;
  let i = start + 2;
  while (i < lines.length && (lines[i] ?? '').includes('|') && (lines[i] ?? '').trim() !== '|||') {
    const row = splitTableRow(lines[i] ?? '');
    html += `<tr>${headers.map((_, column) => cell('td', row[column] ?? '', column)).join('')}</tr>`;
    i++;
  }
  return { html: `<table class="n-ed-table"><tbody>${html}</tbody></table>`, next: i };
}

/** Every branch moves `i`, so the text of a document can never block the page. */
function renderBlocks(lines: readonly string[]): string {
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const text = line.trim();

    if (!text) {
      i++;
      continue;
    }

    if (text.startsWith('$$')) {
      const single = /^\$\$(.+)\$\$$/.exec(text);
      if (single) {
        html.push(mathHtml((single[1] ?? '').trim()));
        i++;
        continue;
      }
      const body = [text.slice(2)];
      i++;
      while (i < lines.length && !(lines[i] ?? '').trimEnd().endsWith('$$')) {
        body.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) body.push((lines[i] ?? '').trimEnd().slice(0, -2));
      i++;
      html.push(mathHtml(body.join('\n').trim()));
      continue;
    }

    const fence = FENCE.exec(text);
    if (fence) {
      const marks = fence[1] ?? '```';
      const lang = (fence[2] ?? '').toLowerCase();
      const indent = indentOf(line);
      const body: string[] = [];
      i++;
      while (i < lines.length && !closesFence(lines[i] ?? '', marks)) {
        const code = lines[i] ?? '';
        body.push(indent ? outdent(code, indent) : code);
        i++;
      }
      i++;
      const code = body.join('\n');
      html.push(
        lang === 'mermaid'
          ? `<div data-n-mermaid="" data-code="${escapeAttr(code)}" class="n-ed-mermaid"><pre><code class="language-mermaid">${escapeHtml(code)}</code></pre></div>`
          : `<pre><code${lang ? ` class="language-${escapeHtml(lang)}"` : ''}>${escapeHtml(code)}</code></pre>`,
      );
      continue;
    }

    if (CONTAINER.test(text)) {
      const { body, next } = readContainer(lines, i + 1);
      i = next;
      const tone = CALLOUT.exec(text)?.[1];
      const toggle = TOGGLE.exec(text);
      if (tone) {
        html.push(
          `<aside data-n-callout="" data-tone="${tone}" class="n-ed-callout n-ed-callout--${tone}" role="note">${renderBlocks(body) || '<p></p>'}</aside>`,
        );
      } else if (toggle) {
        const summary = toggle[1]?.trim() ?? '';
        html.push(
          `<details data-n-toggle="" data-summary="${escapeAttr(summary)}" data-open="true" class="n-ed-toggle" open=""><summary class="n-ed-toggle-summary-ssr">${escapeHtml(summary)}</summary><div class="n-ed-toggle-body">${renderBlocks(body) || '<p></p>'}</div></details>`,
        );
      } else if (text === ':::columns') {
        const columns = splitColumns(body);
        html.push(
          `<div data-n-columns="" data-cols="${columns.length}" class="n-ed-columns n-ed-columns--${columns.length}">${columns
            .map(
              (column) =>
                `<div data-n-column="" class="n-ed-column">${renderBlocks(column) || '<p></p>'}</div>`,
            )
            .join('')}</div>`,
        );
      } else {
        const name = text === ':::chart' ? 'chart' : 'flow';
        const label = name === 'chart' ? 'Embedded Neural Chart' : 'Embedded Neural Flow';
        html.push(
          `<div data-n-${name}-block="" data-spec="${escapeAttr(body.join('\n').trim())}" class="n-ed-embed n-ed-embed--${name}"><div class="n-ed-embed-ssr">${label}</div></div>`,
        );
      }
      continue;
    }

    const image = /^!\[[^\n]*\]\([^\n]*\)$/.test(text) ? renderInlineMarkdown(text) : '';
    if (/^<img [^>]*>$/.test(image)) {
      html.push(image);
      i++;
      continue;
    }

    if (RULE.test(text)) {
      html.push('<hr />');
      i++;
      continue;
    }

    const heading = HEADING.exec(text);
    if (heading) {
      const level = (heading[1] ?? '#').length;
      html.push(`<h${level}>${renderInlineMarkdown(heading[2] ?? '')}</h${level}>`);
      i++;
      continue;
    }

    if (isTableStart(lines, i)) {
      const table = renderTable(lines, i);
      html.push(table.html);
      i = table.next;
      continue;
    }

    if (text.startsWith('>')) {
      const quote: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quote.push((lines[i] ?? '').trimStart().replace(/^>\s?/, ''));
        i++;
      }
      html.push(`<blockquote>${renderBlocks(quote) || '<p></p>'}</blockquote>`);
      continue;
    }

    if (LIST_ITEM.test(line)) {
      const list = readList(lines, i);
      html.push(renderList(list));
      i = list.next;
      continue;
    }

    // Paragraph. The first line always belongs to it, whatever it says.
    let paragraph = text;
    i++;
    while (!text.startsWith(':::') && i < lines.length && !interruptsParagraph(lines, i)) {
      const breaks = / {2,}$|\\$/.test(lines[i - 1] ?? '');
      paragraph = paragraph.replace(/\\$/, '') + (breaks ? '\n' : ' ') + (lines[i] ?? '').trim();
      i++;
    }
    html.push(`<p>${renderInlineMarkdown(paragraph)}</p>`);
  }

  return html.join('\n');
}

/**
 * Converts Markdown to the HTML that the editor reads. It is a pure function, so
 * it also works on the server. Supports nested lists and containers, tables, task
 * lists, callouts, toggles, columns, math, Mermaid, charts, flows and mentions.
 */
export function markdownToHtml(markdown: string): string {
  return renderBlocks(
    markdown
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .split('\n'),
  );
}

/** Escapes the start of a line that Markdown would read as another block. */
function escapeLineStart(line: string): string {
  if (
    line === ':::' ||
    CONTAINER.test(line) ||
    /^(?:#{1,6}(?:\s|$)|>|[-+](?:\s|$)|\$\$|\|\|\||~{3,}|(?:-\s*){3,}$)/.test(line)
  ) {
    return `\\${line}`;
  }
  return line.replace(/^(\d{1,9})([.)])(?=\s|$)/, '$1\\$2').replace(/^\*(?=\s|$)/, '\\*');
}

function serializeText(nodes: readonly JSONContent[] | undefined): string {
  return serializeInline(nodes)
    .trim()
    .split('\n')
    .map((line, index, lines) => {
      const text = index ? line.trimStart() : line;
      // A line with `:::` is a paragraph of its own, so it cannot have others.
      return lines.length > 1 && text.startsWith(':::') ? `\\${text}` : escapeLineStart(text);
    })
    .join('\n');
}

const indentLines = (text: string, prefix: string): string =>
  text.replace(/\n(?!\n|$)/g, `\n${prefix}`);

function serializeListItem(item: JSONContent, marker: string): string {
  const indent = ' '.repeat(marker.length + 1);
  const task = item.type === 'taskItem' ? `[${item.attrs?.['checked'] ? 'x' : ' '}] ` : '';
  let out = '';
  let alternate = false;
  (item.content ?? []).forEach((child, index, all) => {
    alternate = all[index - 1]?.type === child.type && !alternate;
    // A numbered list that does not start at 1 needs a blank line before it.
    const isList = /List$/.test(child.type ?? '') && Number(child.attrs?.['start'] ?? 1) === 1;
    const body = serializeNode(child, alternate);
    if (index === 0) out = body;
    else if (body) out += (isList && all[index - 1]?.type === 'paragraph' ? '\n' : '\n\n') + body;
  });
  return `${marker} ${task}${indentLines(out, indent)}`.trimEnd();
}

function serializeTableRow(row: JSONContent): string {
  const cells = (row.content ?? []).map((cell) =>
    (cell.content ?? [])
      .map((block) =>
        block.type === 'paragraph' || block.type === 'heading'
          ? serializeInline(block.content, '<br>').trim()
          : serializeNode(block).replace(/\n+/g, '<br>'),
      )
      .filter(Boolean)
      .join('<br>')
      .replace(/\|/g, '\\|'),
  );
  return `| ${cells.join(' | ')} |`;
}

function serializeBlocks(nodes: readonly JSONContent[] | undefined): string {
  let previous: string | undefined;
  let alternate = false;
  return (nodes ?? [])
    .map((node) => {
      const next = previous === node.type && !alternate;
      const text = serializeNode(node, next);
      if (text) {
        previous = node.type;
        alternate = next;
      }
      return text;
    })
    .filter(Boolean)
    .join('\n\n');
}

/** Converts one block. A list after another list of its type uses other markers. */
function serializeNode(node: JSONContent, alternate = false): string {
  const attr = (name: string, fallback = '') => String(node.attrs?.[name] ?? fallback);
  const container = (name: string, body: string) => `:::${name}\n${body}\n:::`;

  switch (node.type) {
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.['level'] ?? 1)));
      return `${'#'.repeat(level)} ${serializeInline(node.content, ' ').trim()}`.trimEnd();
    }

    case 'paragraph':
      return serializeText(node.content);

    case 'horizontalRule':
      return '---';

    case 'blockquote':
      return serializeBlocks(node.content)
        .split('\n')
        .map((line) => (line ? `> ${line}` : '>'))
        .join('\n');

    case 'callout':
      return container(attr('tone', 'info'), serializeBlocks(node.content));

    case 'toggle': {
      const summary = attr('summary').replace(/\s+/g, ' ').trim();
      return container(`toggle ${summary}`.trim(), serializeBlocks(node.content));
    }

    case 'columns':
      return container(
        'columns',
        (node.content ?? []).map((column) => serializeBlocks(column.content)).join('\n|||\n'),
      );

    case 'mathBlock':
      return `$$\n${attr('latex')}\n$$`;

    case 'chartBlock':
      return container('chart', attr('spec', '{}'));

    case 'flowBlock':
      return container('flow', attr('spec', '{}'));

    case 'mermaidBlock':
    case 'codeBlock': {
      const isMermaid = node.type === 'mermaidBlock';
      const code = isMermaid
        ? attr('code')
        : (node.content ?? []).map((child) => child.text ?? '').join('');
      const longest = Math.max(
        2,
        ...(code.match(/^\s*`{3,}/gm) ?? []).map((run) => run.trim().length),
      );
      const fence = '`'.repeat(longest + 1);
      return `${fence}${isMermaid ? 'mermaid' : attr('language')}\n${code}\n${fence}`;
    }

    case 'bulletList':
    case 'taskList': {
      const marker = alternate ? '*' : '-';
      return (node.content ?? []).map((item) => serializeListItem(item, marker)).join('\n');
    }

    case 'orderedList': {
      const end = alternate ? ')' : '.';
      const first = Number(node.attrs?.['start'] ?? 1);
      return (node.content ?? [])
        .map((item, index) => serializeListItem(item, `${first + index}${end}`))
        .join('\n');
    }

    case 'table': {
      const rows = node.content ?? [];
      const separator = (rows[0]?.content ?? []).map((cell) => {
        const align = cell.attrs?.['align'];
        if (align === 'center') return ':---:';
        if (align === 'right') return '---:';
        return align === 'left' ? ':---' : '---';
      });
      if (separator.length === 0) return '';
      const [head = '', ...body] = rows.map(serializeTableRow);
      return [head, `| ${separator.join(' | ')} |`, ...body].join('\n');
    }

    case 'image':
      return serializeImage(node);

    default:
      return node.content ? serializeBlocks(node.content) : (node.text ?? '');
  }
}

/** Converts a ProseMirror JSON document to Markdown. */
export function jsonDocToMarkdown(doc: JSONContent | null | undefined): string {
  if (!doc) return '';
  return (doc.type === 'doc' ? serializeBlocks(doc.content) : serializeNode(doc)).trim();
}

/** Counts the words of a text and how long it takes to read. It also works on the server. */
export function computeEditorStats(plainText: string, headingCount = 0): NEditorStats {
  const cleaned = plainText.trim();
  const words = cleaned ? cleaned.split(/\s+/).length : 0;
  return {
    words,
    characters: plainText.length,
    readingTimeMinutes: Math.max(1, Math.ceil(words / 220)),
    headings: headingCount,
  };
}

/** Reads the headings of a Markdown text. It also works on the server. */
export function extractMarkdownHeadings(markdown: string): NEditorHeadingItem[] {
  const items: NEditorHeadingItem[] = [];
  let fence = '';

  markdown
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .forEach((raw, index) => {
      const line = raw.trim();
      if (fence) {
        if (fence === '$$' ? line.endsWith('$$') : closesFence(line, fence)) fence = '';
        return;
      }
      if (line.startsWith('$$')) {
        if (!/^\$\$.+\$\$$/.test(line)) fence = '$$';
        return;
      }
      fence = FENCE.exec(line)?.[1] ?? '';
      if (fence) return;
      const heading = HEADING.exec(line);
      const text = (heading?.[2] ?? '')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\\([!-/:-@[-`{-~])|[*`]|~~|==|<\/?u>/g, '$1')
        .trim();
      if (!heading || !text) return;
      items.push({
        id: `h-${index}-${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}`,
        level: (heading[1] ?? '#').length as NEditorHeadingItem['level'],
        text,
        pos: index,
      });
    });

  return items;
}
