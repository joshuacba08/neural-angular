# NFloatLabel

`NFloatLabel` is a small wrapper for inputs that need a floating label treatment. It is useful for compact forms where labels should remain visible after users enter values.

## Status

| Item             | Status                                                 |
| ---------------- | ------------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                      |
| Public import    | Root package entry only                                |
| Component status | Shipped                                                |
| Source           | `packages/ui/src/float-label/float-label.component.ts` |

## Import

```ts
import { NFloatLabel } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

`NFloatLabel` does not expose inputs or outputs. It styles projected form controls and label content.

## Example

```html
<n-float-label>
  <input id="workspace-name" type="text" />
  <label for="workspace-name">Workspace name</label>
</n-float-label>
```

## Notes

- Keep the native `label` linked to the control with `for` and `id`.
- Do not use placeholders as a replacement for labels.
- Pair with `NInput`, `NPassword`, or native inputs depending on the form.
