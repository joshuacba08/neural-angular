# NAlert

`NAlert` presents contextual feedback for success, warning, danger, and informational states. It is designed for inline messages inside forms, panels, dashboards, and workflows.

## Status

| Item             | Status                                     |
| ---------------- | ------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`          |
| Public import    | Root package entry only                    |
| Component status | Shipped                                    |
| Source           | `packages/ui/src/alert/alert.component.ts` |

## Import

```ts
import { NAlert } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input         | Type                                           | Default     | Description             |
| ------------- | ---------------------------------------------- | ----------- | ----------------------- |
| `variant`     | `'success' \| 'warning' \| 'danger' \| 'info'` | `'info'`    | Semantic tone.          |
| `icon`        | `string \| undefined`                          | `undefined` | Optional icon override. |
| `title`       | `string \| undefined`                          | `undefined` | Strong headline text.   |
| `description` | `string \| undefined`                          | `undefined` | Supporting message.     |
| `closable`    | `boolean`                                      | `false`     | Shows a dismiss button. |

| Output  | Payload | Description                          |
| ------- | ------- | ------------------------------------ |
| `close` | `void`  | Emitted when the alert is dismissed. |

## Example

```html
<n-alert
  variant="warning"
  title="Usage limit almost reached"
  description="The workspace has used 85% of its monthly inference quota."
  [closable]="true"
  (close)="dismissQuotaAlert()"
/>
```

## Accessibility Notes

- Keep messages concise and action-oriented.
- Use `danger` for destructive or blocking states only.
- Do not rely on color alone; include a clear `title` or `description`.
