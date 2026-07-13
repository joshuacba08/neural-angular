#!/usr/bin/env node

import { buildNeuralVercelOutput } from '../vercel/build-output.js';

const args = parseArgs(process.argv.slice(2));
const result = buildNeuralVercelOutput({
  inputPath: required(args, 'input'),
  outputPath: args.get('output'),
  handler: args.get('handler'),
  maxDuration: optionalInteger(args.get('max-duration'), 'max-duration'),
  memory: optionalInteger(args.get('memory'), 'memory'),
  regions: args.get('regions')?.split(',').filter(Boolean),
});

process.stdout.write(`Neural Vercel output created at ${result.outputPath}\n`);

function parseArgs(values: string[]): Map<string, string> {
  const parsed = new Map<string, string>();
  for (let index = 0; index < values.length; index += 1) {
    const argument = values[index];
    if (!argument?.startsWith('--')) {
      throw new Error(`Unexpected Neural Vercel argument: ${argument ?? ''}`);
    }
    const name = argument.slice(2);
    const value = values[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for --${name}.`);
    }
    parsed.set(name, value);
    index += 1;
  }
  return parsed;
}

function required(args: Map<string, string>, name: string): string {
  const value = args.get(name);
  if (!value) {
    throw new Error(`--${name} is required.`);
  }
  return value;
}

function optionalInteger(
  value: string | undefined,
  name: string,
): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`--${name} must be a positive integer.`);
  }
  return parsed;
}
