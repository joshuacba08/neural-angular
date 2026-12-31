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
  type EnvironmentProviders,
} from '@angular/core';
import { Observable } from 'rxjs';

/** What the server passes to Angular with each page. */
export interface NeuralLocalApiContext {
  /** Answers a request to the API of the server, for example `app.fetch`. */
  readonly neuralLocalApi: (request: Request) => Response | Promise<Response>;
}

export interface NeuralLocalApiOptions {
  /** Where the API is. Default: `/api`. */
  path?: string;
}

/**
 * While the server renders a page, answers the reads of its own API inside the
 * process, instead of calling itself over the network. The network can fail or
 * ask for a password, for example in a protected preview.
 *
 * Provide it in the server configuration, and pass the API to Angular:
 *
 * ```ts
 * angularApp.handle(request, {
 *   neuralLocalApi: (request) => app.fetch(request),
 * } satisfies NeuralLocalApiContext);
 * ```
 *
 * It answers the `GET` requests of `HttpClient` and `httpResource()` that read
 * JSON or text. They have the headers that the page writes, as over HTTP: the
 * cookies of the person are not added. The other requests still use HTTP, and
 * so does everything in the browser and in the build.
 */
export function provideNeuralLocalApi(
  options: NeuralLocalApiOptions = {},
): EnvironmentProviders {
  const path = `/${(options.path ?? 'api').replace(/^\/+|\/+$/g, '')}/`;
  return makeEnvironmentProviders([
    { provide: HttpBackend, useFactory: () => new LocalApiBackend(path) },
  ]);
}

/** Below every interceptor, so the browser still reuses the answers. */
class LocalApiBackend extends FetchBackend {
  private readonly page = inject(REQUEST, { optional: true });
  private readonly api = (
    inject(REQUEST_CONTEXT, {
      optional: true,
    }) as Partial<NeuralLocalApiContext> | null
  )?.neuralLocalApi;
  private readonly injectorRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);

  constructor(private readonly path: string) {
    super();
  }

  override handle(
    request: HttpRequest<unknown>,
  ): Observable<HttpEvent<unknown>> {
    const { api, page } = this;
    const url = page && new URL(request.urlWithParams, page.url);
    const isLocal =
      api &&
      url &&
      request.method === 'GET' &&
      (request.responseType === 'json' || request.responseType === 'text') &&
      url.origin === new URL(page.url).origin &&
      url.pathname.startsWith(this.path);
    return isLocal ? this.run(request, url.href, api) : super.handle(request);
  }

  private run(
    request: HttpRequest<unknown>,
    url: string,
    api: NeuralLocalApiContext['neuralLocalApi'],
  ): Observable<HttpEvent<unknown>> {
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
        .runOutsideAngular(() => answer(request, url, api, aborter.signal))
        .then((response) => {
          if (response instanceof HttpResponse) {
            observer.next(response);
            observer.complete();
          } else {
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
}

/** What `HttpClient` makes of the same response when it comes over HTTP. */
async function answer(
  request: HttpRequest<unknown>,
  url: string,
  api: NeuralLocalApiContext['neuralLocalApi'],
  signal: AbortSignal,
): Promise<HttpResponse<unknown> | HttpErrorResponse> {
  const headers = new Headers();
  for (const name of request.headers.keys()) {
    headers.set(name, request.headers.getAll(name)!.join(','));
  }
  if (!headers.has('accept')) {
    headers.set('accept', 'application/json, text/plain, */*');
  }
  const response = await api(new Request(url, { headers, signal }));
  const text = await response.text();
  const init = {
    headers: new HttpHeaders(response.headers),
    status: response.status,
    statusText: response.statusText,
    url,
  };
  let body: unknown = text;
  if (request.responseType === 'json') {
    try {
      body = text ? JSON.parse(text) : null;
    } catch (error) {
      // An error can have a page of text. A good answer must have JSON.
      if (response.ok) {
        return new HttpErrorResponse({ ...init, error: { error, text } });
      }
    }
  }
  return response.ok
    ? new HttpResponse({ ...init, body })
    : new HttpErrorResponse({ ...init, error: body });
}
