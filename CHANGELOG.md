# Changelog

Record user-facing changes and important delivery updates under **Unreleased**.

## Unreleased

### Added

- **Mobile starter:** `templates/mobile-starter` is an Angular app with tabs, a list, a detail screen, a form, theme settings, and Capacitor for Android. The site has new guides to use it and to release an app on Android.

### Security

- The workspace builds and tests with Angular 22.3.3 and Astro 7.5. Angular 22.0.1 has published vulnerabilities in server rendering. Apps that use Angular SSR or Adapters need Angular 22.2.1 or later, or 21.2.25 or later on Angular 21.

### Improved

- Added release workflows with npm Trusted Publishing (OIDC) for Angular Mobile, Flow, Charts, Editor, and MCP.
- A manual run of any release workflow no longer publishes by default. Set `dry_run` to `false` to publish. Release tags still publish.
- **Blocks:** The block templates keep their state private and change it through methods. The views call `selection.search()`, `report.selectPeriod()` and `store.showArchived()` instead of writing a signal, and `SignInFacade` and `RegistrationStore` expose `state`, `pending` and `error` as read-only signals. `docs/architecture/state.md` describes the state pattern and when to use each block's variant.

### Fixed

- Added the MIT license file to the repository and to all publishable packages.
- Updated the UI, SSR, and Adapters release workflows to authenticate to npm with GitHub OIDC through Trusted Publishing.

## Angular UI 0.3.1

### Fixed

- Stabilized control typography (`font-family` and `line-height`) under Tailwind CSS Preflight across `NMultiSelect`, `NSelectButton`, `NSplitButton`, `NToggleButton`, `NTable`, and `NTreeTable`.
- Regenerated `@neuralangular/angular-ui/ai/manifest.json` to include updated CSS token metadata.

## Angular Flow 0.8.0

### Added

- First npm release of `@neuralangular/angular-flow`, an Angular-first node-based workflow and graph editor powered by Signals and a zero-dependency TypeScript engine (`@neuralangular/angular-flow/core`).
- Executable Code Nodes (`<n-flow-code-node>`, `createCodeModuleRegistry`) with typed I/O schemas, fixture tests (`runCodeModuleTests`), immutable version pinning across flows, and sandbox timeout, memory, and network limits.
- Triggers & Integrations (`<n-flow-trigger-node>`, `<n-flow-http-node>`) with dot-path and template field mapping, redacted previews, named credentials, exponential backoff retries, and idempotent deduplication.
- Editable rectangle, circle, diamond, and hexagon shape nodes with named ports, avatars, thumbnails, projected actions, and shared minimap/SVG geometry.
- Reusable subflows (`<n-flow-subflow-node>`), wire insert, heal delete, pinned branch rearrange, Quick Add, presence/collaboration adapters, execution replay, graph diff, 5,000+ node Quadtree virtualization, and `@neuralangular/angular-flow/ai/manifest.json`.

### Deprecated

- Calling `set()` or `update()` on an `NFlowStore` signal, such as `store.snapToGrid.set(true)`, is deprecated and still works. Change options with `store.configure({ snapToGrid: true })`, the container size with `store.setContainerBounds(origin, size)`, and the graph and viewport with the existing actions (`setNodes()`, `setEdges()`, `setViewport()`). The next major version makes the store signals read-only.

### Fixed

- A quick drag of the canvas, a node, a handle, a resizer, a waypoint or the minimap with a finger no longer makes the browser ignore the next tap.

## Angular Editor 0.5.0

### Added

- First npm release of `@neuralangular/angular-editor`, an SSR-safe rich text and Markdown editor for Angular powered by Tiptap v3 (ProseMirror) and Signals.
- Includes 6 editorial themes (`auto`, `neural`, `paper`, `sepia`, `nord`, `obsidian`), bidirectional Markdown source sync, Find & Replace, contextual Table Bar, interactive Code Blocks with language selector and copy, Typewriter mode, Slash commands, Bubble Menu with AI streaming and inline comments, lazy KaTeX/Mermaid/`<n-chart>`/`<n-flow>` blocks, BroadcastChannel and Yjs collaboration adapters, `.md`/`.html`/PDF export, and `@neuralangular/angular-editor/ai/manifest.json`.

## Angular Charts 0.1.0

### Added

- First npm release of `@neuralangular/angular-charts`, a unified Angular charting system powered by Apache ECharts 6 with dual SVG and Canvas rendering, Signals compound directives, automatic `--n-*` dark/light theming, synced chart groups, and `@neuralangular/angular-charts/ai/manifest.json`.

## MCP 0.1.0

### Added

- First npm release of `@neuralangular/mcp`, a Model Context Protocol server (`neural-mcp`) that gives AI agents the exact API of the Neural Angular packages installed in a project (UI, Flow, Charts, Editor, and Mobile), with component search, API lookup, verified recipes, and template/Flow graph validation.

## Angular UI 0.3.0

### Added

- Added layout components `NDivider`, `NFieldset`, `NPanel`, `NScrollArea`, and `NSplitter`.
- Added menus `NMenu`, `NContextMenu`, `NTieredMenu`, `NMenubar`, `NMegaMenu`, and `NDock`. They support arrow keys, Home, End, and Escape, and popup menus return focus to their trigger. Items can be links, and share the same properties in all the menus.
- Added form controls `NCascadeSelect`, `NTreeSelect`, and `NInputTags` with Reactive Forms support, plus `NLabel`, `NIftaLabel`, and the `nKeyFilter` directive. `NCascadeSelect` and `NTreeSelect` can be operated with the arrow keys.
- Added `NConfirmDialog`, `NConfirmPopup`, and `NMessage` with the `NConfirmationService` and `NMessageService` services, and `NDynamicDialogService` as a typed wrapper over `NDialogService`.
- Added `NBlockUI`, `NFluid`, `NInplace`, `NMeterGroup`, `NScrollTop`, `NTag`, and `NTerminal`.
- Added data components `NPaginator`, `NTreeTable`, `NVirtualScroller`, and `NOrderList`. `NOrderList` supports Reactive Forms, drag and drop, and reordering with Alt+Up and Alt+Down. `NTreeTable` exports visible rows as CSV. `NVirtualScroller` requires a fixed row height. `NOrderList` and `NTreeTable` have a two-way `selection`.
- Added `NCarousel`, `NGallery`, and `NFileUpload`. `NCarousel` can change the number of slides with the window width through `responsiveOptions`.
- Added `NFilterService` to filter lists in your own code.
- Added the directives `nAnimateOnScroll`, `nAutoFocus`, `nBind`, `nClassNames`, `nFocusTrap`, `nRipple`, and `nStyleClass`.
- Added declarative `n-dialog`, `n-drawer`, `n-popover`, and `n-toast` usage alongside the existing services and directives.
- Added `NTabPanel` to show content for the active tab.
- Added motion utilities, also available from `@neuralangular/angular-ui/styles/motion`.
- Added the `@neuralangular/angular-ui/styles/overlay` and `@neuralangular/angular-ui/styles/utilities` entry points for apps that import styles separately. The full stylesheet already includes both.
- Added `@neuralangular/angular-ui/styles/tailwind` for apps that use Tailwind CSS v4. It places the Neural styles between Preflight and the utilities, offers the tokens as utilities such as `bg-n-surface-1`, and makes `dark:` follow the Neural theme.
- Added a palette for the light theme. Before, `n-theme-light` kept the dark colors.
- Component texts can be translated with `provideNeuralMessages()`, and `NEURAL_MESSAGES_ES` provides them in Spanish. Dates and numbers follow Angular's `LOCALE_ID`.
- `NTable` supports virtual scrolling with `virtualScroll`, `scrollHeight`, and `virtualRowHeight`, and has an `ariaLabel` input. Rows need a fixed height, and expandable tables are not supported.
- `NTable`, `NTableColumn`, and `NTemplate` accept the row type, so formatters and cell templates can be type-checked.
- Added `firstDayOfWeek` to `NDatePicker`.
- `NSelect` and `NMultiSelect` have an optional search box (`filter`), option groups, and a clear button (`clearable`). Groups come from the `group` of each `NSelectOption`, or from the `groupField` of `NMultiSelect`.
- `NDatePicker` can be a field that opens the calendar, with `display="popup"`, `placeholder`, and `clearable`. `min`, `max`, and `disabledDates` limit the days that the user can select.
- Form controls share the same `label`, `hint`, `error`, `required`, and `disabled` inputs. 14 controls gained `error` and `hint`, and `NAutoComplete`, `NColorPicker`, `NDatePicker`, `NKnob`, `NListbox`, `NMultiSelect`, `NSelectButton`, and `NToggleButton` gained `disabled`. `NSlider` and `NKnob` have no `required` input, and `NToggleButton` only has `disabled`.
- Added a visible `label` to `NSwitch`, `NRating`, `NInputOtp`, `NSelectButton`, `NFileUpload`, and `NColorPicker`.
- Added `@neuralangular/angular-ui/ai/manifest.json`, a machine-readable description of every component, directive, service and type in the package, for editors and AI tools.
- Added safe area support for phones with a notch or system bars. Dialogs, drawers, toasts, the gallery lightbox, and `NScrollTop` stay clear of them, and `--n-safe-top`, `--n-safe-right`, `--n-safe-bottom`, and `--n-safe-left` are available for app layouts.
- Added an optional touch density. The class `n-density-touch` on `html`, or the `--n-touch-target` token, raises small controls to 44 pixels. Without it, controls keep their size.
- Added `NAppBar`, `NBottomNav`, and `NBottomSheet` for mobile screens. They leave room for notches and system bars. `NBottomSheet` can be dragged down to close it, and `NBottomSheetService` opens one from code. These three components are experimental.

### Improved

- Every component, directive, input and output has a description that editors show on hover. The component pages of the site list the complete API, generated from the source.
- Dialogs accept a position and can be maximized, drawers support a `full` position, and both can be non-modal.
- Toasts support a `center` position, sticky messages, and the `secondary` and `contrast` variants.
- Tooltips can open on hover, focus, or both, close with Escape, and link to their host through `aria-describedby`.
- Dialogs, drawers, popovers, and toasts play an exit animation before they are removed.
- `NTable` supports a global filter, expandable rows, a sticky header with a maximum height, a configurable pagination label, and RFC 4180 CSV export through `exportCsv()`.
- `NDataView` has an optional toolbar with filtering, sorting, and a layout switcher, plus pagination and a loading state. It shows a message when there are no items.
- `NTree` supports filtering, controls to expand or collapse all nodes, and a `nodeSelect` event when a node is clicked.
- `NPickList` supports filtering both lists, shows item counts in its headers, and moves an item on double click.
- `NTimeline` supports a horizontal layout and right or alternating alignment. Alternating alignment applies to the vertical layout.
- `NOrgChart` supports collapsible branches, node selection, and zoom controls.
- `NTree`, `NSplitButton`, `NSplitView`, and column sorting in `NTable` can be operated with the keyboard. `NTable` also reports the sorted column to screen readers.
- Added accessible name inputs to `NProgress`, `NSwitch`, `NSpeedDial`, `NSplitButton`, `NSplitView`, and `NTree`, and an `ariaLabel` field for breadcrumb items.
- `NCommandPalette` announces its options and the active option to screen readers.
- Secondary and muted text, badges, and the danger button have more contrast. The `--n-text-2` and `--n-text-3` tokens are lighter, so apps that use them will look slightly different.
- CI and the release workflow check every Storybook story against WCAG 2.1 A and AA with axe, in the dark and light themes. The release workflow also runs the package and browser tests before publishing.
- `NAccordion`, `NChat`, `NMultiSelect`, `NPromptInput`, and 21 more components and directives have a full documentation page in Storybook, with behavior, keyboard, accessibility, and theming notes.
- The release checks run ESLint with the Angular and accessibility rules. The consumer test uses every public component, renders the app on the server, and fails on any hydration error.
- `NKnob` can be dragged with a finger. `NKnob` and `NSplitView` no longer scroll the page while they are dragged.
- Hover styles apply only on devices that can hover, so controls do not stay highlighted after a tap.
- Full-height overlays use `dvh`, so the browser bars on phones do not cover their content.
- Required fields show an asterisk next to their label. If your labels already end in one, remove it.
- `NRadioGroup` uses the `radiogroup` role instead of `group`, so screen readers can announce it as required or invalid. Tests that look for the `group` role need the new one.
- `NSlider` shows a focus ring when it is used with the keyboard.
- Boolean inputs can be written as attributes in every component, such as `<n-table paginator>`. Before, some of them needed `[paginator]="true"`.

### Changed

- `NMultiSelect` takes its type from `options` instead of using `any`. `field` must be a property of the options, and a build can report type errors that were hidden before.
- `NRating` exposes its stars as a group of toggle buttons instead of a slider that could not receive focus. Tests that look for the `slider` role need the `group` role.
- `NVoiceOrb` shows its states in English by default, like the other components. They were in Spanish.
- `NPopoverComponent` moves focus into its content when it opens and returns it to the trigger when it closes.
- `nPopover` reports whether its panel is open, moves focus into the panel, and returns it to the trigger when it closes. With the `hover` or `focus` trigger, the panel describes the trigger instead.
- `NStepper` is a list that marks the active step with `aria-current="step"`. It used tab roles, but its steps could not be selected. Tests that look for the `tab` or `tabpanel` roles need `listitem` and `group`.

### Fixed

- The `NTable` pagination text uses “items” instead of the hardcoded “jobs”.
- `NDatePicker` shows the month of its `value` when it is used without Angular forms. It always started in the current month.
- `NAlert` with the `warning` variant no longer throws because of an unregistered icon. It uses the same icon as `NMessage` and `NToast`.
- `NTable` sorts numbers and dates by value. Negative numbers and `Date` values were sorted as text.
- The page size selector of `NTable` always includes the current `rows`. It showed another size when `rows` was not in `rowsPerPageOptions`.
- `NTable` headers follow the `align` value of their column.
- Selecting all rows of a large `NTable` no longer slows down with the square of the number of rows.
- The actions of a closed `NSpeedDial` can no longer receive focus.
- `NOrgChart` nodes can be selected with the keyboard.
- `NSplitButton` emits `click` once when the main action is pressed. Before, the handler ran twice.
- `nTooltip` describes its trigger for screen readers again, also on an `n-button`, and keeps the `aria-describedby` that the app sets.
- The content of a closed `NAccordion` section can no longer receive focus, and sections taller than 400px are no longer cut off.
- `NInput`, `NPassword`, and `NTextarea` no longer show “undefined” when they have no placeholder.
- `NChatMessage` shows `Date` timestamps as a time in the format of `LOCALE_ID` instead of an ISO string.
- Dialogs, drawers, popovers, and popup menus open again after the browser history closed them, and emit their close event. A confirmation closed this way is rejected with the reason `dismiss`.
- The default texts of `NPickList` and `NTree` follow `provideNeuralMessages()`.
- A quick drag of `NBottomSheet`, `NKnob`, `NSplitView`, `NSplitter` or `NImageCompare` with a finger no longer makes the browser ignore the next tap.
- The page scrolls when a finger moves over a disabled `NKnob`.
- The search fields of `NTree` and `NPickList` use their compact size, and the text of the `NTree` one no longer starts under its icon. The global input styles made them 44 pixels high.
- Component titles keep their weight, and tables, status dots, menus, and other components keep their size, when the app uses a CSS reset such as Tailwind Preflight.

## Angular Mobile 0.1.0

### Added

- First release of `@neuralangular/angular-mobile`, which connects an app to the phone with Capacitor. The Android back button closes open overlays and lists before it leaves the screen, the system bars follow the theme, and `NeuralMobileService` provides keyboard state and haptics. In a browser it does nothing. It needs Angular UI 0.3.0 or later.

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
