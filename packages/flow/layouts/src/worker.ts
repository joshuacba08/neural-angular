import type {
  NFlowLayout,
  NFlowLayoutChoice,
  NFlowLayoutGraph,
  NFlowLayoutOptions,
  NFlowLayoutResult,
} from '@neuralangular/angular-flow/core';

import { N_FLOW_LAYOUTS } from './choices.js';

interface Task {
  readonly id: string;
  readonly graph: NFlowLayoutGraph;
  readonly options: NFlowLayoutOptions;
}

type Answer = { readonly result: NFlowLayoutResult } | { readonly error: string };

/**
 * Runs the layouts that the page asks for. Call it in the file of the worker.
 * Give it your own list to add other layouts.
 */
export function runLayoutWorker(
  choices: readonly NFlowLayoutChoice[] = N_FLOW_LAYOUTS,
): void {
  addEventListener('message', async ({ data }: MessageEvent<Task>) => {
    let answer: Answer;
    try {
      const choice = choices.find(({ id }) => id === data.id);
      if (!choice) {
        throw new Error(`The worker does not have the layout "${data.id}".`);
      }
      const options = { ...choice.options, ...data.options };
      // To cancel it, the page stops the whole worker.
      const { signal } = new AbortController();
      answer = { result: await choice.layout(data.graph, options, signal) };
    } catch (error) {
      answer = { error: error instanceof Error ? error.message : String(error) };
    }
    postMessage(answer);
  });
}

/**
 * Returns a layout that runs in a worker, so a big graph does not stop the page.
 * `createWorker` starts the file that calls `runLayoutWorker()`.
 */
export function createWorkerLayout(
  id: string,
  createWorker: () => Worker,
): NFlowLayout {
  return ({ nodes, edges }, options, signal) =>
    new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const worker = createWorker();
      const stop = () => {
        signal.removeEventListener('abort', cancel);
        worker.terminate();
      };
      const cancel = () => {
        stop();
        reject(signal.reason);
      };
      signal.addEventListener('abort', cancel);
      worker.onmessage = ({ data }: MessageEvent<Answer>) => {
        stop();
        if ('error' in data) {
          reject(new Error(data.error));
        } else {
          resolve(data.result);
        }
      };
      worker.onerror = (event) => {
        stop();
        reject(new Error(event.message || 'The layout worker did not start.'));
      };
      const { timeKey } = options;
      const task: Task = {
        id,
        options,
        graph: {
          edges,
          // The rest of the data can have things that do not go to a worker, such as functions.
          nodes: nodes.map(({ data, ...node }) =>
            timeKey ? { ...node, data: { [timeKey]: data?.[timeKey] } } : node,
          ),
        },
      };
      worker.postMessage(task);
    });
}
