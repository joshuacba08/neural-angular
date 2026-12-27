import {
  makeEnvironmentProviders,
  type EnvironmentProviders,
} from '@angular/core';
import {
  provideNeuralRequestContextFactory,
  type NeuralRequestContextFactoryOptions,
} from '../request/index.js';

export interface NeuralServerRuntimeOptions extends NeuralRequestContextFactoryOptions {
  diagnostics?: {
    enabled?: boolean;
    maxHtmlBytes?: number;
  };
}

export type NeuralServerRuntimeOptionsFactory = (
  request: Request,
) => NeuralServerRuntimeOptions;

export type NeuralServerRuntimeOptionsSource =
  | NeuralServerRuntimeOptions
  | NeuralServerRuntimeOptionsFactory;

export function provideNeuralServerRuntime(
  source: NeuralServerRuntimeOptionsSource = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideNeuralRequestContextFactory((request) => {
      const options = typeof source === 'function' ? source(request) : source;
      const { diagnostics, ...requestOptions } = options;
      void diagnostics;

      return {
        ...requestOptions,
        trustProxyHeaders: requestOptions.trustProxyHeaders ?? false,
      };
    }),
  ]);
}
