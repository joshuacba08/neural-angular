# Changelog

Record user-facing changes and important delivery updates under **Unreleased**. Move entries to a dated release section when the corresponding package is published.

## Unreleased

### Angular UI

#### Added

- Added `NCheckbox` and `NRadioGroup` with native controls, standalone bindings, and Reactive Forms support.
- Added Reactive Forms support to existing text, numeric, date, selection, and media controls. The components retain their standalone inputs and events.
- Added an external Angular consumer test that builds and exercises the `npm pack` tarball in Chromium. CI runs the same test.

#### Improved

- Improved keyboard navigation and screen reader support in `NAutoComplete`, `NMultiSelect`, `NListbox`, `NSelect`, and `NDatePicker`. The calendar distinguishes today and range endpoints and supports month and year jumps with the keyboard.
- Updated the playground demos for data display, steppers, and VRAM history.

#### Fixed

- Dialog and drawer close notifications emit once and complete, including when browser history closes an overlay.
- The theme follows changes to the system preference while system mode is active.
- `NECharts` updates its options and theme and disposes its chart and resize observer when the component is removed.

### Angular SSR and Vercel

#### Added

- Added request domain configuration and locale negotiation using `Accept-Language`.
- Added configurable Node.js runtimes and standalone build output for the Vercel adapter.
- Added automated verification and cleanup for live Vercel cache tests.

#### Fixed

- Preserved the public domain when resolving Vercel requests so SSR uses the same domain as the CDN cache key. Localized responses can vary by `Accept-Language`.
- Hardened authenticated HTTP transfer cache handling and validated `Vary` header fields.
