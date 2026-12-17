import type {
  NFlowEdgeExecutionTelemetry,
  NFlowExecutionEvent,
  NFlowExecutionState,
  NFlowExecutionSummary,
  NFlowExecutionTrace,
  NFlowNodeExecutionTelemetry,
} from './types.js';

/** Returns the state of a flow that has not run. */
export function createEmptyExecutionState(): NFlowExecutionState {
  return {
    runId: null,
    status: 'idle',
    nodeTelemetry: {},
    edgeTelemetry: {},
    stepIndex: -1,
    totalSteps: 0,
    activeEvent: null,
  };
}

/** Starts an empty trace for a run. */
export function createExecutionTrace(
  runId: string,
  name?: string,
  startedAt = 0,
): NFlowExecutionTrace {
  return {
    runId,
    name,
    startedAt,
    status: 'running',
    events: [],
  };
}

/** Returns a trace with one more event. Completion and error events also update its status. */
export function appendExecutionEvent(
  trace: NFlowExecutionTrace,
  event: NFlowExecutionEvent,
): NFlowExecutionTrace {
  const events = [...trace.events, event];
  let status = trace.status;
  let finishedAt = trace.finishedAt;

  if (event.kind === 'run-complete') {
    status = event.status ?? 'success';
    finishedAt = event.timestamp;
  } else if (event.kind === 'run-error') {
    status = 'error';
    finishedAt = event.timestamp;
  } else if (event.kind === 'run-start') {
    status = 'running';
  }

  return {
    ...trace,
    status,
    finishedAt,
    events,
  };
}

/**
 * Pure UTF-8 byte-length estimate for JSON payloads (SSR & browser safe, zero dependencies).
 */
export function estimatePayloadBytes(payload: unknown): number {
  if (payload === undefined) {
    return 0;
  }
  try {
    const serialized =
      typeof payload === 'string' ? payload : JSON.stringify(payload);
    if (!serialized) {
      return 0;
    }
    let bytes = 0;
    for (let i = 0; i < serialized.length; i++) {
      const code = serialized.charCodeAt(i);
      if (code < 0x80) bytes += 1;
      else if (code < 0x800) bytes += 2;
      else if (code < 0xd800 || code >= 0xe000) bytes += 3;
      else {
        i++;
        bytes += 4;
      }
    }
    return bytes;
  } catch {
    return 0;
  }
}

/** Returns a short text for a payload. */
export function formatPayloadPreview(
  payload: unknown,
  maxLength = 42,
): string {
  if (payload === undefined || payload === null) {
    return '';
  }
  if (typeof payload === 'string') {
    return payload.length > maxLength
      ? `${payload.slice(0, maxLength - 1)}…`
      : payload;
  }
  try {
    const raw = JSON.stringify(payload);
    return raw.length > maxLength ? `${raw.slice(0, maxLength - 1)}…` : raw;
  } catch {
    return '[payload]';
  }
}

/**
 * Deterministically reconstructs the full execution overlay state at any step index
 * for Time-Travel Execution Replay.
 */
export function reconstructExecutionStateAt(
  trace: NFlowExecutionTrace,
  stepIndex: number,
): NFlowExecutionState {
  const totalSteps = trace.events.length;
  if (totalSteps === 0) {
    return {
      runId: trace.runId,
      status: trace.status,
      nodeTelemetry: {},
      edgeTelemetry: {},
      stepIndex: -1,
      totalSteps: 0,
      activeEvent: null,
    };
  }

  const clampedStep = Math.max(0, Math.min(stepIndex, totalSteps - 1));
  const nodeTelemetry: Record<string, NFlowNodeExecutionTelemetry> = {};
  const edgeTelemetry: Record<string, NFlowEdgeExecutionTelemetry> = {};
  let runStatus: NFlowExecutionState['status'] = 'running';

  for (let i = 0; i <= clampedStep; i++) {
    const event = trace.events[i];
    const isCurrentStep = i === clampedStep;

    if (event.kind === 'run-start') {
      runStatus = 'running';
      continue;
    }

    if (event.kind === 'run-complete') {
      runStatus = event.status ?? 'success';
      for (const edgeId of Object.keys(edgeTelemetry)) {
        edgeTelemetry[edgeId] = { ...edgeTelemetry[edgeId], active: false };
      }
      continue;
    }

    if (event.kind === 'run-error') {
      runStatus = 'error';
      for (const edgeId of Object.keys(edgeTelemetry)) {
        edgeTelemetry[edgeId] = { ...edgeTelemetry[edgeId], active: false };
      }
      continue;
    }

    if (event.kind === 'node-status' && event.nodeId) {
      const prev = nodeTelemetry[event.nodeId];
      const nextStatus = event.status ?? prev?.status ?? 'running';
      nodeTelemetry[event.nodeId] = {
        ...prev,
        nodeId: event.nodeId,
        status: nextStatus,
        startedAt:
          prev?.startedAt ??
          (nextStatus === 'running' ? event.timestamp : undefined),
        finishedAt:
          nextStatus === 'success' ||
          nextStatus === 'error' ||
          nextStatus === 'skipped'
            ? event.timestamp
            : prev?.finishedAt,
        latencyMs: event.latencyMs ?? prev?.latencyMs,
        tokens: event.tokens ?? prev?.tokens,
        promptTokens: event.promptTokens ?? prev?.promptTokens,
        completionTokens: event.completionTokens ?? prev?.completionTokens,
        costUsd: event.costUsd ?? prev?.costUsd,
        progress: event.progress ?? (nextStatus === 'success' ? 100 : prev?.progress),
        inputPayload:
          event.inputPayload !== undefined
            ? event.inputPayload
            : prev?.inputPayload,
        outputPayload:
          event.outputPayload !== undefined
            ? event.outputPayload
            : event.payload !== undefined
              ? event.payload
              : prev?.outputPayload,
        model: event.model ?? prev?.model,
        error: event.error ?? (nextStatus === 'error' ? prev?.error : undefined),
      };
      continue;
    }

    if (event.kind === 'edge-transfer' && event.edgeId) {
      const prev = edgeTelemetry[event.edgeId];
      const payload =
        event.payload !== undefined ? event.payload : prev?.payload;
      edgeTelemetry[event.edgeId] = {
        ...prev,
        edgeId: event.edgeId,
        status: event.status ?? 'success',
        active: isCurrentStep,
        payload,
        payloadLabel:
          event.payloadLabel ??
          prev?.payloadLabel ??
          (payload !== undefined ? formatPayloadPreview(payload, 28) : undefined),
        tokens: event.tokens ?? prev?.tokens,
        bytes:
          payload !== undefined
            ? estimatePayloadBytes(payload)
            : prev?.bytes,
        latencyMs: event.latencyMs ?? prev?.latencyMs,
        transferredAt: event.timestamp,
        transferCount: (prev?.transferCount ?? 0) + 1,
      };
    }
  }

  return {
    runId: trace.runId,
    status: runStatus,
    nodeTelemetry,
    edgeTelemetry,
    stepIndex: clampedStep,
    totalSteps,
    activeEvent: trace.events[clampedStep] ?? null,
  };
}

/** Counts the nodes by status and totals the latency and other metrics of a run. */
export function summarizeExecutionState(
  state: NFlowExecutionState,
): NFlowExecutionSummary {
  const nodes = Object.values(state.nodeTelemetry);
  const edges = Object.values(state.edgeTelemetry);

  let succeeded = 0;
  let running = 0;
  let errored = 0;
  let queued = 0;
  let skipped = 0;
  let totalLatencyMs = 0;
  let totalTokens = 0;
  let totalCostUsd = 0;

  for (const node of nodes) {
    if (node.status === 'success') succeeded++;
    else if (node.status === 'running') running++;
    else if (node.status === 'error') errored++;
    else if (node.status === 'queued') queued++;
    else if (node.status === 'skipped') skipped++;

    if (typeof node.latencyMs === 'number') totalLatencyMs += node.latencyMs;
    if (typeof node.tokens === 'number') totalTokens += node.tokens;
    if (typeof node.costUsd === 'number') totalCostUsd += node.costUsd;
  }

  let edgeTransfers = 0;
  for (const edge of edges) {
    edgeTransfers += edge.transferCount ?? (edge.transferredAt ? 1 : 0);
  }

  return {
    totalNodes: nodes.length,
    succeeded,
    running,
    errored,
    queued,
    skipped,
    totalLatencyMs: Math.round(totalLatencyMs),
    totalTokens,
    totalCostUsd: Math.round(totalCostUsd * 100000) / 100000,
    edgeTransfers,
  };
}
