const REDACTED = '[redacted]';

/** Values of every secret read through defineNeuralServerEnv in this process. */
const secretValues = new Set<string>();

/** Credential formats masked even when they were never registered. */
const CREDENTIAL_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{16,}/g,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})\b/g,
  /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/g,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,
  /\bBearer\s+[A-Za-z0-9._~+/-]{16,}=*/g,
];

/**
 * Adds a value for {@link redactNeuralSecrets} to mask. NeuralSecret calls it;
 * call it for credentials that do not come from defineNeuralServerEnv.
 */
export function registerNeuralSecretValue(value: string): void {
  if (value.length >= 8) secretValues.add(value);
}

/**
 * Replaces the value of every registered secret, and well-known credential
 * formats, with `[redacted]`. Use it on text that leaves the process: logs,
 * error reports, upstream error messages.
 */
export function redactNeuralSecrets(text: string): string {
  let result = text;
  // Longest first, so a secret that contains another is fully replaced.
  for (const value of [...secretValues].sort((a, b) => b.length - a.length)) {
    for (const variant of [value, encodeURIComponent(value)]) {
      result = result.split(variant).join(REDACTED);
    }
  }
  for (const pattern of CREDENTIAL_PATTERNS) {
    result = result.replace(pattern, REDACTED);
  }
  return result;
}

/** A redacted, single-string description of an error and its causes. */
export function describeNeuralError(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;
  for (let depth = 0; current !== undefined && depth < 5; depth += 1) {
    if (current instanceof Error) {
      parts.push(current.stack ?? `${current.name}: ${current.message}`);
      current = (current as { cause?: unknown }).cause;
    } else {
      parts.push(safeString(current));
      break;
    }
  }
  return redactNeuralSecrets(parts.join('\nCaused by: '));
}

function safeString(value: unknown): string {
  try {
    return typeof value === 'string' ? value : JSON.stringify(value);
  } catch {
    return String(value);
  }
}
