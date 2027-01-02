# SSR Compatibility Matrix

Phase 2 introduces a consumable compatibility label for SSR audits:

```ts
export type NeuralSsrCompatibility =
  | 'universal'
  | 'progressive'
  | 'client-only'
  | 'unsupported';
```

The static audit target scans `packages/ui/src`, `packages/ssr/src` and `examples/angular-ssr/src` for browser globals, storage APIs, observers, timers, non-deterministic IDs, timestamps and `ngSkipHydration`. Findings are warnings unless they violate a hard rule such as UI importing the SSR package or using `ngSkipHydration`.

| Public UI export | Compatibility | Notes |
|---|---|---|
| `accordion` | universal | Pure component state and deterministic markup. |
| `ai` | universal | Types only. |
| `ai-pipeline` | progressive | Renders SSR markup; interactive flow is client-owned. |
| `alert` | universal | Static feedback surface. |
| `animate-on-scroll` | progressive | Guarded `IntersectionObserver` inside `afterNextRender` for browser-only scroll animations. |
| `app-bar` | universal | Static layout with a back button. |
| `auto-focus` | progressive | Guarded focus call inside `afterNextRender` after hydration. |
| `autocomplete` | progressive | Uses document click handling after activation. |
| `avatar` | universal | Stable image/fallback surface. |
| `badge` | universal | Static display primitive. |
| `bind` | universal | Dynamic attribute/style/class binding through Angular `Renderer2`. |
| `block-ui` | universal | Deterministic overlay mask with `aria-busy` and `inert`. |
| `bottom-nav` | universal | Link and button markup. |
| `bottom-sheet` | progressive | The overlay opens only in the browser. Dragging uses pointer events. |
| `breadcrumb` | universal | Link/list markup. |
| `button` | universal | Native button semantics and stable attributes. |
| `card` | universal | Content projection only. |
| `carousel` | progressive | Autoplay and reduced-motion checks run in the browser after rendering. |
| `cascade-select` | progressive | Trigger and value render on the server; the panel, keyboard and outside-click handling hydrate on client. |
| `chat` | universal | Message list markup; streaming remains separate. |
| `checkbox` | universal | Native checkbox renders its checked and disabled states. |
| `chip` | universal | Static/action chip markup. |
| `class-names` | universal | Conditional class resolution via Angular `Renderer2`. |
| `color-picker` | progressive | Interactive color input; SSR renders stable control shell. |
| `command-bar` | universal | Action layout with projected commands. |
| `command-palette` | progressive | Client keyboard/timer behavior after hydration. |
| `confirm-dialog` | progressive | Confirmation modal portal attaches in the browser via CDK Overlay. |
| `confirm-popup` | progressive | Anchored confirmation popup attaches in the browser via CDK Overlay. |
| `context-menu` | progressive | Pointer-positioned right-click overlay attaches in the browser via CDK Overlay. |
| `data-card` | universal | Cards and SVG charts render on the server. |
| `data-view` | universal | Data layout and list/grid rendering. |
| `datepicker` | progressive | Calendar renders on server; interaction hydrates on client. |
| `dialog` | progressive | Overlay creation must happen from user interaction. |
| `divider` | universal | Pure semantic separator markup. |
| `dock` | universal | Pure CSS magnification dock markup, SSR-safe. |
| `drawer` | progressive | Overlay creation must happen from user interaction. |
| `dropzone` | client-only | File APIs and drag/drop are browser-only. |
| `dynamic-dialog` | progressive | Programmatic dynamic dialog service opens overlays on client interaction. |
| `empty-state` | universal | Static display primitive. |
| `fieldset` | universal | Native fieldset/legend markup with CSS collapse transition. |
| `file-card` | progressive | File metadata markup is stable; file actions are client-owned. |
| `file-upload` | progressive | The file input renders on the server. Preview object URLs are created in the browser. |
| `filter-service` | universal | Filter predicates operate on data without accessing the DOM. |
| `float-label` | universal | Form-field presentation. |
| `fluid` | universal | Pure CSS full-width layout wrapper. |
| `focus-trap` | progressive | Angular CDK `FocusTrapFactory` guarded by `isPlatformBrowser`. |
| `gallery` | progressive | Images render on the server. Keyboard navigation and lightbox actions require client interaction. |
| `glow-fx` | progressive | Visual effects must remain optional and browser-safe. |
| `icon` | universal | Icon rendering is deterministic. |
| `icon-field` | universal | Form-field layout. |
| `ifta-label` | universal | Form-field presentation. |
| `image-compare` | client-only | Pointer/layout reads require stable placeholder before activation. |
| `inplace` | universal | Deterministic display/edit toggle with CSS reveal transition. |
| `input` | universal | Native input wrapper. |
| `input-group` | universal | Form-field grouping. |
| `input-mask` | progressive | Mask logic activates on the client. |
| `input-number` | universal | Native numeric control wrapper. |
| `input-otp` | progressive | Focus choreography activates on the client. |
| `input-tags` | progressive | Existing tags render on the server; adding and removing tags hydrates on client. |
| `job-card` | universal | Static structured content. |
| `key-filter` | progressive | Keydown and paste filtering activates on the client. |
| `knob` | progressive | Document pointer listeners must run only after user interaction. |
| `label` | universal | Static label markup. |
| `listbox` | universal | ARIA listbox shell with deterministic options. |
| `login-button` | universal | Native button with an inline SVG logo. |
| `media` | client-only | Native media APIs require browser activation. |
| `media-preview` | progressive | Stable SSR preview; rich preview behavior hydrates. |
| `mega-menu` | progressive | Static navigation bar renders on server; multi-column panels hydrate on client. |
| `menu` | progressive | Inline menu is universal; popup mode uses CDK Overlay in the browser. |
| `menubar` | progressive | Horizontal bar renders on server; dropdown submenus hydrate on client. |
| `meter-group` | universal | Pure scalar meter segments and legend markup. |
| `message` | universal | Inline message markup renders deterministically; optional life/close timers are browser-guarded. |
| `metric-card` | universal | Static metric display. |
| `multi-select` | progressive | Uses document click handling after activation. |
| `navbar` | universal | The server marks the link of the requested URL. The browser measures the indicator after the first render. |
| `order-list` | progressive | Items render on the server; selection, reordering and drag-and-drop hydrate on client. |
| `org-chart` | universal | Structural tree markup. |
| `overlay` | progressive | CDK overlay provider is SSR-safe; overlays instantiate on client. |
| `page-header` | universal | Static layout. |
| `paginator` | universal | Page controls and report are computed from inputs. |
| `panel` | universal | Static semantic panel container with CSS collapse transition. |
| `password` | progressive | Toggle interaction hydrates on client. |
| `pick-list` | progressive | Selection and movement hydrate on client. |
| `popover` | progressive | Overlay positioning is browser-owned. |
| `progress` | universal | Static progress markup. |
| `prompt-input` | progressive | Prompt editing hydrates on client; SSR shell is stable. |
| `radio-group` | universal | Native radios render their selected state with application-scoped group names. |
| `rating` | progressive | Static value renders on server; pointer/keyboard changes hydrate. |
| `ripple` | progressive | The wave starts from a pointer listener, after hydration. |
| `scroll-top` | progressive | Scroll threshold listener attaches inside `afterNextRender`. |
| `scroll-area` | universal | Pure CSS custom scrollbar container, SSR-safe. |
| `select` | progressive | Overlay/list interaction hydrates on client. |
| `select-button` | universal | Segmented control markup. |
| `shell` | universal | App shell layout. |
| `sidebar` | universal | Navigation layout. |
| `skeleton` | universal | Static loading placeholder. |
| `slider` | progressive | Native range input is stable; drag interaction hydrates. |
| `speed-dial` | progressive | Floating action interactions hydrate on client. |
| `spinner` | universal | CSS-only loading indicator. |
| `split-button` | progressive | Menu portion hydrates on client. |
| `split-view` | progressive | Resize gestures use document listeners after activation. |
| `splitter` | progressive | SSR renders initial pane split; pointer and keyboard resize hydrate on client. |
| `stat-card` | universal | Static metric display. |
| `status-dot` | universal | Static status indicator. |
| `stepper` | progressive | Progress markup is stable; navigation hydrates. |
| `streaming-text` | progressive | SSR renders current text; streaming timers are client-owned. |
| `style-class` | progressive | Click/Escape class toggle runs only in browser events. |
| `tag` | universal | Static semantic category pill. |
| `terminal` | progressive | Deterministic terminal shell; command execution hydrates on client. |
| `switch` | universal | Native switch-like input wrapper. |
| `table` | universal | Deterministic table rendering. |
| `tabs` | progressive | Selected tab state hydrates on client. |
| `textarea` | universal | Native textarea wrapper. |
| `i18n` | safe | Static texts read through injection; dates and numbers use `LOCALE_ID`, so server and browser render the same output. |
| `theme` | progressive | Uses `DOCUMENT.defaultView`, media query and optional storage behind guards. |
| `tiered-menu` | progressive | Recursive menu renders on server; nested flyouts and popup mode hydrate on client. |
| `timeline` | universal | Static chronological content. |
| `toast` | progressive | Toasts are created from client events. |
| `toggle-button` | universal | Button state renders deterministically. |
| `tokens` | universal | Static design-token exports. |
| `toolbar` | universal | Action layout. |
| `tooltip` | progressive | Overlay positioning and hover/focus behavior hydrate on client. |
| `tree` | progressive | Tree markup is stable; expand/collapse hydrates. |
| `tree-select` | progressive | Trigger and value render on the server; the panel, filter and outside-click handling hydrate on client. |
| `tree-table` | progressive | Rows expanded in the input data render on the server; expand, sort, filter and selection hydrate on client. |
| `virtual-scroller` | progressive | Renders the first `ssrInitialCount` rows on the server; scroll windowing starts inside `afterNextRender`. |
| `voice-orb` | client-only | Audio/speech animation behavior requires browser activation. |
| `expressive` | full | SVG and CSS `linear()` springs, without timers. `NFloatingToolbar` becomes one tab stop in the browser after rendering. |

No UI component may import the SSR package. UI remains independently SSR-safe through Angular platform primitives, guarded browser-only effects and stable placeholders.
