#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { DOMAINS, type Domain } from './knowledge.ts';
import { createNeuralMcpServer } from './server.ts';

const HELP = `Usage: neural-mcp [options]

Starts the Neural Angular MCP server over stdio.

  --project <folder>   Angular project to read (default: current folder)
  --domains <list>     Domains to offer, separated by commas: ${DOMAINS.join(', ')}
  --help               Show this help`;

try {
  const { values } = parseArgs({
    options: {
      project: { type: 'string', default: '.' },
      domains: { type: 'string' },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) {
    console.log(HELP);
  } else {
    const project = resolve(values.project);
    if (!statSync(project, { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error(`The folder ${project} does not exist.`);
    }
    const domains = values.domains ? parseDomains(values.domains) : DOMAINS;
    // stdout carries the protocol, so messages for people go to stderr.
    serveStdio(() => createNeuralMcpServer({ project, domains }), {
      onerror: (error) => console.error(`neural-mcp: ${error.message}`),
    });
  }
} catch (error) {
  console.error(`neural-mcp: ${(error as Error).message}\n\n${HELP}`);
  process.exitCode = 1;
}

function parseDomains(list: string): Domain[] {
  const names = list.split(',').map((name) => name.trim());
  for (const name of names) {
    if (!(DOMAINS as readonly string[]).includes(name)) {
      throw new Error(`Unknown domain "${name}".`);
    }
  }
  return names as Domain[];
}
