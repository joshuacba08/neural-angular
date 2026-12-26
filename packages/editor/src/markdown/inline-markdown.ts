import type { JSONContent } from '@tiptap/core';

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function escapeAttr(raw: string): string {
  return escapeHtml(raw).replace(/\n/g, '&#10;');
}

const SAFE_SCHEMES = new Set(['http', 'https', 'mailto', 'tel', 'sms']);

/**
 * Returns the URL if it is safe to open, or `#`. Allows web, mail and phone
 * links, and any path without a scheme, such as `guide.md` or `/docs#intro`.
 */
export function sanitizeEditorUrl(raw: string, allowImageData = false): string {
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  // Browsers ignore control characters and spaces inside a scheme.
  const compact = trimmed.replace(/[\u0000-\u0020\u007f-\u009f]+/g, '').toLowerCase();
  const scheme = /^([^/?#:]*):/.exec(compact)?.[1];
  if (scheme === undefined || SAFE_SCHEMES.has(scheme)) return trimmed;
  if (allowImageData && compact.startsWith('data:image/')) return trimmed;
  return '#';
}

/** Run of `*`, `_`, `~~` or `==` that can open or close a mark. */
interface Delimiter {
  char: string;
  /** Characters that no mark has used yet. */
  length: number;
  size: number;
  open: boolean;
  close: boolean;
  /** Tags that go before and after the characters that are left. */
  before: string;
  after: string;
}

const ESCAPABLE = /[!-/:-@[-`{-~]/;
const WORD = /[\p{L}\p{N}]/u;
const MENTION = /@([a-zA-Z0-9_-]{2,30})(?![a-zA-Z0-9_-]|[/.][a-zA-Z0-9])/y;
const AUTOLINK = /<((?:https?:\/\/|mailto:)[^\s<>]+)>/iy;
const LINE_BREAK = /<br\s*\/?>/iy;
/** HTML tags that a paragraph can have. They make marks that Markdown cannot write. */
const INLINE_TAG = /<(u|strong|b|em|i|s|del|mark)>/iy;

function matchAt(pattern: RegExp, text: string, index: number): RegExpExecArray | null {
  pattern.lastIndex = index;
  return pattern.exec(text);
}

/** Index after a code span that starts at `index`, or -1. */
function codeSpanEnd(text: string, index: number): number {
  const ticks = matchAt(/`+/y, text, index)?.[0] ?? '';
  let from = index + ticks.length;
  while (from < text.length) {
    const next = text.indexOf('`', from);
    if (next === -1) return -1;
    const run = matchAt(/`+/y, text, next)?.[0] ?? '';
    if (run.length === ticks.length) return next + run.length;
    from = next + run.length;
  }
  return -1;
}

/** Finds the `]` of every `[`, in one pass. */
function matchBrackets(text: string): Map<number, number> {
  const pairs = new Map<number, number>();
  const open: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '\\') i++;
    else if (char === '`') {
      const end = codeSpanEnd(text, i);
      if (end !== -1) i = end - 1;
    } else if (char === '[') open.push(i);
    else if (char === ']') {
      const start = open.pop();
      if (start !== undefined) pairs.set(start, i);
    }
  }
  return pairs;
}

/** Reads `[label](target "title")` from the bracket at `index`. */
function readLink(
  text: string,
  index: number,
  brackets: Map<number, number>,
): { label: string; href: string; end: number } | null {
  const i = brackets.get(index);
  if (i === undefined || text[i + 1] !== '(') return null;
  const label = text.slice(index + 1, i);

  let start = i + 2;
  while (text[start] === ' ') start++;
  let end = start;
  let href: string;
  if (text[start] === '<') {
    end = text.indexOf('>', start);
    if (end === -1) return null;
    href = text.slice(start + 1, end);
    end++;
  } else {
    let parens = 0;
    for (; end < text.length; end++) {
      const char = text[end];
      if (char === '\\' && ESCAPABLE.test(text[end + 1] ?? '')) end++;
      else if (/\s/.test(char ?? '')) break;
      else if (char === '(') parens++;
      else if (char === ')' && parens-- === 0) break;
    }
    href = text.slice(start, end);
  }
  const close = matchAt(/\s*(?:"[^"]*"|'[^']*')?\s*\)/y, text, end);
  if (!close) return null;
  return {
    label,
    href: href.replace(/\\([!-/:-@[-`{-~])/g, '$1'),
    end: end + close[0].length,
  };
}

function tagFor(char: string, size: number): string {
  if (char === '~') return 's';
  if (char === '=') return 'mark';
  return size === 2 ? 'strong' : 'em';
}

function pairDelimiters(parts: (string | Delimiter)[]): string {
  const runs = parts.filter((part): part is Delimiter => typeof part !== 'string');
  const removed = new Set<Delimiter>();
  // Where to stop looking for the opener of each kind of closer.
  const searched = new Map<string, number>();

  for (let c = 0; c < runs.length; c++) {
    const closer = runs[c];
    if (!closer?.close) continue;
    const kind = `${closer.char}${closer.open}${closer.size % 3}${closer.size > 1}`;
    const last = searched.get(kind) ?? 0;
    let found = false;
    for (let o = c - 1; o >= last && closer.length > 0; o--) {
      const opener = runs[o];
      if (!opener?.open || opener.char !== closer.char || opener.length === 0) continue;
      if (removed.has(opener)) continue;
      const paired = opener.char === '~' || opener.char === '=';
      if (paired && (opener.length < 2 || closer.length < 2)) continue;
      // Rule of three of CommonMark, so `**a*b**` keeps its inner asterisk.
      if (
        !paired &&
        (opener.close || closer.open) &&
        (opener.size + closer.size) % 3 === 0 &&
        !(opener.size % 3 === 0 && closer.size % 3 === 0)
      ) {
        continue;
      }
      found = true;
      const size = opener.length >= 2 && closer.length >= 2 ? 2 : 1;
      const tag = tagFor(closer.char, size);
      opener.length -= size;
      closer.length -= size;
      opener.after = `<${tag}>${opener.after}`;
      closer.before += `</${tag}>`;
      for (let i = o + 1; i < c; i++) removed.add(runs[i] as Delimiter);
      o++; // The same opener can have more characters.
    }
    if (!found) searched.set(kind, c);
  }

  return parts
    .map((part) =>
      typeof part === 'string'
        ? part
        : part.before + part.char.repeat(part.length) + part.after,
    )
    .join('');
}

/** Converts the Markdown inside a paragraph, heading or cell to HTML. */
export function renderInlineMarkdown(text: string, insideLink = false): string {
  const parts: (string | Delimiter)[] = [];
  const brackets = matchBrackets(text);
  const lower = text.toLowerCase();
  const unclosed = new Set<string>();
  let i = 0;

  while (i < text.length) {
    const char = text[i] as string;
    const next = text[i + 1] ?? '';
    const previous = text[i - 1] ?? '';

    if (char === '\\') {
      if (next === '\n') {
        parts.push('<br>');
        i += 2;
        continue;
      }
      const escaped = ESCAPABLE.test(next);
      parts.push(escapeHtml(escaped ? next : char));
      i += escaped ? 2 : 1;
      continue;
    }

    if (char === '\n') {
      parts.push('<br>');
      i++;
      continue;
    }

    if (char === '`') {
      const end = codeSpanEnd(text, i);
      const ticks = matchAt(/`+/y, text, i)?.[0] ?? '`';
      if (end === -1) {
        parts.push(ticks);
        i += ticks.length;
        continue;
      }
      let code = text.slice(i + ticks.length, end - ticks.length);
      if (/^ .*[^ ].* $/.test(code) && /^ `|` $/.test(code)) code = code.slice(1, -1);
      parts.push(`<code>${escapeHtml(code)}</code>`);
      i = end;
      continue;
    }

    if (char === '!' && next === '[') {
      const image = readLink(text, i + 1, brackets);
      if (image) {
        const alt = image.label.replace(/\\([!-/:-@[-`{-~])/g, '$1');
        parts.push(
          `<img src="${escapeAttr(sanitizeEditorUrl(image.href, true))}" alt="${escapeAttr(alt)}" class="n-ed-image" />`,
        );
        i = image.end;
        continue;
      }
    }

    if (char === '[' && !insideLink) {
      const link = readLink(text, i, brackets);
      if (link?.label) {
        parts.push(
          `<a href="${escapeAttr(sanitizeEditorUrl(link.href))}" target="_blank" rel="noopener noreferrer nofollow">${renderInlineMarkdown(link.label, true)}</a>`,
        );
        i = link.end;
        continue;
      }
    }

    if (char === '<') {
      const auto = insideLink ? null : matchAt(AUTOLINK, text, i);
      if (auto) {
        const href = auto[1] ?? '';
        parts.push(
          `<a href="${escapeAttr(sanitizeEditorUrl(href))}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(href.replace(/^mailto:/i, ''))}</a>`,
        );
        i += auto[0].length;
        continue;
      }
      const br = matchAt(LINE_BREAK, text, i);
      if (br) {
        parts.push('<br>');
        i += br[0].length;
        continue;
      }
      const tag = matchAt(INLINE_TAG, text, i)?.[1]?.toLowerCase();
      const start = i + (tag?.length ?? 0) + 2;
      // After one search without a result, the next ones would not find it either.
      const close = tag && !unclosed.has(tag) ? lower.indexOf(`</${tag}>`, start) : -1;
      if (tag && close !== -1) {
        const content = renderInlineMarkdown(text.slice(start, close), insideLink);
        parts.push(`<${tag}>${content}</${tag}>`);
        i = close + tag.length + 3;
        continue;
      }
      if (tag) unclosed.add(tag);
    }

    if (char === '@' && !insideLink && !/[a-zA-Z0-9_.@/-]/.test(previous)) {
      const handle = matchAt(MENTION, text, i)?.[1];
      if (handle) {
        parts.push(
          `<span data-n-mention="" data-id="${handle}" data-handle="${handle}" data-label="${handle}" class="n-ed-mention">@${handle}</span>`,
        );
        i += handle.length + 1;
        continue;
      }
    }

    if (char === '*' || char === '_' || char === '~' || char === '=') {
      let end = i;
      while (text[end] === char) end++;
      const size = end - i;
      if ((char === '~' || char === '=') && size !== 2) {
        parts.push(char.repeat(size));
        i = end;
        continue;
      }
      const after = text[end] ?? '';
      let open = after !== '' && !/\s/.test(after);
      let close = previous !== '' && !/\s/.test(previous);
      if (char === '_') {
        open &&= !WORD.test(previous);
        close &&= !WORD.test(after);
      } else if (size === 2 && !close && previous !== '') {
        // Older versions wrote `**bold **next`, with the space inside.
        close = true;
      }
      parts.push({ char, length: size, size, open, close, before: '', after: '' });
      i = end;
      continue;
    }

    let end = i + 1;
    while (end < text.length && !/[\\\n`![<@*_~=]/.test(text[end] as string)) end++;
    parts.push(escapeHtml(text.slice(i, end)));
    i = end;
  }

  return pairDelimiters(parts);
}

/** Escapes the characters of plain text that Markdown would read as a mark. */
function escapeText(text: string, insideLink: boolean): string {
  return text.replace(
    /\\(?=[!-/:-@[-`{-~])|`|\*|_|~~|==|[[\]]|<(?=\/?(?:u|strong|b|em|i|s|del|mark)>|br\s*\/?>|https?:\/\/|mailto:)/gi,
    (match: string, offset: number) => {
      // At the edges there can be a mark, so an asterisk there is not alone.
      const previous = text[offset - 1] ?? '';
      const next = text[offset + match.length] ?? '';
      if (match === '*' && /\s/.test(previous) && /\s/.test(next)) return match;
      if (match === '_' && WORD.test(previous) && WORD.test(next)) return match;
      if (match === '_' && /\s/.test(previous) && /\s/.test(next)) return match;
      if (match === '[' || match === ']') {
        const link = match === '[' && /^\[[^\n]*\]\(/.test(text.slice(offset));
        return insideLink || link ? `\\${match}` : match;
      }
      return match.length === 2 ? `\\${match[0]}\\${match[1]}` : `\\${match}`;
    },
  );
}

function codeSpan(text: string): string {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const ticks = '`'.repeat(longest + 1);
  const pad = /^`|`$/.test(text) ? ' ' : '';
  return `${ticks}${pad}${text}${pad}${ticks}`;
}

function linkTarget(href: string): string {
  return /[\s()<>]/.test(href) ? `<${href.replace(/[<>\n]/g, encodeURIComponent)}>` : href;
}

type JsonMark = NonNullable<JSONContent['marks']>[number];

const MARK_SYNTAX: Record<string, readonly [string, string]> = {
  bold: ['**', '**'],
  italic: ['*', '*'],
  strike: ['~~', '~~'],
  underline: ['<u>', '</u>'],
  highlight: ['==', '=='],
};

const HTML_SYNTAX: Record<string, readonly [string, string]> = {
  bold: ['<strong>', '</strong>'],
  italic: ['<em>', '</em>'],
  strike: ['<s>', '</s>'],
  underline: ['<u>', '</u>'],
  highlight: ['<mark>', '</mark>'],
};

const TAG_MARKS: Record<string, string> = {
  strong: 'bold',
  em: 'italic',
  s: 'strike',
  u: 'underline',
  mark: 'highlight',
  a: 'link',
  code: 'code',
};

/** Writes each text with its marks, without the spaces, to compare two paragraphs. */
function describeRuns(runs: readonly (readonly [text: string, marks: readonly string[]])[]): string {
  let out = '';
  let last = '';
  for (const [text, marks] of runs) {
    const visible = text.replace(/\s+/g, '');
    if (!visible) continue;
    const key = [...marks].sort().join();
    out += key === last ? visible : `\n${key}\t${visible}`;
    last = key;
  }
  return out;
}

/** Whether `markdown` gives the same text and marks as `nodes`. */
function isFaithful(nodes: readonly JSONContent[], markdown: string): boolean {
  const open: string[] = [];
  const actual: [string, string[]][] = [];
  for (const [token, end, tag] of renderInlineMarkdown(markdown).matchAll(
    /<(\/?)([a-z]+)[^>]*>|[^<]+/g,
  )) {
    if (!tag) actual.push([token, [...open]]);
    else if (tag in TAG_MARKS) {
      if (end) open.pop();
      else open.push(TAG_MARKS[tag] as string);
    }
  }
  const expected = nodes.map((node): [string, string[]] => [
    node.type === 'mention'
      ? `@${String(node.attrs?.['handle'] || node.attrs?.['id'] || 'user')}`
      : escapeHtml(node.text ?? ''),
    (node.marks ?? []).map((mark) => mark.type).filter((type) => type !== 'comment'),
  ]);
  return describeRuns(actual) === describeRuns(expected);
}

const markKey = (mark: JsonMark): string =>
  mark.type === 'link' ? `link:${String(mark.attrs?.['href'] ?? '')}` : mark.type;

/** Converts the inline content of a ProseMirror node to Markdown. */
export function serializeInline(
  nodes: readonly JSONContent[] | undefined,
  lineBreak = '  \n',
  syntax: Record<string, readonly [string, string]> = MARK_SYNTAX,
): string {
  if (!nodes || nodes.length === 0) return '';
  // `*a***b**` has two readings, so marks that touch other text need a check.
  let touching = false;
  let closedAt = -1;
  let out = '';
  const open: { key: string; close: string }[] = [];
  // Spaces wait outside the marks: `**bold** next`, not `**bold **next`.
  let spaces = '';

  const closeFrom = (index: number) => {
    while (open.length > index) {
      out += open.pop()?.close ?? '';
      closedAt = out.length;
    }
  };

  nodes.forEach((node, index) => {
    const marks = (node.marks ?? []).filter(
      (mark) => mark.type === 'link' || mark.type in MARK_SYNTAX,
    );
    const keys = new Set(marks.map(markKey));
    const firstToClose = open.findIndex((mark) => !keys.has(mark.key));
    if (firstToClose !== -1) closeFrom(firstToClose);

    let content: string;
    let trailing = '';
    if (node.type === 'text') {
      const text = node.text ?? '';
      const isCode = node.marks?.some((mark) => mark.type === 'code');
      if (isCode) {
        content = codeSpan(text);
      } else {
        const trimmed = text.trim();
        if (!trimmed) {
          spaces += text;
          return;
        }
        spaces += text.slice(0, text.indexOf(trimmed));
        trailing = text.slice(text.indexOf(trimmed) + trimmed.length);
        content = escapeText(trimmed, keys.size > 0 && marks.some((m) => m.type === 'link'));
      }
    } else if (node.type === 'hardBreak') {
      // An empty line would start another paragraph.
      const alone = out === '' || out.endsWith(lineBreak) || out.endsWith('<br>');
      content = alone || index === nodes.length - 1 ? '<br>' : lineBreak;
      spaces = '';
    } else if (node.type === 'mention') {
      content = `@${String(node.attrs?.['handle'] || node.attrs?.['id'] || 'user')}`;
    } else if (node.type === 'image') {
      content = serializeImage(node);
    } else {
      content = serializeInline(node.content, lineBreak);
    }

    out += spaces;
    spaces = trailing;
    if (closedAt === out.length) touching = true;

    // The marks that last longer go outside.
    const runLength = (key: string): number => {
      let end = index + 1;
      while (nodes[end]?.marks?.some((mark) => markKey(mark) === key)) end++;
      return end;
    };
    marks
      .filter((mark) => !open.some((item) => item.key === markKey(mark)))
      .sort((a, b) => runLength(markKey(b)) - runLength(markKey(a)))
      .forEach((mark) => {
        if (mark.type === 'link') {
          // `![` starts an image.
          if (out.endsWith('!')) out = `${out.slice(0, -1)}\\!`;
          out += '[';
          const href = linkTarget(String(mark.attrs?.['href'] ?? ''));
          open.push({ key: markKey(mark), close: `](${href})` });
        } else {
          const [start, close] = syntax[mark.type] as readonly [string, string];
          if (/\S$/.test(out)) touching = true;
          out += start;
          open.push({ key: mark.type, close });
        }
      });
    out += content;
  });

  closeFrom(0);
  if (touching && syntax === MARK_SYNTAX && !isFaithful(nodes, out)) {
    return serializeInline(nodes, lineBreak, HTML_SYNTAX);
  }
  return out + spaces;
}

export function serializeImage(node: JSONContent): string {
  const src = String(node.attrs?.['src'] ?? '');
  const alt = String(node.attrs?.['alt'] ?? '').replace(/[[\]\\]/g, '\\$&');
  return `![${alt.replace(/\n/g, ' ')}](${linkTarget(src)})`;
}
