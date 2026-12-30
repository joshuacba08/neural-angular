import { parseTemplate } from '@angular/compiler';
import type { ApiManifest } from './manifest.ts';
import { validateUsage } from './validate-usage.ts';

export type AuditCategory =
  | 'api'
  | 'tokens'
  | 'accessibility'
  | 'ssr'
  | 'angular'
  | 'design';

export type AuditSeverity = 'error' | 'warning';

export interface AuditFinding {
  severity: AuditSeverity;
  category: AuditCategory;
  message: string;
  fix: string;
}

export interface AuditOptions {
  /** Also check CSS passed in a separate stylesheet string. */
  styles?: string;
  /** Treat unguarded browser globals as errors (for SSR apps). */
  strictSsr?: boolean;
}

export interface AuditReport {
  errors: AuditFinding[];
  warnings: AuditFinding[];
  templates: number;
}

interface AstNode {
  name?: string;
  value?: string;
  attributes?: { name: string; value: string }[];
  inputs?: { name: string }[];
  children?: unknown[];
  branches?: unknown[];
  cases?: unknown[];
  groups?: unknown[];
  empty?: unknown[];
  placeholder?: unknown[];
  loading?: unknown[];
  error?: unknown[];
}

const BROWSER_GLOBALS =
  /\b(window|document|localStorage|sessionStorage|navigator|location)\s*\./g;
const SSR_GUARD =
  /\b(isPlatformBrowser|afterNextRender|afterEveryRender|afterRender|DOCUMENT)\b|typeof\s+(window|document|localStorage|navigator)\s*[!=]==?\s*['"]undefined['"]/;
const RAW_COLOR =
  /(?<!var\([^)]*)(#[0-9a-f]{3,8}\b|\brgba?\s*\([^)]+\)|\bhsla?\s*\([^)]+\))/gi;
const FILLER_COPY = /\b(lorem ipsum|dolor sit amet)\b/i;

/**
 * Quality Inspector for Neural Angular code: runs API/import checks from
 * `validateUsage` plus static checks for design tokens, accessibility, SSR
 * safety, Angular 22 idioms and visual restraint.
 */
export function auditUi(
  code: string,
  manifests: readonly ApiManifest[],
  options: AuditOptions = {},
): AuditReport {
  const findings: AuditFinding[] = [];
  const usage = validateUsage(code, manifests);

  for (const problem of usage.problems) {
    findings.push({
      severity: 'error',
      category: 'api',
      message: problem,
      fix: 'Inspect the component with `get_api` and fix the import, selector, input or value.',
    });
  }

  const isTypeScript = /\b(@Component|export\s+class|import\s+)/.test(code);
  const templates = extractTemplates(code);
  const cssBlocks = [...extractInlineStyles(code)];
  if (options.styles) cssBlocks.push(options.styles);

  for (const template of templates) {
    auditTemplate(template, findings);
  }

  for (const css of cssBlocks) {
    auditCss(css, findings);
  }

  if (isTypeScript) {
    auditTypeScript(code, Boolean(options.strictSsr), findings);
  }

  const unique = dedupeFindings(findings);
  return {
    errors: unique.filter((item) => item.severity === 'error'),
    warnings: unique.filter((item) => item.severity === 'warning'),
    templates: usage.templates,
  };
}

/** Formats an `AuditReport` as an actionable repair checklist. */
export function formatAuditReport(
  report: AuditReport,
  originLines: readonly string[] = [],
): string {
  const total = report.errors.length + report.warnings.length;
  const lines: string[] = [];

  if (total === 0) {
    lines.push(
      'PASS: No API, accessibility, token, SSR or design issues found.',
    );
  } else {
    lines.push(
      `Audit found ${report.errors.length} error(s) and ${report.warnings.length} warning(s).`,
    );
  }

  if (report.errors.length > 0) {
    lines.push('', '## Errors (must fix)');
    for (const finding of report.errors) {
      lines.push(
        `- [${finding.category}] ${finding.message} Fix: ${finding.fix}`,
      );
    }
  }

  if (report.warnings.length > 0) {
    lines.push('', '## Warnings (recommended fixes)');
    for (const finding of report.warnings) {
      lines.push(
        `- [${finding.category}] ${finding.message} Fix: ${finding.fix}`,
      );
    }
  }

  lines.push(
    '',
    report.templates === 0
      ? 'Templates checked: 0 (send the HTML template in another call if it lives in its own file).'
      : `Templates checked: ${report.templates}.`,
  );
  for (const line of originLines) {
    lines.push(line);
  }
  return lines.join('\n');
}

function auditTemplate(template: string, findings: AuditFinding[]): void {
  if (FILLER_COPY.test(template)) {
    findings.push({
      severity: 'warning',
      category: 'design',
      message: 'Template contains placeholder "Lorem ipsum" copy.',
      fix: 'Replace filler text with concise, realistic domain copy.',
    });
  }

  if (/\*(ngIf|ngFor|ngSwitch)\b/.test(template)) {
    findings.push({
      severity: 'warning',
      category: 'angular',
      message:
        'Template uses legacy structural directives (*ngIf / *ngFor / *ngSwitch).',
      fix: 'Use Angular built-in control flow (`@if`, `@for (...; track ...)`, `@switch`).',
    });
  }

  const parsed = parseTemplate(template, 'audit.html', {
    preserveWhitespaces: false,
  });
  const elements = collectElements(parsed.nodes);

  let primaryButtons = 0;
  let glowCards = 0;

  for (const element of elements) {
    const tag = element.name ?? '';
    const attrs = new Map(
      (element.attributes ?? []).map((attr) => [attr.name, attr.value]),
    );
    const boundNames = new Set(
      (element.inputs ?? []).map((input) => input.name),
    );

    if (tag === 'n-glow-card') glowCards += 1;
    if (tag === 'n-button' && attrs.get('variant') === 'primary') {
      primaryButtons += 1;
    }

    // Inline style hardcoded colors
    const inlineStyle = attrs.get('style');
    if (inlineStyle && hasHardcodedColor(inlineStyle)) {
      findings.push({
        severity: 'warning',
        category: 'tokens',
        message: `<${tag}> uses a hardcoded color in an inline style attribute.`,
        fix: 'Use Neural CSS tokens such as `var(--n-surface-1)`, `var(--n-text-1)` or `var(--n-color-primary)`.',
      });
    }

    // Icon-only buttons without accessible label
    if (tag === 'n-button' || tag === 'button') {
      const hasAccessibleLabel =
        attrs.has('aria-label') ||
        attrs.has('aria-labelledby') ||
        attrs.has('title') ||
        boundNames.has('aria-label') ||
        boundNames.has('attr.aria-label') ||
        boundNames.has('aria-labelledby') ||
        boundNames.has('title');
      if (!hasAccessibleLabel && isIconOnly(element)) {
        findings.push({
          severity: 'error',
          category: 'accessibility',
          message: `Icon-only <${tag}> is missing an accessible label.`,
          fix: 'Add `aria-label="..."` describing the button action.',
        });
      }
    }

    // Images without alt text
    if (tag === 'img') {
      const hasAlt =
        attrs.has('alt') || boundNames.has('alt') || boundNames.has('attr.alt');
      if (!hasAlt) {
        findings.push({
          severity: 'error',
          category: 'accessibility',
          message: '<img> element is missing an `alt` attribute.',
          fix: 'Add descriptive `alt="..."` text, or `alt=""` for purely decorative images.',
        });
      }
    }
  }

  if (glowCards > 2) {
    findings.push({
      severity: 'warning',
      category: 'design',
      message: `Template uses ${glowCards} <n-glow-card> elements.`,
      fix: 'Reserve <n-glow-card> for at most 1 focal hero or AI highlight per screen; use <n-card> for supporting panels.',
    });
  }

  if (primaryButtons > 3) {
    findings.push({
      severity: 'warning',
      category: 'design',
      message: `Template has ${primaryButtons} primary <n-button> actions in one view.`,
      fix: 'Keep at most one `variant="primary"` CTA per surface/header and demote secondary actions to `secondary` or `ghost`.',
    });
  }
}

function auditCss(css: string, findings: AuditFinding[]): void {
  // Ignore theme preset definitions where hex values are intentional.
  if (/data-n-theme-preset|defineNeuralTheme/.test(css)) return;

  const cleaned = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // Ignore CSS custom property declarations (`--n-*: ...`).
    .replace(/--n-[a-z0-9-]+\s*:[^;]+;/gi, '');

  const colorMatches = [...cleaned.matchAll(RAW_COLOR)]
    .map((match) => match[0])
    .filter((value) => !/^rgba?\(\s*var\(/i.test(value));

  if (colorMatches.length > 0) {
    const sample = [...new Set(colorMatches)].slice(0, 3).join(', ');
    findings.push({
      severity: 'warning',
      category: 'tokens',
      message: `Styles contain hardcoded color value(s) (${sample}) instead of Neural tokens.`,
      fix: 'Replace raw colors with `--n-*` tokens (`--n-surface-1..4`, `--n-text-1..3`, `--n-border-1..3`, `--n-color-*`) so light and dark themes stay consistent.',
    });
  }

  if (
    /outline\s*:\s*(none|0)\b/i.test(cleaned) &&
    !/--n-focus-ring|focus-visible/i.test(cleaned)
  ) {
    findings.push({
      severity: 'warning',
      category: 'accessibility',
      message:
        'Styles remove `outline` without providing a visible focus ring.',
      fix: 'Keep focus visibility using `box-shadow: var(--n-focus-ring)` on `:focus-visible`.',
    });
  }
}

function auditTypeScript(
  code: string,
  strictSsr: boolean,
  findings: AuditFinding[],
): void {
  // Strip comments and inline template/styles strings before checking TS runtime globals.
  const withoutComments = code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  const withoutTemplates = withoutComments.replace(
    /\b(template|styles)\s*:\s*(?:`(?:\\[\s\S]|[^`\\])*`|\[[\s\S]*?\])/g,
    '',
  );

  const globals = [
    ...new Set(
      [...withoutTemplates.matchAll(BROWSER_GLOBALS)].map((match) => match[1]),
    ),
  ];
  if (globals.length > 0 && !SSR_GUARD.test(withoutComments)) {
    findings.push({
      severity: strictSsr ? 'error' : 'warning',
      category: 'ssr',
      message: `Unguarded browser global(s) detected: ${globals.join(', ')}.`,
      fix: 'Guard browser-only access with `isPlatformBrowser(inject(PLATFORM_ID))` or run DOM logic inside `afterNextRender()`.',
    });
  }

  if (
    /@Component\s*\(/.test(withoutComments) &&
    /ChangeDetectionStrategy\.(Eager|Default)\b/.test(withoutComments)
  ) {
    findings.push({
      severity: 'warning',
      category: 'angular',
      message: 'Component does not use `OnPush` change detection.',
      fix: 'Remove `changeDetection`, because `OnPush` is the default from Angular 22, and drive template state with Angular signals.',
    });
  }
}

function collectElements(nodes: unknown): AstNode[] {
  const found: AstNode[] = [];
  const visit = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const node = value as AstNode;
    if (typeof node.name === 'string' && Array.isArray(node.attributes)) {
      found.push(node);
    }
    visit(node.children);
    visit(node.branches);
    visit(node.cases);
    visit(node.groups);
    visit(node.empty);
    visit(node.placeholder);
    visit(node.loading);
    visit(node.error);
  };
  visit(nodes);
  return found;
}

function isIconOnly(element: AstNode): boolean {
  const children = element.children ?? [];
  if (children.length === 0) return false;
  let sawIcon = false;
  let sawTextOrExpression = false;

  const inspect = (nodes: unknown[]): void => {
    for (const raw of nodes) {
      if (!raw || typeof raw !== 'object') continue;
      const child = raw as AstNode & { ast?: unknown };
      // BoundText has `ast` (interpolation like `{{ label() }}`).
      if ('ast' in child && child.ast) {
        sawTextOrExpression = true;
        continue;
      }
      if (typeof child.value === 'string') {
        if (child.value.trim().length > 0) sawTextOrExpression = true;
        continue;
      }
      if (child.name === 'n-icon' || child.name === 'svg') {
        sawIcon = true;
        continue;
      }
      if (child.children) inspect(child.children);
      if (child.branches) inspect(child.branches);
    }
  };
  inspect(children);
  return sawIcon && !sawTextOrExpression;
}

function hasHardcodedColor(cssText: string): boolean {
  const cleaned = cssText.replace(/--n-[a-z0-9-]+\s*:[^;]+;?/gi, '');
  const matches = cleaned.match(RAW_COLOR) ?? [];
  return matches.some((value) => !/^rgba?\(\s*var\(/i.test(value));
}

function extractTemplates(code: string): string[] {
  const inline = [
    ...code.matchAll(
      /\btemplate:\s*(?:`((?:\\[\s\S]|[^`\\])*)`|'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")/g,
    ),
  ];
  if (inline.length > 0) {
    return inline.map((match) => match[1] ?? match[2] ?? match[3] ?? '');
  }
  const lines = code.split(/\r?\n/);
  const start = lines.findIndex((line) =>
    /^\s*(<|@(if|for|switch|defer|let)\b)/.test(line),
  );
  if (start === -1) return [];
  const before = lines.slice(0, start).join('\n');
  if ((before.match(/`/g)?.length ?? 0) % 2 === 1) return [];
  return [lines.slice(start).join('\n')];
}

function extractInlineStyles(code: string): string[] {
  const found: string[] = [];
  for (const match of code.matchAll(
    /\bstyles\s*:\s*(?:\[([\s\S]*?)\]|`((?:\\[\s\S]|[^`\\])*)`)/g,
  )) {
    const raw = match[1] ?? match[2] ?? '';
    if (match[2]) {
      found.push(match[2]);
    } else {
      for (const item of raw.matchAll(
        /`((?:\\[\s\S]|[^`\\])*)`|'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g,
      )) {
        found.push(item[1] ?? item[2] ?? item[3] ?? '');
      }
    }
  }
  return found;
}

function dedupeFindings(findings: readonly AuditFinding[]): AuditFinding[] {
  const seen = new Set<string>();
  return findings.filter((item) => {
    const key = `${item.severity}:${item.category}:${item.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
