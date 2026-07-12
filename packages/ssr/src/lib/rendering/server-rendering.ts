import type { EnvironmentProviders } from '@angular/core';
import {
  provideServerRendering,
  withRoutes,
  type ServerRenderingOptions,
  type ServerRoute,
} from '@angular/ssr';

export interface NeuralServerRenderingOptions extends Partial<ServerRenderingOptions> {
  routes: ServerRoute[];
  allowedHosts?: readonly string[];
  trustProxyHeaders?: boolean;
  canonicalOrigin?: string;
  diagnostics?: {
    enabled?: boolean;
    maxHtmlBytes?: number;
  };
}

export function provideNeuralServerRendering(
  options: NeuralServerRenderingOptions,
): EnvironmentProviders {
  const { routes, allowedHosts, trustProxyHeaders, canonicalOrigin, diagnostics, ...serverOptions } =
    options;

  void allowedHosts;
  void trustProxyHeaders;
  void canonicalOrigin;
  void diagnostics;

  return typeof serverOptions.maxResponseBodySize === 'number'
    ? provideServerRendering(
        { maxResponseBodySize: serverOptions.maxResponseBodySize },
        withRoutes(routes),
      )
    : provideServerRendering(withRoutes(routes));
}
