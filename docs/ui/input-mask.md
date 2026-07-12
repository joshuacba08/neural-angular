# NInputMask

`NInputMask` is a directive for simple masked text entry. Use it for predictable formats such as verification codes, phone numbers, short IDs, or date-like strings.

## Status

| Item             | Status                                               |
| ---------------- | ---------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                    |
| Public import    | Root package entry only                              |
| Directive status | Shipped                                              |
| Source           | `packages/ui/src/input-mask/input-mask.directive.ts` |

## Import

```ts
import { NInputMaskDirective } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input        | Type     | Default  | Description                 |
| ------------ | -------- | -------- | --------------------------- |
| `nInputMask` | `string` | Required | Mask pattern for the input. |

## Example

```html
<input nInputMask="999-999" inputmode="numeric" aria-label="Invite code" />
```

## Notes

- Validate masked values on submit; a mask is not validation.
- Choose `inputmode` to help mobile keyboards.
- Prefer clear helper text when the expected format is not obvious.
