/**
 * Installs the packed npm package in an empty folder, compiles an app with
 * strict templates against it and opens the app in a browser.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';

const require = createRequire(import.meta.url);
const { buildSync } = createRequire(require.resolve('@angular/build/package.json'))('esbuild');
const pkg = '@neuralangular/angular-scheduler';
const dir = mkdtempSync(join(tmpdir(), 'neural-scheduler-'));
const npm = (args) => {
  const windows = process.platform === 'win32';
  const cli = join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
  return execFileSync(windows ? process.execPath : 'npm', windows ? [cli, ...args] : args, {
    cwd: dir,
    encoding: 'utf8',
    timeout: 45_000,
  });
};

const APP = `
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { applyUpdates, eventsFromICalendar, eventsToICalendar, NScheduler, type NSchedulerAction, type NSchedulerEventAction, NSchedulerEventTemplate, parseRecurrence, type NSchedulerEventChange, type NSchedulerEvent, type NSchedulerRange, type NSchedulerResource, type NSchedulerView } from '${pkg}';
import { addDays } from '${pkg}/core';

@Component({
  selector: 'app-root',
  imports: [NScheduler, NSchedulerEventTemplate],
  template: \`<n-scheduler [(view)]="view" date="2027-01-05" timeZone="UTC" weekNumbers [views]="views" [resources]="resources" [events]="events()" [categories]="[{ id: 'team', title: 'Team', color: 'primary' }]" [(selectedEvents)]="selected" [eventActions]="actions" (eventAction)="run($event)" (rangeAction)="add($event.range)" eventSelection renamable editable (eventChange)="save($event)" (rangeSelect)="add($event)">
    <ng-template nSchedulerEvent let-event>{{ event.title }} · {{ event.data.room }}</ng-template>
  </n-scheduler>\`,
})
export class App {
  readonly view = signal<NSchedulerView>('month');
  readonly views: readonly NSchedulerView[] = ['month', 'week', 'day', 'year', 'timeline-day'];
  readonly resources: readonly NSchedulerResource[] = [{ id: 'a', title: 'Room A' }];
  readonly events = signal<readonly NSchedulerEvent<{ room: string }>[]>([
    { id: '1', title: 'Kickoff', allDay: true, start: '2027-01-05', end: addDays('2027-01-05', 2), resourceIds: ['a'], data: { room: 'A' } },
    { id: '3', title: 'Weekly', start: new Date('2027-01-07T09:00Z'), end: new Date('2027-01-07T10:00Z'), recurrence: parseRecurrence('FREQ=WEEKLY;COUNT=3'), data: { room: 'C' } },
  ]);
  readonly selected = signal<readonly string[]>([]);
  readonly actions: readonly NSchedulerAction<readonly NSchedulerEvent<{ room: string }>[]>[] = [
    { id: 'export', title: 'Export', enabled: (events) => events.every(({ data }) => data?.room !== 'None') },
  ];
  copies = 0;
  run({ events }: NSchedulerEventAction<{ room: string }>): void {
    const text = eventsToICalendar(events, { timeZone: 'UTC', details: ({ data }) => ({ location: data?.room }) });
    this.copies += eventsFromICalendar(text, { timeZone: 'UTC' }).events.length;
  }
  save({ updates }: NSchedulerEventChange<{ room: string }>): void {
    this.events.update((events) => applyUpdates(events, updates));
  }
  add(range: NSchedulerRange): void {
    this.events.update((events) => [...events, { id: '2', title: 'Added', data: { room: 'B' }, ...range }]);
  }
}
bootstrapApplication(App);
`;

let browser;
try {
  writeFileSync(join(dir, 'package.json'), '{"private":true,"type":"module"}');
  const [pack] = JSON.parse(npm(['pack', resolve('packages/scheduler'), '--json', '--ignore-scripts']));
  const files = pack.files.map(({ path }) => path);
  for (const file of ['README.md', 'LICENSE', 'ai/manifest.json', 'src/styles/neural-scheduler.css']) {
    assert.ok(files.includes(file), `The package does not have ${file}.`);
  }
  assert.ok(!files.some((file) => /stories|\.ts$(?<!\.d\.ts)/.test(file)), 'The package has source files.');
  npm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--legacy-peer-deps', `./${pack.filename}`]);

  // The consumer has its own Angular. The scheduler comes only from the archive.
  const modules = join(dir, 'node_modules');
  const shared = ['common', 'compiler', 'core', 'cdk', 'platform-browser'].map((name) => `@angular/${name}`);
  mkdirSync(join(modules, '@angular'));
  for (const name of [...shared, 'rxjs', 'tslib']) {
    symlinkSync(realpathSync(resolve('node_modules', name)), join(modules, name), 'junction');
  }
  writeFileSync(join(dir, 'main.ts'), APP);
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'es2022', module: 'es2022', moduleResolution: 'bundler', lib: ['es2022', 'dom'], types: [],
        strict: true, skipLibCheck: false, outDir: 'out', preserveSymlinks: false,
      },
      angularCompilerOptions: { strictTemplates: true },
      files: ['main.ts'],
    }),
  );
  const ngc = join(dirname(require.resolve('@angular/compiler-cli/package.json')), 'bundles/src/bin/ngc.js');
  try {
    execFileSync(process.execPath, [ngc, '-p', join(dir, 'tsconfig.json')], { encoding: 'utf8' });
  } catch (error) {
    throw new Error(`The app does not compile:\n${error.stdout}${error.stderr}`);
  }

  const result = buildSync({
    absWorkingDir: dir,
    bundle: true,
    write: false,
    metafile: true,
    nodePaths: [resolve('node_modules')],
    stdin: { resolveDir: dir, contents: `import '@angular/compiler';\nimport './out/main.js';` },
  });
  assert.ok(Object.keys(result.metafile.inputs).some((path) => path.startsWith(`node_modules/${pkg}/dist/`)));

  browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const css = readFileSync(createRequire(join(dir, 'package.json')).resolve(`${pkg}/styles`), 'utf8');
  await page.route('**/*', (route) =>
    route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><style>${css}</style><app-root></app-root></html>` }),
  );
  await page.goto('http://consumer.test/');
  await page.addScriptTag({ content: result.outputFiles[0].text });
  await expect(page.getByText('Kickoff · A')).toBeVisible();
  await expect(page.getByText('Weekly · C')).toHaveCount(3);
  await page.locator('[data-ns-cell="2027-01-20"]').click();
  await expect(page.getByText('Added · B')).toBeVisible();
  await page.getByRole('button', { name: 'Week', exact: true }).click();
  await expect(page.locator('.ns-time')).toBeVisible();
  await page.getByRole('button', { name: 'Day timeline' }).click();
  await expect(page.locator('.ns-timeline__row').first()).toContainText('Room A');
  await expect(page.locator('.ns-timeline__row').first()).toContainText('Kickoff · A');
  // Without Angular UI, the scheduler has its own colors.
  const background = await page.locator('n-scheduler').evaluate((element) => getComputedStyle(element).backgroundColor);
  assert.equal(background, 'rgb(15, 15, 28)');
  assert.deepEqual(errors, []);
  console.log('The scheduler works in an external app.');
} finally {
  await browser?.close();
  rmSync(dir, { recursive: true, force: true });
}
