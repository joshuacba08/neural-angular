import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const root = process.cwd();
const adapterRoot = resolve(root, 'packages/adapters/src');
const ssrRoot = resolve(root, 'packages/ssr/src');
const findings = [];

for (const file of listSourceFiles(adapterRoot)) {
  const source = readFileSync(file, 'utf8');
  if (/\b(window|document|localStorage|sessionStorage)\b/u.test(source)) {
    findings.push(`${relative(root, file)} uses a browser-only global.`);
  }
  if (/NEURAL_API_SECRET\s*[:=]\s*['"][^'"]+/u.test(source)) {
    findings.push(`${relative(root, file)} contains a secret-like literal.`);
  }
}

for (const file of listSourceFiles(ssrRoot)) {
  const source = readFileSync(file, 'utf8');
  if (source.includes('@neuralangular/angular-adapters')) {
    findings.push(`${relative(root, file)} imports a deployment adapter.`);
  }
}

if (findings.length > 0) {
  throw new Error(`Neural adapters audit failed:\n${findings.join('\n')}`);
}

console.log('Neural Angular adapters audit passed.');

function listSourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return listSourceFiles(path);
    }
    return ['.ts', '.mts', '.js', '.mjs'].includes(extname(entry.name))
      ? [path]
      : [];
  });
}
