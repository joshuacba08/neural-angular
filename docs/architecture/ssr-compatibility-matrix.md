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
| `autocomplete` | progressive | Uses document click handling after activation. |
| `avatar` | universal | Stable image/fallback surface. |
| `badge` | universal | Static display primitive. |
| `breadcrumb` | universal | Link/list markup. |
| `button` | universal | Native button semantics and stable attributes. |
| `card` | universal | Content projection only. |
| `chat` | universal | Message list markup; streaming remains separate. |
| `checkbox` | universal | Native checkbox renders its checked and disabled states. |
| `chip` | universal | Static/action chip markup. |
| `color-picker` | progressive | Interactive color input; SSR renders stable control shell. |
| `command-bar` | universal | Action layout with projected commands. |
| `command-palette` | progressive | Client keyboard/timer behavior after hydration. |
| `data-card` | client-only | ECharts and resize observers require browser activation. |
| `data-view` | universal | Data layout and list/grid rendering. |
| `datepicker` | progressive | Calendar renders on server; interaction hydrates on client. |
| `dialog` | progressive | Overlay creation must happen from user interaction. |
| `drawer` | progressive | Overlay creation must happen from user interaction. |
| `dropzone` | client-only | File APIs and drag/drop are browser-only. |
| `empty-state` | universal | Static display primitive. |
| `file-card` | progressive | File metadata markup is stable; file actions are client-owned. |
| `float-label` | universal | Form-field presentation. |
| `glow-fx` | progressive | Visual effects must remain optional and browser-safe. |
| `icon` | universal | Icon rendering is deterministic. |
| `icon-field` | universal | Form-field layout. |
| `image-compare` | client-only | Pointer/layout reads require stable placeholder before activation. |
| `input` | universal | Native input wrapper. |
| `input-group` | universal | Form-field grouping. |
| `input-mask` | progressive | Mask logic activates on the client. |
| `input-number` | universal | Native numeric control wrapper. |
| `input-otp` | progressive | Focus choreography activates on the client. |
| `job-card` | universal | Static structured content. |
| `knob` | progressive | Document pointer listeners must run only after user interaction. |
| `listbox` | universal | ARIA listbox shell with deterministic options. |
| `media` | client-only | Native media APIs require browser activation. |
| `media-preview` | progressive | Stable SSR preview; rich preview behavior hydrates. |
| `metric-card` | universal | Static metric display. |
| `multi-select` | progressive | Uses document click handling after activation. |
| `org-chart` | universal | Structural tree markup. |
| `overlay` | progressive | CDK overlay provider is SSR-safe; overlays instantiate on client. |
| `page-header` | universal | Static layout. |
| `password` | progressive | Toggle interaction hydrates on client. |
| `pick-list` | progressive | Selection and movement hydrate on client. |
| `popover` | progressive | Overlay positioning is browser-owned. |
| `progress` | universal | Static progress markup. |
| `prompt-input` | progressive | Prompt editing hydrates on client; SSR shell is stable. |
| `radio-group` | universal | Native radios render their selected state with application-scoped group names. |
| `rating` | progressive | Static value renders on server; pointer/keyboard changes hydrate. |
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
| `stat-card` | universal | Static metric display. |
| `status-dot` | universal | Static status indicator. |
| `stepper` | progressive | Progress markup is stable; navigation hydrates. |
| `streaming-text` | progressive | SSR renders current text; streaming timers are client-owned. |
| `switch` | universal | Native switch-like input wrapper. |
| `table` | universal | Deterministic table rendering. |
| `tabs` | progressive | Selected tab state hydrates on client. |
| `textarea` | universal | Native textarea wrapper. |
| `theme` | progressive | Uses `DOCUMENT.defaultView`, media query and optional storage behind guards. |
| `timeline` | universal | Static chronological content. |
| `toast` | progressive | Toasts are created from client events. |
| `toggle-button` | universal | Button state renders deterministically. |
| `tokens` | universal | Static design-token exports. |
| `toolbar` | universal | Action layout. |
| `tooltip` | progressive | Overlay positioning and hover/focus behavior hydrate on client. |
| `tree` | progressive | Tree markup is stable; expand/collapse hydrates. |
| `voice-orb` | client-only | Audio/speech animation behavior requires browser activation. |

No UI component may import the SSR package. UI remains independently SSR-safe through Angular platform primitives, guarded browser-only effects and stable placeholders.
