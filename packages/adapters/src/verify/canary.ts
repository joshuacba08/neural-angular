import { randomInt } from 'node:crypto';

/** A fake secret value given to the app under test. */
export interface NeuralCanary {
  readonly name: string;
  readonly value: string;
  /** The random part, without a credential prefix such as `sk-`. */
  readonly body: string;
}

/** What the app declares about a secret. */
export interface NeuralCanaryRules {
  readonly minLength?: number;
  readonly pattern?: { readonly source: string; readonly flags: string };
}

/** A canary found in some output. `encoding` never contains the value. */
export interface NeuralCanaryHit {
  readonly name: string;
  readonly encoding: string;
}

/** Length of a fragment of the canary body that count as a partial leak. */
export const NEURAL_CANARY_FRAGMENT = 12;

const MARKER = 'nvc';
const MIN_BODY = 16;

const CHARSETS: ReadonlyArray<{ chars: string; marker?: string }> = [
  {
    chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    marker: MARKER,
  },
  { chars: 'abcdefghijklmnopqrstuvwxyz0123456789', marker: MARKER },
  { chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', marker: 'NVC' },
  { chars: '0123456789abcdef' },
  { chars: '0123456789ABCDEF' },
  { chars: '0123456789' },
];

/** Prefixes kept from a real value, so that format checks still pass. */
const KNOWN_PREFIXES = [
  'sk-proj-',
  'sk-svcacct-',
  'sk-ant-api03-',
  'sk-ant-',
  'sk-',
  'sk_test_',
  'rk_test_',
  'pk_test_',
  'whsec_',
  'github_pat_',
  'ghp_',
  'xoxb-',
];

/**
 * Creates a canary that passes the app's own validation: it keeps a
 * credential prefix taken from the pattern or the real value, reaches
 * `minLength`, and is tested against `pattern`. Throws when no candidate
 * passes; the caller then asks for an explicit value.
 */
export function createNeuralCanary(
  name: string,
  rules: NeuralCanaryRules = {},
  realValue?: string,
): NeuralCanary {
  const pattern = rules.pattern
    ? new RegExp(rules.pattern.source, rules.pattern.flags.replace(/[gy]/g, ''))
    : undefined;
  const minLength = rules.minLength ?? 0;
  const prefixes = [
    ...new Set([
      literalPrefix(rules.pattern?.source),
      knownPrefix(realValue),
      '',
    ]),
  ].filter((prefix): prefix is string => prefix !== undefined);

  for (const prefix of prefixes) {
    for (const charset of CHARSETS) {
      const preferred = Math.max(35, minLength - prefix.length);
      const lengths = [preferred];
      for (let length = MIN_BODY; length <= 128; length += 1) {
        if (length !== preferred) lengths.push(length);
      }
      for (const length of lengths) {
        const marker = charset.marker ?? '';
        if (length < Math.max(MIN_BODY, marker.length + 8)) continue;
        const body = marker + randomText(charset.chars, length - marker.length);
        const value = prefix + body;
        if (value.length < minLength) continue;
        if (pattern && !pattern.test(value)) continue;
        return { name, value, body };
      }
    }
  }
  throw new Error(
    `Could not create a canary for ${name} that matches its pattern. ` +
      `Pass one with --canary ${name}=<fake value that passes your validation>.`,
  );
}

/** Wraps a value given by the user. */
export function neuralCanaryFromValue(
  name: string,
  value: string,
): NeuralCanary {
  if (value.length < MIN_BODY) {
    throw new Error(
      `The canary for ${name} must be at least ${MIN_BODY} characters long.`,
    );
  }
  const prefix = knownPrefix(value) ?? '';
  const body =
    value.length - prefix.length >= MIN_BODY
      ? value.slice(prefix.length)
      : value;
  return { name, value, body };
}

interface Needle {
  readonly name: string;
  readonly encoding: string;
  readonly bytes: Buffer;
}

/**
 * Searches buffers for canaries as raw text, URL-encoded, JSON-escaped,
 * base64 and base64url at every byte alignment, and as any fragment of
 * {@link NEURAL_CANARY_FRAGMENT} characters of their body.
 */
export class NeuralCanarySearch {
  private readonly needles: Needle[] = [];

  constructor(readonly canaries: readonly NeuralCanary[]) {
    for (const canary of canaries) {
      const seen = new Set<string>();
      const add = (encoding: string, text: string) => {
        if (text.length < NEURAL_CANARY_FRAGMENT || seen.has(text)) return;
        seen.add(text);
        this.needles.push({
          name: canary.name,
          encoding,
          bytes: Buffer.from(text),
        });
      };
      add('', canary.value);
      add(' (URL-encoded)', encodeURIComponent(canary.value));
      add(' (JSON-escaped)', JSON.stringify(canary.value).slice(1, -1));
      const bytes = Buffer.from(canary.value);
      for (let shift = 0; shift < 3; shift += 1) {
        const usable = Math.floor((bytes.length - shift) / 3) * 3;
        const slice = bytes.subarray(shift, shift + usable);
        add(' (base64)', slice.toString('base64'));
        add(' (base64url)', slice.toString('base64url'));
      }
      for (
        let start = 0;
        start + NEURAL_CANARY_FRAGMENT <= canary.body.length;
        start += 1
      ) {
        add(
          ' (partial)',
          canary.body.slice(start, start + NEURAL_CANARY_FRAGMENT),
        );
      }
    }
  }

  /** One hit per canary: the first encoding found. */
  find(data: Buffer | string): NeuralCanaryHit[] {
    const buffer = typeof data === 'string' ? Buffer.from(data) : data;
    const hits = new Map<string, string>();
    for (const needle of this.needles) {
      if (hits.has(needle.name)) continue;
      if (buffer.includes(needle.bytes)) hits.set(needle.name, needle.encoding);
    }
    return [...hits].map(([name, encoding]) => ({ name, encoding }));
  }

  /** Replaces canary values and partial fragments with `[canary:NAME]`. */
  redact(text: string): string {
    let result = text;
    for (const canary of this.canaries) {
      result = result.split(canary.value).join(`[canary:${canary.name}]`);
      result = redactPartial(result, canary);
    }
    for (const needle of this.needles) {
      const value = needle.bytes.toString();
      if (result.includes(value)) {
        result = result.split(value).join(`[canary:${needle.name}]`);
      }
    }
    return result;
  }
}

/** Replaces every run of the text that shares a fragment with the canary, extended as far as it matches. */
function redactPartial(text: string, canary: NeuralCanary): string {
  const { body } = canary;
  let result = text;
  for (
    let start = 0;
    start + NEURAL_CANARY_FRAGMENT <= body.length;
    start += 1
  ) {
    const fragment = body.slice(start, start + NEURAL_CANARY_FRAGMENT);
    let index = result.indexOf(fragment);
    while (index !== -1) {
      let left = 0;
      while (
        index - left > 0 &&
        start - left > 0 &&
        result[index - left - 1] === body[start - left - 1]
      ) {
        left += 1;
      }
      let right = NEURAL_CANARY_FRAGMENT;
      while (
        index + right < result.length &&
        start + right < body.length &&
        result[index + right] === body[start + right]
      ) {
        right += 1;
      }
      const marker = `[canary:${canary.name}]`;
      result =
        result.slice(0, index - left) + marker + result.slice(index + right);
      index = result.indexOf(fragment, index - left + marker.length);
    }
  }
  return result;
}

function randomText(chars: string, length: number): string {
  let text = '';
  for (let index = 0; index < length; index += 1) {
    text += chars[randomInt(chars.length)];
  }
  return text;
}

/** The literal start of an anchored pattern, such as `sk-` in `^sk-[A-Za-z0-9]+$`. */
function literalPrefix(source: string | undefined): string | undefined {
  const match = source?.match(/^\^((?:[A-Za-z0-9_]|\\[-_.]|-)+)/);
  if (!match) return undefined;
  let prefix = match[1];
  const next = source!.charAt(match[0].length);
  // A quantifier applies to the last character, which is then not literal.
  if ('?*+{'.includes(next) && next !== '') prefix = prefix.slice(0, -1);
  prefix = prefix.replace(/\\([-_.])/g, '$1');
  return prefix || undefined;
}

function knownPrefix(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const live = value.match(/^(sk|rk|pk)_live_/);
  if (live) return `${live[1]}_test_`;
  return KNOWN_PREFIXES.find((prefix) => value.startsWith(prefix));
}
