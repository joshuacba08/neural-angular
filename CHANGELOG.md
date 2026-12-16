# Changelog

Record user-facing changes and important delivery updates under **Unreleased**.

## Unreleased

### Added

- **Angular UI:** Added layout components `NDivider`, `NFieldset`, `NPanel`, `NScrollArea`, and `NSplitter`.
- **Angular UI:** Added menus `NMenu`, `NContextMenu`, `NTieredMenu`, `NMenubar`, `NMegaMenu`, and `NDock`. Arrow key navigation is not implemented yet.
- **Angular UI:** Added form controls `NCascadeSelect`, `NTreeSelect`, and `NInputTags` with Reactive Forms support, plus `NLabel`, `NIftaLabel`, and the `nKeyFilter` directive. The `NTreeSelect` panel does not support arrow key navigation yet.
- **Angular UI:** Added `NConfirmDialog`, `NConfirmPopup`, and `NMessage` with the `NConfirmationService` and `NMessageService` services, and `NDynamicDialogService` as a typed wrapper over `NDialogService`.
- **Angular UI:** Added `NBlockUI`, `NFluid`, `NInplace`, `NMeterGroup`, `NScrollTop`, `NTag`, and `NTerminal`.
- **Angular UI:** Added data components `NPaginator`, `NTreeTable`, `NVirtualScroller`, and `NOrderList`. `NOrderList` supports Reactive Forms, drag and drop, and reordering with Alt+Up and Alt+Down. `NVirtualScroller` requires a fixed row height. Column sorting in `NTreeTable` is not available from the keyboard yet.
- **Angular UI:** Added the directives `nAnimateOnScroll`, `nAutoFocus`, `nBind`, `nClassNames`, `nFocusTrap`, `nRipple`, and `nStyleClass`.
- **Angular UI:** Added declarative `n-dialog`, `n-drawer`, `n-popover`, and `n-toast` usage alongside the existing services and directives.
- **Angular UI:** Added `NTabPanel` to show content for the active tab.
- **Angular UI:** Added motion utilities, also available from `@neuralangular/angular-ui/styles/motion`.
- **Angular UI:** Added alias exports for existing components, including `NInputText`, `NInputPassword`, `NInputMask`, `NInputColor`, `NToggleSwitch`, `NProgressBar`, `NProgressSpinner`, and `NCommandMenu`.

### Improved

- **Angular UI:** Dialogs accept a position and can be maximized, drawers support a `full` position, and both can be non-modal.
- **Angular UI:** Toasts support a `center` position, sticky messages, and the `secondary` and `contrast` variants.
- **Angular UI:** Tooltips can open on hover, focus, or both, close with Escape, and link to their host through `aria-describedby`.
- **Angular UI:** Dialogs, drawers, popovers, and toasts play an exit animation before they are removed.

### Fixed

- **Angular UI:** `NAlert` with the `warning` variant no longer throws because of an unregistered icon. It uses the same icon as `NMessage` and `NToast`.
- Added the MIT license file to the repository and to the UI, SSR, and Adapters packages.
- Updated the UI, SSR, and Adapters release workflows to authenticate to npm with GitHub OIDC through Trusted Publishing.

## Angular UI 0.2.0

### Added

- Added `NCheckbox` and `NRadioGroup` with native controls, standalone bindings, and Reactive Forms support.
- Added Reactive Forms support to existing text, numeric, date, selection, and media controls. The components retain their standalone inputs and events.
- Added an external Angular consumer test that builds and exercises the `npm pack` tarball in Chromium. CI runs the same test.

### Improved

- Improved keyboard navigation and screen reader support in `NAutoComplete`, `NMultiSelect`, `NListbox`, `NSelect`, and `NDatePicker`. The calendar distinguishes today and range endpoints and supports month and year jumps with the keyboard.
- Updated the playground demos for data display, steppers, and VRAM history.

### Fixed

- Dialog and drawer close notifications emit once and complete, including when browser history closes an overlay.
- The theme follows changes to the system preference while system mode is active.
- `NECharts` updates its options and theme and disposes its chart and resize observer when the component is removed.

## Angular SSR 0.3.0

### Added

- Added the `@neuralangular/angular-ssr/server` entry point. `defineNeuralServerEnv` validates server environment variables at startup and returns secrets as `NeuralSecret` values that print `[redacted]` when serialized. The entry refuses to run in a browser.
- Added `defineNeuralApiRoute` and `toNeuralNodeHandler` to the server entry point. Routes refuse cross-origin unsafe requests, accept only size-limited JSON bodies, can rate limit per client, time out upstream calls, default to `private, no-store`, and log unexpected errors with secrets redacted.
- `defineNeuralServerEnv` writes its schema without secret values when `NEURAL_VERIFY_SCHEMA` is set. `describeNeuralServerEnv` also exposes the schema directly.
- The server entry point imports only Node.js built-ins, so it loads outside an Angular build. `neuralEnv.url({ allowLocalHttp: true })` accepts `http:` for localhost.
- Added shared rate limit stores: `createNeuralUpstashRateLimitStore` over Upstash's REST API, and `createNeuralRedisRateLimitStore` for any Redis client. Both count with one atomic script and store hashed keys. Routes sharing a store count apart, and `rateLimit.failOpen` chooses availability over the limit when the store fails.
- Added a canary secret end-to-end test to the SSR example, and a [security model](docs/architecture/security-model.md) that maps each rule to its test.
- Added request domain configuration and locale negotiation using `Accept-Language`.

### Fixed

- Hardened authenticated HTTP transfer cache handling and validated `Vary` header fields.

## Angular Adapters 0.2.0

### Added

- `neural-vercel-build` now scans the browser output before publishing it and fails if it finds a secret value, a known credential format, server-only code or files such as `.env`. The scan is also available as the `neural-secret-scan` command and from `@neuralangular/angular-adapters/security`.
- Added `neural-verify` to `@neuralangular/angular-adapters`. It runs the built app with canary secrets and fails if any reaches the browser output, a page, an API response, a header or the server's logs, including encoded or partial values and error paths. It also checks that the server refuses to start without its required secrets, that private routes and API responses are not publicly cacheable, that cacheable responses set no cookie and echo no credentials, that a foreign `Host` or `X-Forwarded-Host` is not trusted, and that API endpoints refuse cross-site requests and oversized bodies. It follows links from the rendered pages; `--strict` also fails on header warnings.
- Added configurable Node.js runtimes and standalone build output for the Vercel adapter.
- Added automated verification and cleanup for live Vercel cache tests.

### Fixed

- Preserved the public domain when resolving Vercel requests so SSR uses the same domain as the CDN cache key. Localized responses can vary by `Accept-Language`.

### Compatibility

- Requires `@neuralangular/angular-ssr` 0.3.x.
