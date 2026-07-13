import {
  isDevMode,
  makeEnvironmentProviders,
  type EnvironmentProviders,
} from '@angular/core';
import {
  provideServerRendering,
  withRoutes,
  type ServerRenderingOptions,
  type ServerRoute,
} from '@angular/ssr';
import {
  provideNeuralRequestContextFactory,
  type NeuralProxyTrust,
} from '../request/index.js';

export interface NeuralServerRuntimeOptions {
  allowedHosts?: readonly string[];
  trustProxyHeaders?: NeuralProxyTrust;
  canonicalOrigin?: string;
  locale?: string;
  requestId?: string;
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

export interface NeuralServerRenderingOptions extends Partial<ServerRenderingOptions> {
  routes: ServerRoute[];
  allowedHosts?: readonly string[];
  trustProxyHeaders?: NeuralProxyTrust;
  canonicalOrigin?: string;
  diagnostics?: {
    enabled?: boolean;
    maxHtmlBytes?: number;
  };
}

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

/**
 * @deprecated Use Angular's `provideServerRendering(withRoutes(serverRoutes))`
 * together with `provideNeuralServerRuntime()` so Angular can see `withRoutes()`
 * directly during hybrid build route discovery.
 */
export function provideNeuralServerRendering(
  options: NeuralServerRenderingOptions,
): EnvironmentProviders {
  const {
    routes,
    allowedHosts,
    trustProxyHeaders,
    canonicalOrigin,
    diagnostics,
    ...serverOptions
  } = options;

  if (isDevMode()) {
    console.warn(
      'provideNeuralServerRendering() is deprecated. Use provideServerRendering(withRoutes(serverRoutes)) with provideNeuralServerRuntime().',
    );
  }

  const runtimeProviders = provideNeuralServerRuntime({
    allowedHosts,
    trustProxyHeaders,
    canonicalOrigin,
    diagnostics,
  });

  const angularProviders =
    typeof serverOptions.maxResponseBodySize === 'number'
      ? provideServerRendering(
          { maxResponseBodySize: serverOptions.maxResponseBodySize },
          withRoutes(routes),
        )
      : provideServerRendering(withRoutes(routes));

  return makeEnvironmentProviders([angularProviders, runtimeProviders]);
}
