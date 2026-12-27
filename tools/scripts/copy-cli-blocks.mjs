import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The CLI has its own copy of the blocks, so it works without a connection. */
const root = new URL('../../', import.meta.url);
const target = fileURLToPath(new URL('packages/cli/dist/blocks', root));
rmSync(target, { recursive: true, force: true });
cpSync(fileURLToPath(new URL('templates/blocks', root)), target, {
  recursive: true,
});
