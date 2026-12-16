/**
 * Fails when a component contains a fixed text, in its template or as the
 * default value of an input. Texts belong in packages/ui/src/i18n so that apps
 * can translate them.
 */
import {
  TmplAstRecursiveVisitor,
  parseTemplate,
  tmplAstVisitAll,
} from '@angular/compiler';
import { globSync, readFileSync } from 'node:fs';

const textAttributes =
  /^(aria-label|aria-description|aria-roledescription|title|placeholder|alt|label|ariaLabel|description)$/;
// Names printed on keyboard keys.
const allowed = new Set(['esc', '⎋ esc']);
const word = /\p{L}{2}/u;
const problems = [];

for (const file of globSync('packages/ui/src/**/*.component.ts', {
  exclude: (path) => String(path).endsWith('stories'),
})) {
  const source = readFileSync(file, 'utf8');
  // Defaults of `input('Text')`, `model('Text')` and `@Input() x = 'Text'`.
  for (const match of source.matchAll(
    /(?:= (?:input|model)(?:<[^>\n]*>)?\(\s*|@Input\([^)\n]*\) \w+(?:: [^=\n]+)? = )(['"`])(.*?)\1/g,
  )) {
    if (/^\p{Lu}\p{Ll}|\p{L} \p{L}/u.test(match[2])) {
      const line = source.slice(0, match.index).split('\n').length;
      problems.push(`${file}:${line}: ${match[2]}`);
    }
  }
  for (const match of source.matchAll(/template: `([\s\S]*?)`,\r?\n/g)) {
    const firstLine = source.slice(0, match.index).split('\n').length;
    const report = (span, text) => {
      const trimmed = text.replace(/\s+/g, ' ').trim();
      if (word.test(trimmed) && !allowed.has(trimmed)) {
        problems.push(`${file}:${firstLine + span.start.line}: ${trimmed}`);
      }
    };
    const literals = (code) =>
      [...code.matchAll(/'([^']*)'/g)]
        .map(([, text]) => text)
        .filter((text) => /^\p{Lu}|\s\p{L}/u.test(text))
        .join(' ');

    class TextVisitor extends TmplAstRecursiveVisitor {
      visitText(node) {
        report(node.sourceSpan, node.value);
      }
      visitBoundText(node) {
        const code = node.sourceSpan.toString();
        report(
          node.sourceSpan,
          code.replace(/\{\{[\s\S]*?\}\}/g, ' ').replace(/&\w+;/g, ' '),
        );
        report(node.sourceSpan, literals(code));
      }
      visitTextAttribute(node) {
        if (textAttributes.test(node.name)) {
          report(node.sourceSpan, node.value);
        }
      }
      visitBoundAttribute(node) {
        if (textAttributes.test(node.name)) {
          report(node.sourceSpan, literals(node.sourceSpan.toString()));
        }
      }
    }

    const { nodes } = parseTemplate(match[1], file);
    tmplAstVisitAll(new TextVisitor(), nodes);
  }
}

if (problems.length > 0) {
  console.error('Move these texts to packages/ui/src/i18n:');
  console.error(problems.map((problem) => `  - ${problem}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log('Component text audit passed.');
}
