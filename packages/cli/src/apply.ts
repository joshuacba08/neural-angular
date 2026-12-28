import { styleText } from 'node:util';
import type { Rule } from '@angular-devkit/schematics';
import { log, outro, select, spinner } from '@clack/prompts';
import { createTwoFilesPatch } from 'diff';
import { installCommand, rootFlags, run } from './packages.ts';
import { answer, stop, type Session } from './session.ts';
import { previewRule, writeChanges, type FileChange } from './workspace.ts';

export interface Plan {
  rule: Rule;
  /** Packages to install, with their range. */
  packages: readonly string[];
  /** What the person gets, such as "Angular UI is". */
  subject: string;
  /** What to do next, when the changes are applied. */
  next: readonly string[];
}

/** Shows what a plan changes, asks, installs the packages and writes the files. */
export async function applyPlan(session: Session, plan: Plan): Promise<void> {
  const { cwd, manager, interactive, dryRun, skipInstall } = session;
  const { rule, packages, subject, next } = plan;
  const { changes, warnings } = await previewRule(cwd, rule);
  for (const warning of warnings) log.warn(warning);
  if (changes.length === 0 && packages.length === 0) {
    outro(`${subject} already set up.`);
    return;
  }

  const install = installCommand(manager, packages, rootFlags(manager, cwd));
  if (packages.length > 0) {
    log.step(
      [
        skipInstall ? 'Packages to install yourself' : 'Packages to install',
        ...packages.map((name) => `${styleText('green', '+')} ${name}`),
      ].join('\n'),
    );
  }
  if (changes.length > 0) {
    log.step(['Files to change', ...changes.map(summary)].join('\n'));
  }
  if (dryRun) {
    if (changes.length > 0) log.message(changes.map(patch).join('\n'));
    outro('Dry run. Nothing changed.');
    return;
  }
  if (session.ask) await confirmChanges(changes);

  // The files change last, so a failed install leaves the app as it was.
  if (packages.length > 0 && !skipInstall) {
    // In a log, each frame of the spinner would be a new line.
    const progress = interactive ? spinner() : undefined;
    progress?.start(`Installing with ${manager}`);
    try {
      await run(install, cwd);
    } catch (error) {
      progress?.error('The packages were not installed');
      throw new Error(
        `${(error as Error).message}\n\nNo source file changed. Fix the problem and run the command again. The install was:\n${install}`,
      );
    }
    if (progress) progress.stop('Packages installed');
    else log.success('Packages installed');
  }
  if (changes.length > 0) {
    writeChanges(cwd, changes);
    log.success(
      changes.length === 1
        ? '1 file changed'
        : `${changes.length} files changed`,
    );
  }
  if (packages.length > 0 && skipInstall) {
    log.info(`Install the packages:\n${install}`);
  }
  if (session.nx && changes.length > 0) {
    log.message(
      `Format the changes:\n${styleText('cyan', 'npx nx format:write')}`,
    );
  }
  for (const text of next) log.message(text);
  outro(
    packages.length > 0 && skipInstall
      ? `${subject} ready when you install the packages.`
      : `${subject} ready.`,
  );
}

async function confirmChanges(changes: readonly FileChange[]): Promise<void> {
  for (;;) {
    const next = answer<'apply' | 'diff' | 'cancel'>(
      await select<'apply' | 'diff' | 'cancel'>({
        message: 'Apply these changes?',
        options: [
          { value: 'apply', label: 'Apply' },
          ...(changes.length > 0
            ? [{ value: 'diff' as const, label: 'Show the diff' }]
            : []),
          { value: 'cancel', label: 'Cancel' },
        ],
      }),
    );
    if (next === 'apply') return;
    if (next === 'cancel') stop();
    log.message(changes.map(patch).join('\n'));
  }
}

function summary({ kind, path, to }: FileChange): string {
  switch (kind) {
    case 'create':
      return `${styleText('green', '+')} ${path}`;
    case 'rename':
      return `${styleText('yellow', '→')} ${path} → ${to}`;
    case 'update':
      return `${styleText('yellow', '~')} ${path}`;
  }
}

function patch({ kind, path, to, before, after }: FileChange): string {
  if (kind === 'rename') return styleText('bold', `rename ${path} → ${to}\n`);
  // Without this, a Windows file shows a carriage return in each line.
  const text = (value: string) => value.replaceAll('\r\n', '\n');
  return createTwoFilesPatch(
    kind === 'create' ? '/dev/null' : path,
    path,
    text(before),
    text(after),
    '',
    '',
    { context: 2 },
  )
    .split('\n')
    .filter((line) => !/^(Index: |={20})/.test(line))
    .map((line) => {
      if (/^(---|\+\+\+)/.test(line)) return styleText('bold', line.trimEnd());
      if (line.startsWith('+')) return styleText('green', line);
      if (line.startsWith('-')) return styleText('red', line);
      return line.startsWith('@@') ? styleText('cyan', line) : line;
    })
    .join('\n');
}
