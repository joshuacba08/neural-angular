import { InjectionToken, makeEnvironmentProviders, type EnvironmentProviders } from '@angular/core';

export interface NeuralRequestContext {
  id: string;
  url: URL;
  origin: string;
  host: string;
  protocol: 'http:' | 'https:';
  locale?: string;
  trustedProxy: boolean;
}

export interface NeuralRequestContextOptions {
  request: Request;
  allowedHosts?: readonly string[];
  trustProxyHeaders?: boolean;
  canonicalOrigin?: string;
  locale?: string;
  requestId?: string;
}

export const NEURAL_REQUEST_CONTEXT = new InjectionToken<NeuralRequestContext>(
  'NEURAL_REQUEST_CONTEXT',
);

let fallbackRequestId = 0;

export function createNeuralRequestContext(options: NeuralRequestContextOptions): NeuralRequestContext {
  const url = new URL(options.request.url);
  const forwardedHost = options.request.headers.get('x-forwarded-host');
  const forwardedProto = options.request.headers.get('x-forwarded-proto');
  const host = options.trustProxyHeaders && forwardedHost ? forwardedHost : url.host;
  const protocol =
    options.trustProxyHeaders && forwardedProto === 'https' ? 'https:' : url.protocol;

  assertAllowedHost(host, options.allowedHosts);

  const origin = options.canonicalOrigin ?? `${protocol}//${host}`;

  return {
    id: options.requestId ?? createRequestId(),
    url,
    origin,
    host,
    protocol: protocol === 'https:' ? 'https:' : 'http:',
    locale: options.locale ?? options.request.headers.get('accept-language')?.split(',')[0],
    trustedProxy: options.trustProxyHeaders === true,
  };
}

export function provideNeuralRequestContext(
  context: NeuralRequestContext,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NEURAL_REQUEST_CONTEXT,
      useValue: context,
    },
  ]);
}

function assertAllowedHost(host: string, allowedHosts: readonly string[] | undefined): void {
  if (!allowedHosts || allowedHosts.length === 0) {
    return;
  }

  if (!allowedHosts.includes(host)) {
    throw new Error(`Host "${host}" is not allowed by Neural SSR.`);
  }
}

function createRequestId(): string {
  const random = globalThis.crypto?.randomUUID?.();
  fallbackRequestId += 1;
  return random ?? `req_${fallbackRequestId.toString(36)}`;
}
