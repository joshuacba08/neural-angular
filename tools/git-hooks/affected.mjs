import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const nx = createRequire(import.meta.url).resolve('nx/bin/nx.js');

export function git(...args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

/** Runs the targets on the affected projects, and stops the hook on a failure. */
export function runAffected(targets, args, input) {
  const { status } = spawnSync(
    process.execPath,
    [
      nx,
      'affected',
      '-t',
      ...targets,
      ...args,
      '--parallel=4',
      '--outputStyle=static',
    ],
    {
      input,
      stdio: [input === undefined ? 'ignore' : 'pipe', 'inherit', 'inherit'],
    },
  );
  if (status !== 0) {
    process.exit(status ?? 1);
  }
}
