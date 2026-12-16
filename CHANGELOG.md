# Changelog

Record user-facing changes and important delivery updates under **Unreleased**.

## Unreleased

### Added

- **Angular Flow:** The npm package now includes the documented API at `@neuralangular/angular-flow/ai/manifest.json`. MCP reads the installed version, including Quick Add and the presence layer.

- **Angular UI:** Added layout components `NDivider`, `NFieldset`, `NPanel`, `NScrollArea`, and `NSplitter`.
- **Angular UI:** Added menus `NMenu`, `NContextMenu`, `NTieredMenu`, `NMenubar`, `NMegaMenu`, and `NDock`. They support arrow keys, Home, End, and Escape, and popup menus return focus to their trigger. These menus are experimental.
- **Angular UI:** Added form controls `NCascadeSelect`, `NTreeSelect`, and `NInputTags` with Reactive Forms support, plus `NLabel`, `NIftaLabel`, and the `nKeyFilter` directive. `NCascadeSelect` and `NTreeSelect` can be operated with the arrow keys.
- **Angular UI:** Added `NConfirmDialog`, `NConfirmPopup`, and `NMessage` with the `NConfirmationService` and `NMessageService` services, and `NDynamicDialogService` as a typed wrapper over `NDialogService`.
- **Angular UI:** Added `NBlockUI`, `NFluid`, `NInplace`, `NMeterGroup`, `NScrollTop`, `NTag`, and `NTerminal`. `NTerminal` is experimental.
- **Angular UI:** Added data components `NPaginator`, `NTreeTable`, `NVirtualScroller`, and `NOrderList`. `NOrderList` supports Reactive Forms, drag and drop, and reordering with Alt+Up and Alt+Down. `NTreeTable` exports visible rows as CSV. `NVirtualScroller` requires a fixed row height. These four components are experimental.
- **Angular UI:** Added the directives `nAnimateOnScroll`, `nAutoFocus`, `nBind`, `nClassNames`, `nFocusTrap`, `nRipple`, and `nStyleClass`.
- **Angular UI:** Added declarative `n-dialog`, `n-drawer`, `n-popover`, and `n-toast` usage alongside the existing services and directives.
- **Angular UI:** Added `NTabPanel` to show content for the active tab.
- **Angular UI:** Added motion utilities, also available from `@neuralangular/angular-ui/styles/motion`.
- **Angular UI:** Added the `@neuralangular/angular-ui/styles/overlay` and `@neuralangular/angular-ui/styles/utilities` entry points for apps that import styles separately. The full stylesheet already includes both.
- **Angular UI:** Added a palette for the light theme. Before, `n-theme-light` kept the dark colors.
- **Angular UI:** Component texts can be translated with `provideNeuralMessages()`, and `NEURAL_MESSAGES_ES` provides them in Spanish. Dates and numbers follow Angular's `LOCALE_ID`.
- **Angular UI:** `NTable` supports virtual scrolling with `virtualScroll`, `scrollHeight`, and `virtualRowHeight`, and has an `ariaLabel` input. Rows need a fixed height, and expandable tables are not supported.
- **Angular UI:** `NTable`, `NTableColumn`, and `NTemplate` accept the row type, so formatters and cell templates can be type-checked.
- **Angular UI:** Added `firstDayOfWeek` to `NDatePicker`.
- **Angular UI:** Added `@neuralangular/angular-ui/ai/manifest.json`, a machine-readable description of every component, directive, service and type in the package, for editors and AI tools.
- **MCP:** Added `@neuralangular/mcp`, a server that gives AI agents the API of the Neural Angular packages installed in a project. It can search components, describe their API, give complete recipes, and check templates and Flow graphs.

### Improved

- **Angular UI:** Every component, directive, input and output has a description that editors show on hover. The component pages of the site list the complete API, generated from the source.
- **Angular UI:** Dialogs accept a position and can be maximized, drawers support a `full` position, and both can be non-modal.
- **Angular UI:** Toasts support a `center` position, sticky messages, and the `secondary` and `contrast` variants.
- **Angular UI:** Tooltips can open on hover, focus, or both, close with Escape, and link to their host through `aria-describedby`.
- **Angular UI:** Dialogs, drawers, popovers, and toasts play an exit animation before they are removed.
- **Angular UI:** `NTable` supports a global filter, expandable rows, a sticky header with a maximum height, a configurable pagination label, and RFC 4180 CSV export through `exportCsv()`.
- **Angular UI:** `NDataView` has an optional toolbar with filtering, sorting, and a layout switcher, plus pagination and a loading state. It shows a message when there are no items.
- **Angular UI:** `NTree` supports filtering, controls to expand or collapse all nodes, and a `nodeSelect` event when a node is clicked.
- **Angular UI:** `NPickList` supports filtering both lists, shows item counts in its headers, and moves an item on double click.
- **Angular UI:** `NTimeline` supports a horizontal layout and right or alternating alignment. Alternating alignment applies to the vertical layout.
- **Angular UI:** `NOrgChart` supports collapsible branches, node selection, and zoom controls.

- **Angular UI:** `NTree`, `NSplitButton`, `NSplitView`, and column sorting in `NTable` can be operated with the keyboard. `NTable` also reports the sorted column to screen readers.
- **Angular UI:** Added accessible name inputs to `NProgress`, `NSwitch`, `NSpeedDial`, `NSplitButton`, `NSplitView`, `NMeterGroup`, `NTree`, and `NVirtualScroller`, and an `ariaLabel` field for breadcrumb items.
- **Angular UI:** `NCommandPalette` announces its options and the active option to screen readers.
- **Angular UI:** Secondary and muted text, badges, and the danger button have more contrast. The `--n-text-2` and `--n-text-3` tokens are lighter, so apps that use them will look slightly different.
- **Angular UI:** CI and the release workflow check every Storybook story against WCAG 2.1 A and AA with axe, in the dark and light themes. The release workflow also runs the package and browser tests before publishing.

### Changed

- **Angular UI:** `NRating` exposes its stars as a group of toggle buttons instead of a slider that could not receive focus. Tests that look for the `slider` role need the `group` role.
- **Angular UI:** `NVoiceOrb` shows its states in English by default, like the other components. They were in Spanish.
- **Angular UI:** `NPopoverComponent` moves focus into its content when it opens and returns it to the trigger when it closes.

### Fixed

- **Angular UI:** The `NTable` pagination text uses “items” instead of the hardcoded “jobs”.
- **Angular UI:** `NAlert` with the `warning` variant no longer throws because of an unregistered icon. It uses the same icon as `NMessage` and `NToast`.
- **Angular UI:** `NTable` sorts numbers and dates by value. Negative numbers and `Date` values were sorted as text.
- **Angular UI:** `NTable` headers follow the `align` value of their column.
- **Angular UI:** Selecting all rows of a large `NTable` no longer slows down with the square of the number of rows.
- **Angular UI:** Content of a collapsed `NPanel` or `NFieldset` and the actions of a closed `NSpeedDial` can no longer receive focus.
- **Angular UI:** `NOrgChart` nodes can be selected with the keyboard, and `NInplace` keeps focus when it opens and closes.
- **Angular UI:** `NSplitButton` emits `click` once when the main action is pressed. Before, the handler ran twice.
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
