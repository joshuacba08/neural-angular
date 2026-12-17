import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { DOMAINS, PACKAGE_OF } from '../../packages/mcp/dist/knowledge.js';
import { isReadable } from '../../packages/mcp/dist/manifest.js';

/**
 * Copies into the MCP server what it offers when a project has no manifest:
 * the API of each package and the recipes. Runs after its TypeScript build.
 * Fails when a package has a manifest that the server would not offer.
 */
const root = process.cwd();
const output = join(root, 'packages/mcp/dist/knowledge');
const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const domain of DOMAINS) {
  const { name, version } = readJson(`packages/${domain}/package.json`);
  const manifest = readJson(`packages/${domain}/ai/manifest.json`);
  if (!isReadable(manifest) || manifest.package !== PACKAGE_OF[domain]) {
    throw new Error(
      `packages/${domain}/ai/manifest.json does not have the format of docs/mcp/manifest.md. Generate it with "pnpm ${domain}:manifest".`,
    );
  }
  if (name !== PACKAGE_OF[domain]) {
    throw new Error(`packages/${domain} is ${name}, not ${PACKAGE_OF[domain]}.`);
  }
  writeFileSync(
    join(output, `${domain}.json`),
    JSON.stringify({ version, manifest }),
  );
}

const missing = readdirSync(join(root, 'packages')).filter(
  (folder) =>
    !DOMAINS.includes(folder) &&
    existsSync(join(root, 'packages', folder, 'ai/manifest.json')),
);
if (missing.length > 0) {
  throw new Error(
    `The MCP server does not cover: ${missing.join(', ')}. See "Adding a package" in docs/mcp/architecture.md.`,
  );
}

cpSync(join(root, 'packages/mcp/recipes'), join(output, 'recipes'), {
  recursive: true,
  filter: (path) => !path.endsWith('tsconfig.json'),
});
console.log('Neural MCP knowledge written to packages/mcp/dist/knowledge');
