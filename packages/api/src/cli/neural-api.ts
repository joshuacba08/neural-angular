#!/usr/bin/env node

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import ts from 'typescript';
import {
  isRouteFile,
  readRoutes,
  renderCatalog,
  renderRegistry,
} from './catalog.js';

const usage = `Usage: neural-api [options]

Finds the routes exported by the *.api.ts files of the server and writes:

  api.generated.ts    Imports every route. Pass its apiRoutes to mountApi.
  api.catalog.json    ID, method, path, status and error codes.

The files are read with TypeScript and never executed.

  --project <file>    Default tsconfig.app.json
  --root <directory>  Where to search and write, relative to the project file.
                      Default src/server
  --watch             Keep running and update the files after each change
  --check             Write nothing. Fail if the files are out of date
  --help
`;

const format: ts.FormatDiagnosticsHost = {
  getCanonicalFileName: (name) => name,
  getCurrentDirectory: () => process.cwd(),
  getNewLine: () => '\n',
};

function fail(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message.replace(/^/gm, '[neural-api] '));
}

function main(): void {
  const { values } = parseArgs({
    options: {
      project: { type: 'string', default: 'tsconfig.app.json' },
      root: { type: 'string', default: 'src/server' },
      watch: { type: 'boolean', default: false },
      check: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (values.watch && values.check) {
    throw new Error('Use either --watch or --check.');
  }
  const project = resolve(values.project);
  const directory = resolve(dirname(project), values.root);
  if (!existsSync(project)) throw new Error(`${project} does not exist.`);
  if (!existsSync(directory)) throw new Error(`${directory} does not exist.`);
  const root = directory.replaceAll('\\', '/');

  const generate = (program: ts.Program) => {
    const routes = readRoutes(program, root);
    const stale = Object.entries({
      'api.generated.ts': renderRegistry(routes, root),
      'api.catalog.json': renderCatalog(routes),
    }).filter(([name, content]) => {
      const file = join(directory, name);
      // Git may check the files out with CRLF.
      return (
        !existsSync(file) ||
        readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== content
      );
    });
    if (values.check && stale.length) {
      const names = stale.map(([name]) =>
        relative(process.cwd(), join(directory, name)),
      );
      throw new Error(`Out of date: ${names.join(', ')}. Run neural-api.`);
    }
    for (const [name, content] of stale) {
      writeFileSync(join(directory, name), content);
    }
    return `${routes.length} operations, ${stale.length ? 'updated' : 'up to date'}`;
  };

  if (values.watch) {
    const host = ts.createWatchCompilerHost(
      project,
      undefined,
      ts.sys,
      ts.createAbstractBuilder,
      (diagnostic) => fail(ts.formatDiagnostic(diagnostic, format).trim()),
      () => undefined,
    );
    let last = '';
    // Replaces the default step, which reports type errors and emits.
    host.afterProgramCreate = (builder) => {
      try {
        const result = generate(builder.getProgram());
        // Writing the registry starts another round, which has nothing to do.
        if (result !== last && !(last && result.endsWith('up to date'))) {
          console.log(`[neural-api] ${result}`);
        }
        last = result;
      } catch (error) {
        last = '';
        fail(error);
      }
    };
    ts.createWatchProgram(host);
    return;
  }

  const config = ts.getParsedCommandLineOfConfigFile(project, undefined, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
      throw new Error(ts.formatDiagnostic(diagnostic, format).trim());
    },
  })!;
  const program = ts.createProgram(
    config.fileNames.filter((file) => isRouteFile(root, file)),
    config.options,
  );
  console.log(`[neural-api] ${generate(program)}`);
}

try {
  main();
} catch (error) {
  fail(error);
  process.exitCode = 1;
}
