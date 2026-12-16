import type {
  NFlowFieldMapping,
  NFlowFieldMappingPreview,
  NFlowFieldTransform,
  NFlowHttpIntegrationConfig,
  NFlowHttpRequestPreview,
} from './types.js';

const FORBIDDEN_PATH_SEGMENTS = new Set([
  '__proto__',
  'prototype',
  'constructor',
]);

/**
 * Safely reads a nested value from an object using dot notation (e.g. 'order.customer.email').
 * Blocks prototype-chain segments for SSR & security safety.
 */
export function getValueByPath(source: unknown, path: string): unknown {
  if (!path || source === null || source === undefined) {
    return undefined;
  }
  const segments = path.split('.').filter(Boolean);
  let current: unknown = source;
  for (const segment of segments) {
    if (FORBIDDEN_PATH_SEGMENTS.has(segment)) {
      return undefined;
    }
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/**
 * Safely writes a nested value into a target object using dot notation.
 */
export function setValueByPath(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const segments = path.split('.').filter(Boolean);
  if (segments.length === 0) {
    return;
  }
  let current: Record<string, unknown> = target;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    if (FORBIDDEN_PATH_SEGMENTS.has(seg)) {
      return;
    }
    const existing = current[seg];
    if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
      current[seg] = {};
    }
    current = current[seg] as Record<string, unknown>;
  }
  const leaf = segments[segments.length - 1];
  if (FORBIDDEN_PATH_SEGMENTS.has(leaf)) {
    return;
  }
  current[leaf] = value;
}

function applyFieldTransform(
  value: unknown,
  transform?: NFlowFieldTransform,
): unknown {
  if (value === undefined || value === null || !transform) {
    return value;
  }
  switch (transform) {
    case 'trim':
      return String(value).trim();
    case 'lowercase':
      return String(value).toLowerCase();
    case 'uppercase':
      return String(value).toUpperCase();
    case 'number': {
      const n = Number(value);
      return Number.isNaN(n) ? value : n;
    }
    case 'string':
      return String(value);
    case 'boolean':
      return Boolean(value);
  }
}

function interpolateTemplate(
  template: string,
  sourcePayload: unknown,
): string {
  return template.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, expr: string) => {
    const val = getValueByPath(sourcePayload, expr.trim());
    return val === undefined || val === null ? '' : String(val);
  });
}

/**
 * Maps fields from an incoming trigger or upstream API payload into a structured
 * target JSON object, returning both the mapped payload and per-field previews.
 */
export function evaluateFieldMappings(
  sourcePayload: unknown,
  mappings: readonly NFlowFieldMapping[],
): {
  mapped: Record<string, unknown>;
  previews: NFlowFieldMappingPreview[];
} {
  const mapped: Record<string, unknown> = {};
  const previews: NFlowFieldMappingPreview[] = [];

  for (const rule of mappings) {
    const rawSource = rule.sourcePath
      ? getValueByPath(sourcePayload, rule.sourcePath)
      : undefined;

    let value: unknown;
    let usedFallback = false;
    let missing = false;

    if (rule.template !== undefined) {
      value = interpolateTemplate(rule.template, sourcePayload);
    } else if (rawSource !== undefined && rawSource !== null) {
      value = rawSource;
    } else if (rule.fallback !== undefined) {
      value = rule.fallback;
      usedFallback = true;
    } else {
      value = undefined;
      missing = true;
    }

    const transformed = applyFieldTransform(value, rule.transform);
    if (transformed !== undefined) {
      setValueByPath(mapped, rule.targetPath, transformed);
    }

    previews.push({
      targetPath: rule.targetPath,
      sourcePath: rule.sourcePath,
      sourceValue: rawSource,
      mappedValue: transformed,
      usedFallback,
      missing,
    });
  }

  return { mapped, previews };
}

/**
 * Redacts sensitive HTTP header values so secrets never leak into logs, previews,
 * or persisted execution traces.
 */
export function redactCredentialHeaders(
  headers: Readonly<Record<string, string>>,
): Record<string, string> {
  const redacted: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    const lower = key.toLowerCase();
    if (
      lower === 'authorization' ||
      lower.includes('api-key') ||
      lower.includes('token') ||
      lower.includes('secret')
    ) {
      redacted[key] = /^(?:Bearer |Basic )?<secret:[a-zA-Z0-9_.-]+>$/.test(value)
        ? value
        : '<redacted>';
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

/**
 * Produces a 100% safe preview of the outgoing HTTP API request using a sample payload
 * and symbolic `<secret:refName>` credential placeholders.
 */
export function previewHttpIntegrationRequest(
  config: NFlowHttpIntegrationConfig,
  samplePayload: unknown,
): NFlowHttpRequestPreview {
  const { mapped, previews } = evaluateFieldMappings(
    samplePayload,
    config.fieldMappings,
  );

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(config.headers ?? {}),
  };

  if (config.credentialRef) {
    const scheme = config.credentialRef.scheme ?? 'bearer';
    const refTag = `<secret:${config.credentialRef.refName}>`;
    if (scheme === 'bearer') {
      headers['Authorization'] = `Bearer ${refTag}`;
    } else if (scheme === 'basic') {
      headers['Authorization'] = `Basic ${refTag}`;
    } else {
      headers[config.credentialRef.headerName ?? 'X-API-Key'] = refTag;
    }
  }

  const rawDedup = config.deduplicationKeyPath
    ? getValueByPath(samplePayload, config.deduplicationKeyPath)
    : undefined;
  const deduplicationKey =
    rawDedup !== undefined && rawDedup !== null && String(rawDedup).length > 0
      ? String(rawDedup)
      : null;

  return {
    method: config.method,
    url: config.url,
    headers: redactCredentialHeaders(headers),
    body: mapped,
    fieldPreviews: previews,
    deduplicationKey,
  };
}

export interface NFlowDeduplicationEntry {
  key: string;
  result: unknown;
  storedAt: number;
  hits: number;
}

export interface NFlowDeduplicationStore {
  get(key: string, now?: number, windowMs?: number): NFlowDeduplicationEntry | null;
  set(key: string, result: unknown, now?: number): NFlowDeduplicationEntry;
  clear(): void;
  size(): number;
}

/**
 * Zero-dependency in-memory idempotency & deduplication store with TTL support.
 */
export function createInMemoryDeduplicationStore(): NFlowDeduplicationStore {
  const map = new Map<string, NFlowDeduplicationEntry>();

  return {
    get(key, now = 0, windowMs) {
      const entry = map.get(key);
      if (!entry) {
        return null;
      }
      if (
        typeof windowMs === 'number' &&
        windowMs > 0 &&
        now > 0 &&
        now - entry.storedAt > windowMs
      ) {
        map.delete(key);
        return null;
      }
      entry.hits += 1;
      return { ...entry };
    },
    set(key, result, now = 0) {
      const entry: NFlowDeduplicationEntry = {
        key,
        result,
        storedAt: now,
        hits: 1,
      };
      map.set(key, entry);
      return { ...entry };
    },
    clear() {
      map.clear();
    },
    size() {
      return map.size;
    },
  };
}

export interface NFlowIntegrationHost {
  resolveSecret?: (refName: string) => Promise<string | null> | string | null;
  httpClient: (request: {
    method: NFlowHttpIntegrationConfig['method'];
    url: string;
    headers: Record<string, string>;
    body: Record<string, unknown>;
  }) => Promise<{ status: number; body: unknown }>;
  dedupStore?: NFlowDeduplicationStore;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

export interface NFlowIntegrationExecutionResult {
  status: 'success' | 'deduplicated' | 'error';
  skippedDuplicate: boolean;
  deduplicationKey: string | null;
  attempts: number;
  statusCode?: number;
  requestPreview: NFlowHttpRequestPreview;
  response?: unknown;
  error?: string;
}

const DEFAULT_RETRY_STATUSES = [408, 429, 500, 502, 503, 504];

/**
 * Executes an HTTP integration step through the host application's secret resolver,
 * HTTP client, retry policy, and deduplication store.
 */
export async function executeIntegrationStep(
  config: NFlowHttpIntegrationConfig,
  incomingPayload: unknown,
  host: NFlowIntegrationHost,
): Promise<NFlowIntegrationExecutionResult> {
  const preview = previewHttpIntegrationRequest(config, incomingPayload);
  const now = host.now ? host.now() : 0;
  const dedupKey = preview.deduplicationKey;

  // 1. Enforce deduplication rule before invoking external HTTP API
  if (dedupKey && host.dedupStore) {
    const existing = host.dedupStore.get(
      dedupKey,
      now,
      config.deduplicationWindowMs,
    );
    if (existing) {
      return {
        status: 'deduplicated',
        skippedDuplicate: true,
        deduplicationKey: dedupKey,
        attempts: 0,
        statusCode: 200,
        requestPreview: preview,
        response: existing.result,
      };
    }
  }

  // 2. Resolve named credential via host (never stored in graph JSON)
  const runtimeHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(config.headers ?? {}),
  };

  if (config.credentialRef) {
    const secret = host.resolveSecret
      ? await host.resolveSecret(config.credentialRef.refName)
      : null;
    if (!secret) {
      return {
        status: 'error',
        skippedDuplicate: false,
        deduplicationKey: dedupKey,
        attempts: 0,
        requestPreview: preview,
        error: `Missing host secret for credential "${config.credentialRef.refName}"`,
      };
    }
    const scheme = config.credentialRef.scheme ?? 'bearer';
    if (scheme === 'bearer') {
      runtimeHeaders['Authorization'] = `Bearer ${secret}`;
    } else if (scheme === 'basic') {
      runtimeHeaders['Authorization'] = `Basic ${secret}`;
    } else {
      runtimeHeaders[config.credentialRef.headerName ?? 'X-API-Key'] = secret;
    }
  }

  // 3. Execute with host-enforced retry & exponential backoff policy
  const maxAttempts = Math.max(1, config.retryPolicy?.maxAttempts ?? 1);
  const initialDelay = Math.max(0, config.retryPolicy?.initialDelayMs ?? 150);
  const backoff = config.retryPolicy?.backoffFactor ?? 2;
  const retryStatuses = new Set(
    config.retryPolicy?.retryOnStatuses ?? DEFAULT_RETRY_STATUSES,
  );

  let lastStatus: number | undefined;
  let lastError: string | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await host.httpClient({
        method: config.method,
        url: config.url,
        headers: runtimeHeaders,
        body: preview.body,
      });
      lastStatus = res.status;

      if (res.status >= 200 && res.status < 300) {
        if (dedupKey && host.dedupStore) {
          host.dedupStore.set(dedupKey, res.body, now);
        }
        return {
          status: 'success',
          skippedDuplicate: false,
          deduplicationKey: dedupKey,
          attempts: attempt,
          statusCode: res.status,
          requestPreview: preview,
          response: res.body,
        };
      }

      lastError = `HTTP ${res.status}`;
      if (attempt < maxAttempts && retryStatuses.has(res.status)) {
        if (host.sleep) {
          await host.sleep(initialDelay * Math.pow(backoff, attempt - 1));
        }
        continue;
      }

      return {
        status: 'error',
        skippedDuplicate: false,
        deduplicationKey: dedupKey,
        attempts: attempt,
        statusCode: res.status,
        requestPreview: preview,
        response: res.body,
        error: lastError,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt < maxAttempts) {
        if (host.sleep) {
          await host.sleep(initialDelay * Math.pow(backoff, attempt - 1));
        }
        continue;
      }
      return {
        status: 'error',
        skippedDuplicate: false,
        deduplicationKey: dedupKey,
        attempts: attempt,
        statusCode: lastStatus,
        requestPreview: preview,
        error: lastError,
      };
    }
  }

  return {
    status: 'error',
    skippedDuplicate: false,
    deduplicationKey: dedupKey,
    attempts: maxAttempts,
    statusCode: lastStatus,
    requestPreview: preview,
    error: lastError ?? 'Integration failed',
  };
}
