#!/usr/bin/env node

import { parseArgs } from 'node:util';
import {
  buildNeuralVercelOutput,
  parseNeuralVercelRuntime,
} from '../vercel/build-output.js';

const usage = `Usage: neural-vercel-build --input <angular-dist> [options]

  --output <directory>       Output directory (default .vercel/output)
  --handler <file>           Entry relative to server/ (default server.mjs)
  --runtime <runtime>        nodejs22.x (default), nodejs24.x or nodejs26.x
  --max-duration <n|max>     Function timeout in seconds or plan maximum
  --memory <MB>              Function memory
  --regions <codes>          Comma-separated function regions
  --secret-env <names>       Comma-separated variables to treat as secrets,
                             besides names like *_API_KEY, *_SECRET, *_TOKEN
  --skip-secret-scan         Publish browser/ without scanning it for secrets
  --json                     Print build paths as JSON
  -h, --help                 Show this help
`;

function main(): void {
  const { values, tokens } = parseArgs({
    options: {
      input: { type: 'string' },
      output: { type: 'string' },
      handler: { type: 'string' },
      runtime: { type: 'string' },
      'max-duration': { type: 'string' },
      memory: { type: 'string' },
      regions: { type: 'string' },
      'secret-env': { type: 'string' },
      'skip-secret-scan': { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
    tokens: true,
  });
  if (values.help) {
    process.stdout.write(usage);
    return;
  }
  const seen = new Set<string>();
  for (const token of tokens) {
    if (token.kind !== 'option') continue;
    if (seen.has(token.name))
      throw new Error(`Duplicate option --${token.name}.`);
    seen.add(token.name);
  }
  if (!values.input) throw new Error('--input is required.');
  const result = buildNeuralVercelOutput({
    inputPath: values.input,
    outputPath: values.output,
    handler: values.handler,
    runtime:
      values.runtime === undefined
        ? undefined
        : parseNeuralVercelRuntime(values.runtime),
    maxDuration:
      values['max-duration'] === 'max'
        ? 'max'
        : optionalInteger(values['max-duration'], 'max-duration'),
    memory: optionalInteger(values.memory, 'memory'),
    regions: values.regions?.split(','),
    secretScan: values['skip-secret-scan']
      ? false
      : { secretEnvNames: parseNames(values['secret-env']) },
  });
  if (values['skip-secret-scan']) {
    process.stderr.write(
      'neural-vercel-build: warning: browser/ was published without a secret scan.\n',
    );
  }
  const message = values.json
    ? JSON.stringify(result)
    : `Neural Vercel output created at ${result.outputPath}`;
  process.stdout.write(`${message}\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(
    `neural-vercel-build: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
}

function optionalInteger(
  value: string | undefined,
  name: string,
): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`--${name} must be a positive integer.`);
  }
  return parsed;
}

function parseNames(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
}
