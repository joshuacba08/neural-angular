/**
 * Lints the projects that own the staged files. It only checks: it never edits
 * or stages files. Skip it once with `git commit --no-verify`.
 */
import { git, runAffected } from './affected.mjs';

const staged = git('diff', '--cached', '--name-only', '-z')
  .split('\0')
  .filter(Boolean);

if (staged.length > 0) {
  runAffected(['lint'], ['--stdin'], staged.join('\n'));
}
