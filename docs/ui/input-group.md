# NInputGroup

`NInputGroup` joins an input with leading or trailing add-ons. It is suited for URLs, units, currency, segmented form controls, and compact filter builders.

## Status

| Item             | Status                                                 |
| ---------------- | ------------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                      |
| Public import    | Root package entry only                                |
| Component status | Shipped                                                |
| Source           | `packages/ui/src/input-group/input-group.component.ts` |

## Import

```ts
import { NInputGroup, NInputGroupAddon } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

`NInputGroup` and `NInputGroupAddon` expose no public inputs or outputs. They style projected content as a connected form group.

## Example

```html
<n-input-group>
  <n-input-group-addon>https://</n-input-group-addon>
  <input type="text" placeholder="example.com" />
  <n-input-group-addon>.com</n-input-group-addon>
</n-input-group>
```

## Notes

- Use add-ons for fixed context, not long helper text.
- Preserve native labels and validation messages outside the group.
- Give each control an `ariaLabel`. All the parts have the same height, also `n-select` and `n-button`.
- Avoid placing multiple unrelated controls in one group.
