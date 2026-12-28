import type { NeuralVerifyResult } from './verify.js';

const ICONS = {
  passed: '✔',
  failed: '✘',
  warning: '⚠',
  skipped: '–',
  ignored: '○',
} as const;

/** A plain-text report. It never contains secret or canary values. */
export function formatNeuralVerifyReport(result: NeuralVerifyResult): string {
  const lines: string[] = [];
  const declared = result.secrets.filter((secret) => secret.declared).length;
  lines.push(
    `neural-verify: ${result.project} (${result.pages.length} page(s), ${result.requests.length} API request(s), ${result.secrets.length} secret(s), ${declared} declared)`,
    '',
  );
  const width = Math.max(...result.checks.map((check) => check.id.length));
  for (const check of result.checks) {
    lines.push(
      `  ${ICONS[check.status]} ${check.id.padEnd(width)}  ${
        check.status === 'failed' || check.status === 'warning'
          ? `${check.findings.length} finding(s)${check.status === 'warning' ? ' (warning)' : ''}`
          : check.summary
      }`,
    );
    if (check.reason) lines.push(`      ${check.reason}`);
    for (const finding of check.findings.slice(0, 20)) {
      lines.push(`      ${finding.target}: ${finding.message}`);
    }
    if (check.findings.length > 20) {
      lines.push(`      …and ${check.findings.length - 20} more`);
    }
  }
  if (result.operations?.length) {
    const { operations } = result;
    const count = (status: string) =>
      operations.filter((operation) => operation.status === status).length;
    lines.push(
      '',
      `API operations: ${operations.length} in the catalog, ${count('checked')} checked, ${count('partial')} partial, ${count('omitted')} omitted, ${count('failed')} failed`,
    );
    // `api.coverage` has already given the other reasons.
    const explained = new Set(
      result.checks
        .find(({ id }) => id === 'api.coverage')
        ?.findings.map(({ message }) => message),
    );
    const wide = Math.max(...operations.map(({ id }) => id.length));
    for (const { id, method, path, status, reason } of operations) {
      lines.push(
        `  ${status.padEnd(9)}${id.padEnd(wide)}  ${method} ${path}`,
        ...(reason && !explained.has(reason) ? [`           ${reason}`] : []),
      );
    }
  }
  if (result.skippedSecrets.length) {
    lines.push('', 'Secrets left unset:');
    for (const secret of result.skippedSecrets) {
      lines.push(`  - ${secret.name}: ${secret.reason}`);
    }
  }
  if (!result.builtWithCanaries) {
    lines.push(
      '',
      'The build ran before verification, so values inlined at build time are found only if they are real secrets in this environment. Pass --build to rebuild with canaries.',
    );
  }
  if (result.warnings.length) {
    lines.push('', 'Warnings:');
    for (const warning of result.warnings) lines.push(`  ⚠ ${warning}`);
  }
  const failed = result.checks.filter((check) => check.status === 'failed');
  const warned = result.checks.filter((check) => check.status === 'warning');
  lines.push(
    '',
    failed.length || !result.ok
      ? `${failed.length} check(s) failed, ${warned.length} warning(s).`
      : `All checks passed${warned.length ? `, with ${warned.length} warning(s)` : ''}. This proves the listed invariants for the requests made, not that the app is secure.`,
  );
  return lines.join('\n');
}
