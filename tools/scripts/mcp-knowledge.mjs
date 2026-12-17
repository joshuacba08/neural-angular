import {
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

/**
 * Copies into the MCP server what it offers when a project has no manifest:
 * the API of each package and the recipes. Runs after its TypeScript build.
 */
const root = process.cwd();
const output = join(root, 'packages/mcp/dist/knowledge');
const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const domain of ['ui', 'flow', 'charts', 'mobile']) {
  const { version } = readJson(`packages/${domain}/package.json`);
  const manifest = readJson(`packages/${domain}/ai/manifest.json`);
  writeFileSync(
    join(output, `${domain}.json`),
    JSON.stringify({ version, manifest }),
  );
}
cpSync(join(root, 'packages/mcp/recipes'), join(output, 'recipes'), {
  recursive: true,
  filter: (path) => !path.endsWith('tsconfig.json'),
});
console.log('Neural MCP knowledge written to packages/mcp/dist/knowledge');
