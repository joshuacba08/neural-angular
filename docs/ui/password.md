# NPassword

`NPassword` is a password field with visibility controls and optional strength feedback. Use it for authentication, account setup, and credential forms.

## Status

| Item             | Status                                           |
| ---------------- | ------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                |
| Public import    | Root package entry only                          |
| Component status | Shipped                                          |
| Source           | `packages/ui/src/password/password.component.ts` |

## Import

```ts
import { NPassword } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input          | Type                                                               | Default          | Description                               |
| -------------- | ------------------------------------------------------------------ | ---------------- | ----------------------------------------- |
| `label`        | `string \| undefined`                                              | `undefined`      | Optional field label.                     |
| `hint`         | `string \| undefined`                                              | `undefined`      | Helper text.                              |
| `error`        | `string \| undefined`                                              | `undefined`      | Error message.                            |
| `placeholder`  | `string \| undefined`                                              | `undefined`      | Placeholder text.                         |
| `value`        | `string`                                                           | `''`             | Current password value.                   |
| `size`         | `'sm' \| 'md' \| 'lg'`                                             | `'md'`           | Control size.                             |
| `disabled`     | `boolean`                                                          | `false`          | Disables the control.                     |
| `readonly`     | `boolean`                                                          | `false`          | Keeps the value: the field takes the focus, but people cannot change it. |
| `required`     | `boolean`                                                          | `false`          | Marks the control as required.            |
| `showStrength` | `boolean`                                                          | `true`           | Shows password strength feedback.         |
| `ariaLabel`    | `string \| undefined`                                              | `undefined`      | Accessible name without a visible label.  |
| `autocomplete` | `'new-password' \| 'current-password' \| 'one-time-code' \| 'off'` | `'new-password'` | What password managers do with the field. |

| Output        | Payload  | Description                     |
| ------------- | -------- | ------------------------------- |
| `valueChange` | `string` | Emitted when the value changes. |

## Example

```html
<n-password
  label="Password"
  hint="Use at least 12 characters."
  [required]="true"
  [value]="password"
  (valueChange)="password = $event"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a string control with `[formControl]` or `formControlName`.

```ts
readonly password = new FormControl('', { nonNullable: true });
```

```html
<n-password label="Password" [formControl]="password" />
```

Programmatic writes update the field and its strength feedback without emitting `valueChange`. Resetting a nullable control to `null` clears the field. The form marks the control as touched when focus leaves both the input and the visibility button. Standalone fields still use `[value]` and `(valueChange)`.

## Accessibility Notes

- Do not rely on strength labels as the only password policy explanation.
- Set `autocomplete="current-password"` and `[showStrength]="false"` to sign in.
- The strength is an estimate from the length and the kinds of characters. It does not look for common passwords.
- Keep server-side password validation authoritative.
- Use `error` for actionable, user-safe feedback only.
