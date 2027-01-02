import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const auditRoots = [
  'packages/ui/src',
  'packages/ssr/src',
  'packages/flow/src',
  'packages/flow/core',
  'packages/flow/layouts',
  'packages/flow/export',
  'packages/flow/notations',
  'packages/scheduler/src',
  'packages/scheduler/core',
  'packages/mobile/src',
  'examples/angular-ssr/src',
];
const browserPatterns = [
  /\bwindow\b/g,
  /\bdocument\b/g,
  /\bnavigator\b/g,
  /\blocalStorage\b/g,
  /\bsessionStorage\b/g,
  /\bResizeObserver\b/g,
  /\bIntersectionObserver\b/g,
  /\bHTMLCanvasElement\b/g,
  /\bAudioContext\b/g,
  /\bspeechSynthesis\b/g,
  /\bsetTimeout\b/g,
  /\bsetInterval\b/g,
  /\bDate\.now\(/g,
  /\bMath\.random\(/g,
  /\bngSkipHydration\b/g,
];

const publicUiExports = readPublicUiExports();
const findings = [];

for (const auditRoot of auditRoots) {
  for (const file of walk(join(root, auditRoot))) {
    if (!file.endsWith('.ts') && !file.endsWith('.html')) {
      continue;
    }

    const source = readFileSync(file, 'utf8');
    const relativeFile = normalize(relative(root, file));

    for (const pattern of browserPatterns) {
      const matches = source.match(pattern);
      if (matches) {
        findings.push({
          file: relativeFile,
          pattern: pattern.source,
          count: matches.length,
          blocking: pattern.source.includes('ngSkipHydration'),
        });
      }
    }
  }
}

assertUiDoesNotDependOnSsr();
assertCompatibilityMatrix(publicUiExports);

const blocking = findings.filter((finding) => finding.blocking);
console.log('Neural SSR static audit');
console.log(`- Public UI export paths: ${publicUiExports.length}`);
console.log(`- Static SSR-safety findings: ${findings.length}`);

for (const finding of findings.slice(0, 80)) {
  console.log(`  ${finding.blocking ? 'BLOCK' : 'WARN '} ${finding.file} :: ${finding.pattern} (${finding.count})`);
}

if (findings.length > 80) {
  console.log(`  ... ${findings.length - 80} more findings omitted`);
}

if (blocking.length > 0) {
  throw new Error(`SSR audit found ${blocking.length} blocking finding(s).`);
}

function readPublicUiExports() {
  const indexPath = join(root, 'packages/ui/src/index.ts');
  const source = readFileSync(indexPath, 'utf8');
  const exports = [];
  const exportRegex = /export\s+(?:type\s+)?(?:\*\s+from|\{[\s\S]*?\}\s+from)\s+['"]\.\/([^'"]+)['"]/g;
  let match;

  while ((match = exportRegex.exec(source))) {
    exports.push(match[1].replace(/\/index\.js$/, ''));
  }

  return [...new Set(exports)].sort((a, b) => a.localeCompare(b));
}

function assertUiDoesNotDependOnSsr() {
  // Match module specifiers only: stories may mention the package name as text.
  const ssrImport =
    /\b(?:from|import|require)\s*\(?\s*['"`]@neural(?:angular)?\/angular-ssr(?:\/[^'"`]*)?['"`]/;

  for (const file of walk(join(root, 'packages/ui/src'))) {
    if (!file.endsWith('.ts')) {
      continue;
    }

    const source = readFileSync(file, 'utf8');
    if (ssrImport.test(source)) {
      throw new Error(`UI package must not import SSR package: ${normalize(relative(root, file))}`);
    }
  }
}

function assertCompatibilityMatrix(exports) {
  const matrixPath = join(root, 'docs/architecture/ssr-compatibility-matrix.md');
  const matrix = readFileSync(matrixPath, 'utf8');
  const missing = exports.filter((exportPath) => !matrix.includes(`\`${exportPath}\``));

  if (missing.length > 0) {
    throw new Error(`SSR compatibility matrix is missing public UI exports: ${missing.join(', ')}`);
  }
}

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      yield* walk(path);
    } else {
      yield path;
    }
  }
}

function normalize(path) {
  return path.replaceAll('\\', '/');
}
