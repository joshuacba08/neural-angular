# NInputMaskDirective

`NInputMaskDirective` is a directive for simple masked text entry. Use it for predictable formats such as verification codes, phone numbers, short IDs, or date-like strings.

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

## Reactive Forms

Import `ReactiveFormsModule` and `NInputMaskDirective` in the consuming component. Bind the native text input with `[formControl]` or `formControlName`.

```ts
readonly inviteCode = new FormControl<string | null>(null);
```

```html
<input nInputMask="999-999" inputmode="numeric" aria-label="Invite code" [formControl]="inviteCode" />
```

User edits write the formatted string to the form, including any mask separators. A programmatic write formats the display and preserves the supplied form value. Resetting to `null` clears the input. An empty mask passes text through unchanged. Characters that do not fit are left out, and the user can edit in the middle of the text.

## Notes

- Validate masked values on submit; a mask is not validation.
- Choose `inputmode` to help mobile keyboards.
- Prefer clear helper text when the expected format is not obvious.
