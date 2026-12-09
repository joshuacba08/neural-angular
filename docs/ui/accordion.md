# NAccordion

`NAccordion` groups expandable content into stacked disclosure panels. Use it for settings, details, FAQs, and dense secondary content where only part of the information should be open at once.

## Status

| Item             | Status                                             |
| ---------------- | -------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                  |
| Public import    | Root package entry only                            |
| Component status | Shipped                                            |
| Source           | `packages/ui/src/accordion/accordion.component.ts` |

## Import

```ts
import { NAccordion, NAccordionTab } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

### `NAccordion`

| Input      | Type      | Default | Description                          |
| ---------- | --------- | ------- | ------------------------------------ |
| `multiple` | `boolean` | `false` | Allows multiple tabs to remain open. |

### `NAccordionTab`

| Input      | Type                  | Default     | Description                          |
| ---------- | --------------------- | ----------- | ------------------------------------ |
| `header`   | `string`              | Required    | Tab heading text.                    |
| `icon`     | `string \| undefined` | `undefined` | Optional Neural icon name.           |
| `disabled` | `boolean`             | `false`     | Prevents the tab from being toggled. |
| `selected` | `boolean` model       | `false`     | Open state for the tab.              |

## Example

```html
<n-accordion>
  <n-accordion-tab header="Billing" icon="credit-card">
    Update invoices, billing contacts, and payment methods.
  </n-accordion-tab>

  <n-accordion-tab header="Security" icon="shield">
    Configure sessions, keys, and access policies.
  </n-accordion-tab>
</n-accordion>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind an individual `NAccordionTab` to a `FormControl<boolean | null>` with `[formControl]` or `formControlName`.

```ts
readonly detailsOpen = new FormControl(false, { nonNullable: true });
```

```html
<n-accordion>
  <n-accordion-tab header="Details" [formControl]="detailsOpen">
    Additional information about the current item.
  </n-accordion-tab>
</n-accordion>
```

`true` opens the panel, and `false` or `null` closes it. Programmatic writes affect the bound panel without emitting `selectedChange`. In a single-open accordion, opening a panel updates any sibling controls that close as a result. A panel disabled by the form retains its open state until enabled or written programmatically. Standalone usage continues to support `[(selected)]`.

## Notes

- Use short `header` text so rows stay scannable.
- Prefer `multiple` only when users need to compare sections.
- Disabled tabs should still explain unavailable content in nearby copy.
