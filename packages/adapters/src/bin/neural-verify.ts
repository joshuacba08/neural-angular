#!/usr/bin/env node

import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { formatNeuralVerifyReport } from '../verify/report.js';
import { NeuralVerifyError, runNeuralVerify } from '../verify/verify.js';

const usage = `Usage: neural-verify [build-output] [options]

Starts the built app with fake (canary) values for its secrets and fails if
any of them reaches the browser output, a page, an API response or the
server's logs, if a private page or an API response can be cached publicly,
if a foreign Host is trusted, or if an API endpoint accepts cross-site or
oversized requests. Real secret values are never given to the app.

  build-output              Directory with browser/ and server/, such as
                            dist/my-app. Found under dist/ when omitted.
  --config <file>           Default neural.verify.json, if present
  --start <command>         Start the server with this command; it must
                            listen on $PORT. Default: node server/server.mjs
  --build <command>         Build without secrets for discovery, then with
                            the canaries, so values inlined at build time
                            are found too
  --secret-env <names>      Comma-separated variables to treat as secrets
  --canary <NAME=value>     A fixed canary, for formats the generator cannot
                            satisfy. Repeatable.
  --json                    Print the result as JSON
  --report <file>           Also write the JSON result to a file
  --strict                  Fail on warnings too
  -h, --help                Show this help

Exit codes: 0 passed, 1 a check failed, 2 verification could not run.
`;

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      config: { type: 'string' },
      start: { type: 'string' },
      build: { type: 'string' },
      'secret-env': { type: 'string' },
      canary: { type: 'string', multiple: true },
      json: { type: 'boolean' },
      report: { type: 'string' },
      strict: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    process.stdout.write(usage);
    return 0;
  }
  if (positionals.length > 1) {
    throw new NeuralVerifyError('Give at most one build output directory.');
  }
  const canaries: Record<string, string> = {};
  for (const entry of values.canary ?? []) {
    const index = entry.indexOf('=');
    if (index < 1) {
      throw new NeuralVerifyError(
        `--canary needs NAME=value, got "${entry.split('=')[0]}".`,
      );
    }
    canaries[entry.slice(0, index)] = entry.slice(index + 1);
  }

  const result = await runNeuralVerify({
    project: positionals[0],
    config: values.config,
    start: values.start,
    build: values.build,
    secretEnv: (values['secret-env'] ?? '')
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
    canaries,
    strict: values.strict,
    log: values.json
      ? undefined
      : (message) => process.stderr.write(`${message}\n`),
  });
  const json = `${JSON.stringify(result, null, 2)}\n`;
  if (values.report) writeFileSync(values.report, json);
  process.stdout.write(
    values.json ? json : `${formatNeuralVerifyReport(result)}\n`,
  );
  return result.ok ? 0 : 1;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(
      `neural-verify: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 2;
  },
);
