import {
  FetchBackend,
  HttpBackend,
  HttpErrorResponse,
  HttpEventType,
  HttpHeaders,
  HttpResponse,
  type HttpEvent,
  type HttpRequest,
} from '@angular/common/http';
import {
  DestroyRef,
  inject,
  makeEnvironmentProviders,
  NgZone,
  REQUEST,
  REQUEST_CONTEXT,
  RESPONSE_INIT,
  type EnvironmentProviders,
} from '@angular/core';
import { Observable } from 'rxjs';
// Types only: the server code stays in the bundle of the server.
import type { LocalApiContext, LocalApiRead } from '../server/local.js';

interface LocalCall {
  readonly read: LocalApiRead;
  readonly url: string;
  readonly page: Request;
}

// What the browser sends by itself with the same read, and what a trusted
// proxy adds. The rest describes the page, not the read.
const PAGE_HEADERS = [
  'accept-language',
  'cookie',
  'user-agent',
  'x-forwarded-for',
  'x-real-ip',
];
const SHARED_CACHE_HEADERS = [
  'CDN-Cache-Control',
  'Surrogate-Control',
  'Vercel-CDN-Cache-Control',
];

/**
 * While a page is rendered, answer the reads that `createLocalApi` offers
 * inside the process, instead of calling the same server over HTTP. The
 * interceptors and the whole route still run, so its policies apply once.
 * Express middleware does not run.
 *
 * Provide it in the server configuration, which must extend the one that calls
 * `provideHttpClient`. Every other request keeps HTTP, and so does everything
 * when the server does not pass `createLocalApi` to Angular.
 */
export function provideLocalApi(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: HttpBackend, useFactory: () => new LocalApiBackend() },
  ]);
}

/** Below every interceptor, including the ones that Angular adds. */
class LocalApiBackend extends FetchBackend {
  private readonly page = inject(REQUEST, { optional: true });
  private readonly api = (
    inject(REQUEST_CONTEXT, { optional: true }) as
      | Partial<LocalApiContext>
      | null
      | undefined
  )?.neuralApi;
  private readonly pageResponse = inject(RESPONSE_INIT, { optional: true });
  private readonly injectorRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);

  override handle(
    request: HttpRequest<unknown>,
  ): Observable<HttpEvent<unknown>> {
    const call = this.findCall(request);
    return call ? this.run(request, call) : super.handle(request);
  }

  /** `undefined` keeps HTTP. Decided before running anything. */
  private findCall(request: HttpRequest<unknown>): LocalCall | undefined {
    const { api, page } = this;
    // There is no page request in the browser or in a prerender.
    if (
      !api ||
      !page ||
      request.method !== 'GET' ||
      request.responseType !== 'json'
    ) {
      return undefined;
    }
    const url = new URL(request.urlWithParams, page.url);
    if (url.origin !== new URL(page.url).origin) return undefined;
    const read = api.find(url.pathname);
    return read && { read, url: url.href, page };
  }

  private run(
    request: HttpRequest<unknown>,
    { read, url, page }: LocalCall,
  ): Observable<HttpEvent<unknown>> {
    if (read.protected) this.keepPagePrivate();
    return new Observable((observer) => {
      const aborter = new AbortController();
      const fail = (error: unknown) =>
        observer.error(new HttpErrorResponse({ error, status: 0, url }));
      const timer = request.timeout
        ? this.zone.runOutsideAngular(() =>
            setTimeout(
              () => fail(new DOMException('signal timed out', 'TimeoutError')),
              request.timeout,
            ),
          )
        : undefined;
      const release = this.injectorRef.onDestroy(() => observer.unsubscribe());

      observer.next({ type: HttpEventType.Sent });
      this.zone
        .runOutsideAngular(() =>
          answer(
            read,
            new Request(url, { headers: headersOf(request, page) }),
            aborter.signal,
          ),
        )
        .then((response) => {
          if (response instanceof HttpResponse) {
            observer.next(response);
            observer.complete();
          } else {
            // Never repeated over HTTP: the server has already answered.
            observer.error(response);
          }
        })
        .catch(fail);

      return () => {
        release();
        clearTimeout(timer);
        aborter.abort();
      };
    });
  }

  /** The page now depends on who asked for it, so no cache may share it. */
  private keepPagePrivate(): void {
    if (!this.pageResponse) return;
    const headers = new Headers(this.pageResponse.headers);
    headers.set('Cache-Control', 'private, no-store');
    for (const name of SHARED_CACHE_HEADERS) headers.delete(name);
    this.pageResponse.headers = headers;
  }
}

function headersOf(request: HttpRequest<unknown>, page: Request): Headers {
  const headers = new Headers();
  for (const name of PAGE_HEADERS) {
    const value = page.headers.get(name);
    if (value === null) continue;
    if (name === 'cookie' && request.credentials === 'omit') continue;
    headers.set(name, value);
  }
  for (const name of request.headers.keys()) {
    headers.set(name, request.headers.getAll(name)!.join(','));
  }
  if (!headers.has('accept')) {
    headers.set('accept', 'application/json, text/plain, */*');
  }
  return headers;
}

/** What `HttpClient` would build from the same response over the network. */
async function answer(
  read: LocalApiRead,
  request: Request,
  signal: AbortSignal,
): Promise<HttpResponse<unknown> | HttpErrorResponse> {
  const response = await read.fetch(request, signal);
  const text = await response.text();
  const body: unknown = text ? JSON.parse(text) : null;
  const init = {
    headers: new HttpHeaders(response.headers),
    status: response.status,
    statusText: response.statusText,
    url: request.url,
  };
  return response.ok
    ? new HttpResponse({ ...init, body })
    : new HttpErrorResponse({ ...init, error: body });
}
