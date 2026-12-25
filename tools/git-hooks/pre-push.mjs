/**
 * Lints, type-checks and tests the projects that changed in the pushed commits.
 * Nx reuses the results of code that already passed. Skip it once with
 * `git push --no-verify`.
 */
import { readFileSync } from 'node:fs';
import { git, runAffected } from './affected.mjs';

const none = /^0+$/;

// Git sends one line per ref: <local ref> <local sha> <remote ref> <remote sha>
for (const line of readFileSync(0, 'utf8').split('\n').filter(Boolean)) {
  const [, local, remoteRef, remote] = line.split(' ');
  // Deleted refs have no code, and a release tag marks commits already pushed.
  if (none.test(local) || remoteRef.startsWith('refs/tags/')) {
    continue;
  }
  runAffected(
    ['lint', 'typecheck', 'test'],
    [`--base=${findBase(local, remote)}`, `--head=${local}`],
  );
}

/** The last commit the remote already has. */
function findBase(local, remote) {
  for (const known of [remote, 'origin/develop', 'origin/main']) {
    if (none.test(known)) {
      continue;
    }
    try {
      return git('merge-base', known, local);
    } catch {
      // The commit is not in this clone, for example before a fetch.
    }
  }
  return git('hash-object', '-t', 'tree', '--stdin');
}
