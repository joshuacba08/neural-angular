# NListbox

`NListbox` renders selectable options in a compact list. Use it when users need to choose one or more items from a visible set without opening a menu.

## Status

| Item             | Status                                         |
| ---------------- | ---------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`              |
| Public import    | Root package entry only                        |
| Component status | Shipped                                        |
| Source           | `packages/ui/src/listbox/listbox.component.ts` |

## Import

```ts
import { NListbox } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input      | Type                  | Default     | Description                                |
| ---------- | --------------------- | ----------- | ------------------------------------------ |
| `options`  | `any[]`               | `[]`        | Options rendered in the list.              |
| `field`    | `string \| undefined` | `undefined` | Object property used as the display label. |
| `multiple` | `boolean`             | `false`     | Enables multi-selection behavior.          |
| `value`    | `any` model           | `null`      | Selected value or values.                  |

| Output   | Payload | Description                     |
| -------- | ------- | ------------------------------- |
| `select` | `any`   | Emitted when selection changes. |

## Example

```html
<n-listbox
  [options]="environments"
  field="name"
  [(value)]="selectedEnvironment"
  (select)="previewEnvironment($event)"
/>
```

## Notes

- Use `NSelect` when screen space is limited.
- Use `multiple` only when selected state remains easy to scan.
- Provide stable object references when binding complex values.
