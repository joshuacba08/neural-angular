import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export function run(command, args, cwd, timeout, env = process.env) {
  execFileSync(command, args, { cwd, env, timeout, stdio: 'inherit' });
}

export function runNpm(args, cwd, timeout) {
  if (process.platform === 'win32') {
    run('cmd.exe', ['/d', '/c', 'npm.cmd', ...args], cwd, timeout);
  } else {
    run('npm', args, cwd, timeout);
  }
}

/** Packs a package like npm publish does. Returns the path of the tarball. */
export function packPackage(folder, tarballs) {
  const packageRoot = resolve(folder);
  mkdirSync(tarballs, { recursive: true });
  const destination = relative(packageRoot, tarballs);
  runNpm(
    [
      'pack',
      '--offline',
      '--ignore-scripts',
      '--cache',
      join(destination, 'npm-cache'),
      '--pack-destination',
      destination,
    ],
    packageRoot,
    30_000,
  );
  return join(
    tarballs,
    readdirSync(tarballs).find((file) => file.endsWith('.tgz')),
  );
}
