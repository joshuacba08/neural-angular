#!/usr/bin/env node

import { parseArgs } from 'node:util';
import {
  formatNeuralSecretLeaks,
  scanNeuralPublicOutput,
} from '../security/secret-scan.js';

const usage = `Usage: neural-secret-scan <public-directory>... [options]

Fails when a public directory, such as Angular's dist/<app>/browser, contains
the value of a secret environment variable, a well-known credential format,
code from @neuralangular/angular-ssr/server, or files such as .env and *.pem.

  --secret-env <names>   Comma-separated variables to treat as secrets,
                         besides names like *_API_KEY, *_SECRET, *_TOKEN
  --json                 Print the result as JSON
  -h, --help             Show this help

Values come from .env files in the current directory and process.env.
`;

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      'secret-env': { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    process.stdout.write(usage);
    return;
  }
  if (positionals.length === 0) {
    throw new Error('Give at least one public directory to scan.');
  }
  const secretEnvNames = (values['secret-env'] ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

  const results = positionals.map((root) => ({
    root,
    ...scanNeuralPublicOutput({ root, secretEnvNames }),
  }));
  const leaks = results.flatMap((result) =>
    result.leaks.map((leak) => ({
      ...leak,
      file: `${result.root}/${leak.file}`,
    })),
  );

  if (values.json) {
    process.stdout.write(`${JSON.stringify({ results }, null, 2)}\n`);
  } else if (leaks.length === 0) {
    const files = results.reduce((sum, result) => sum + result.filesScanned, 0);
    const names = [...new Set(results.flatMap((result) => result.secretNames))];
    process.stdout.write(
      `Secret scan passed: ${files} file(s), ${names.length} secret variable(s) checked.\n`,
    );
  }
  if (leaks.length > 0) {
    if (!values.json)
      process.stderr.write(`${formatNeuralSecretLeaks(leaks)}\n`);
    process.exitCode = 1;
  }
}

try {
  main();
} catch (error) {
  process.stderr.write(
    `neural-secret-scan: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
}
