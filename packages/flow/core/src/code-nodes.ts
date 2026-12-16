import type {
  NFlowCodeExecutionResult,
  NFlowCodeFieldType,
  NFlowCodeFixtureResult,
  NFlowCodeModuleVersion,
  NFlowCodeNodeData,
  NFlowCodeRunner,
  NFlowCodeSandboxLimits,
  NFlowCodeSchemaField,
  NFlowCodeTestSuiteResult,
  NFlowNode,
  NFlowPoint,
} from './types.js';

/**
 * Deterministic, zero-dependency FNV-1a 32-bit hex digest for module source integrity.
 */
export function computeModuleChecksum(source: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function matchesFieldType(value: unknown, expected: NFlowCodeFieldType): boolean {
  if (expected === 'any') return true;
  if (expected === 'array') return Array.isArray(value);
  if (expected === 'object') {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
  if (expected === 'number') {
    return typeof value === 'number' && !Number.isNaN(value);
  }
  return typeof value === expected;
}

/**
 * Validates an input or output record against a code module's typed field schema.
 */
export function validateCodePayloadAgainstSchema(
  payload: unknown,
  fields: readonly NFlowCodeSchemaField[],
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: ['Payload must be a plain JSON object'] };
  }
  const record = payload as Record<string, unknown>;
  for (const field of fields) {
    const val = record[field.name];
    if (val === undefined || val === null) {
      if (field.required !== false) {
        errors.push(`Missing required field "${field.name}" (${field.type})`);
      }
      continue;
    }
    if (!matchesFieldType(val, field.type)) {
      errors.push(
        `Field "${field.name}" expected ${field.type} but received ${Array.isArray(val) ? 'array' : typeof val}`,
      );
    }
  }
  return { valid: errors.length === 0, errors };
}

export interface NFlowCodeModuleRegistry {
  publish(module: NFlowCodeModuleVersion): NFlowCodeModuleVersion;
  get(moduleId: string, version?: string): NFlowCodeModuleVersion | null;
  listVersions(moduleId: string): NFlowCodeModuleVersion[];
  listModules(): NFlowCodeModuleVersion[];
  pinVersion(moduleId: string, version: string): NFlowCodeModuleVersion | null;
}

/**
 * Versioned registry for executable JS/TS code modules with immutable version pinning.
 */
export function createCodeModuleRegistry(): NFlowCodeModuleRegistry {
  const byModule = new Map<string, Map<string, NFlowCodeModuleVersion>>();

  return {
    publish(module) {
      let versions = byModule.get(module.moduleId);
      if (!versions) {
        versions = new Map();
        byModule.set(module.moduleId, versions);
      }
      const existing = versions.get(module.version);
      if (existing?.pinned) {
        throw new Error(
          `Cannot overwrite pinned module ${module.moduleId}@${module.version}. Publish a new version instead.`,
        );
      }
      const stored: NFlowCodeModuleVersion = {
        ...module,
        checksum: module.checksum ?? computeModuleChecksum(module.source),
        inputs: module.inputs.map((f) => ({ ...f })),
        outputs: module.outputs.map((f) => ({ ...f })),
        tests: module.tests.map((t) => ({
          ...t,
          input: { ...t.input },
          expectedOutput: { ...t.expectedOutput },
        })),
        limits: { ...module.limits },
      };
      versions.set(stored.version, stored);
      return stored;
    },

    get(moduleId, version) {
      const versions = byModule.get(moduleId);
      if (!versions || versions.size === 0) {
        return null;
      }
      if (version) {
        return versions.get(version) ?? null;
      }
      const all = [...versions.values()];
      return all[all.length - 1] ?? null;
    },

    listVersions(moduleId) {
      const versions = byModule.get(moduleId);
      return versions ? [...versions.values()] : [];
    },

    listModules() {
      const latest: NFlowCodeModuleVersion[] = [];
      for (const versions of byModule.values()) {
        const all = [...versions.values()];
        if (all.length > 0) {
          latest.push(all[all.length - 1]);
        }
      }
      return latest;
    },

    pinVersion(moduleId, version) {
      const versions = byModule.get(moduleId);
      const target = versions?.get(version);
      if (!target) {
        return null;
      }
      const pinned: NFlowCodeModuleVersion = { ...target, pinned: true };
      versions!.set(version, pinned);
      return pinned;
    },
  };
}

export interface NFlowGuardedHandlerContext {
  limits: NFlowCodeSandboxLimits;
  log: (message: string) => void;
  requestNetwork: (url: string) => Promise<unknown>;
  reportMemoryMb: (mb: number) => void;
}

export type NFlowGuardedModuleHandler = (
  input: Record<string, unknown>,
  ctx: NFlowGuardedHandlerContext,
) => Promise<Record<string, unknown>> | Record<string, unknown>;

/**
 * Host-side guarded runner helper that executes registered module handlers while
 * strictly enforcing timeoutMs, maxMemoryMb, and network isolation policies.
 */
export function createGuardedCodeRunner(
  handlers: Record<string, NFlowGuardedModuleHandler>,
  options: {
    fetchImpl?: (url: string) => Promise<unknown>;
  } = {},
): NFlowCodeRunner {
  return {
    async execute({ module, input, limits }) {
      const keyExact = `${module.moduleId}@${module.version}`;
      const handler = handlers[keyExact] ?? handlers[module.moduleId];
      if (!handler) {
        return {
          durationMs: 0,
          error: `No host runner handler registered for ${keyExact}`,
        };
      }

      const logs: string[] = [];
      let memoryMb = 4;
      let networkBlockedCount = 0;

      const ctx: NFlowGuardedHandlerContext = {
        limits,
        log: (msg) => logs.push(msg),
        reportMemoryMb: (mb) => {
          memoryMb = Math.max(memoryMb, mb);
          if (memoryMb > limits.maxMemoryMb) {
            throw new Error(
              `Memory limit exceeded: ${memoryMb}MB > ${limits.maxMemoryMb}MB`,
            );
          }
        },
        requestNetwork: async (url) => {
          if (!limits.allowNetwork) {
            networkBlockedCount++;
            throw new Error(
              `Network access blocked by sandbox policy for ${url}`,
            );
          }
          if (limits.allowedHosts && limits.allowedHosts.length > 0) {
            let host = '';
            try {
              host = new URL(url).hostname;
            } catch {
              networkBlockedCount++;
              throw new Error(`Invalid egress URL: ${url}`);
            }
            if (!limits.allowedHosts.includes(host)) {
              networkBlockedCount++;
              throw new Error(
                `Host "${host}" is not in allowedHosts sandbox allowlist`,
              );
            }
          }
          if (!options.fetchImpl) {
            throw new Error('No host fetchImpl provided to runner');
          }
          return options.fetchImpl(url);
        },
      };

      const started = performanceNowSafe();
      try {
        const execPromise = Promise.resolve(handler(input, ctx));
        const output =
          limits.timeoutMs > 0
            ? await raceWithTimeout(execPromise, limits.timeoutMs)
            : await execPromise;
        const durationMs = Math.max(
          1,
          Math.round(performanceNowSafe() - started),
        );
        return {
          output,
          durationMs,
          memoryMb,
          networkBlockedCount,
          logs,
        };
      } catch (err) {
        const durationMs = Math.max(
          1,
          Math.round(performanceNowSafe() - started),
        );
        return {
          durationMs,
          memoryMb,
          networkBlockedCount,
          logs,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    },
  };
}

function performanceNowSafe(): number {
  return typeof globalThis.performance?.now === 'function'
    ? globalThis.performance.now()
    : 0;
}

function raceWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = globalThis.setTimeout(() => {
      reject(new Error(`Execution timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (val) => {
        globalThis.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        globalThis.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Executes a versioned code module through the isolated host runner with
 * strict input & output schema validation.
 */
export async function runCodeModuleWithValidation(
  module: NFlowCodeModuleVersion,
  input: Record<string, unknown>,
  runner: NFlowCodeRunner,
): Promise<NFlowCodeExecutionResult> {
  const inCheck = validateCodePayloadAgainstSchema(input, module.inputs);
  if (!inCheck.valid) {
    return {
      status: 'error',
      moduleId: module.moduleId,
      version: module.version,
      durationMs: 0,
      validationErrors: inCheck.errors,
      error: `Input validation failed: ${inCheck.errors.join('; ')}`,
    };
  }

  const res = await runner.execute({
    module,
    input,
    limits: module.limits,
  });

  if (res.error || !res.output) {
    return {
      status: 'error',
      moduleId: module.moduleId,
      version: module.version,
      durationMs: res.durationMs,
      memoryMb: res.memoryMb,
      networkBlockedCount: res.networkBlockedCount,
      logs: res.logs,
      error: res.error ?? 'Code module produced no output object',
    };
  }

  const outCheck = validateCodePayloadAgainstSchema(res.output, module.outputs);
  if (!outCheck.valid) {
    return {
      status: 'error',
      moduleId: module.moduleId,
      version: module.version,
      output: res.output,
      durationMs: res.durationMs,
      memoryMb: res.memoryMb,
      networkBlockedCount: res.networkBlockedCount,
      logs: res.logs,
      validationErrors: outCheck.errors,
      error: `Output validation failed: ${outCheck.errors.join('; ')}`,
    };
  }

  return {
    status: 'success',
    moduleId: module.moduleId,
    version: module.version,
    output: res.output,
    durationMs: res.durationMs,
    memoryMb: res.memoryMb,
    networkBlockedCount: res.networkBlockedCount,
    logs: res.logs,
  };
}

function deepEqualJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) < 1e-6;
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqualJson(v, b[i]));
  }
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k) => deepEqualJson(objA[k], objB[k]));
}

/**
 * Runs all fixture tests attached to a versioned code module independently
 * via the host runner, returning a full pass/fail report.
 */
export async function runCodeModuleTests(
  module: NFlowCodeModuleVersion,
  runner: NFlowCodeRunner,
): Promise<NFlowCodeTestSuiteResult> {
  const results: NFlowCodeFixtureResult[] = [];
  let passed = 0;

  for (const test of module.tests) {
    const exec = await runCodeModuleWithValidation(module, test.input, runner);
    if (exec.status === 'error') {
      results.push({
        testId: test.id,
        name: test.name,
        passed: false,
        durationMs: exec.durationMs,
        actualOutput: exec.output,
        expectedOutput: test.expectedOutput,
        error: exec.error,
      });
      continue;
    }

    const expectedKeys = Object.keys(test.expectedOutput);
    const matched = expectedKeys.every((k) =>
      deepEqualJson(exec.output?.[k], test.expectedOutput[k]),
    );
    if (matched) {
      passed++;
    }
    results.push({
      testId: test.id,
      name: test.name,
      passed: matched,
      durationMs: exec.durationMs,
      actualOutput: exec.output,
      expectedOutput: test.expectedOutput,
      error: matched ? undefined : 'Output mismatch against expected fixture',
    });
  }

  return {
    moduleId: module.moduleId,
    version: module.version,
    passed,
    failed: results.length - passed,
    total: results.length,
    allPassed: passed === results.length,
    results,
  };
}

/**
 * Instantiates a reusable `type: 'code'` workflow node referencing a published
 * (and optionally pinned) module version.
 */
export function createCodeNodeFromModule(
  module: NFlowCodeModuleVersion,
  position: NFlowPoint,
  nodeId: string,
  options: { pin?: boolean } = {},
): NFlowNode<NFlowCodeNodeData> {
  const shouldPin = options.pin ?? Boolean(module.pinned);
  return {
    id: nodeId,
    type: 'code',
    position: { ...position },
    data: {
      moduleId: module.moduleId,
      name: module.name,
      version: module.version,
      pinnedVersion: shouldPin ? module.version : undefined,
      language: module.language,
      inputs: module.inputs.map((f) => ({ ...f })),
      outputs: module.outputs.map((f) => ({ ...f })),
      limits: { ...module.limits },
    },
  };
}
