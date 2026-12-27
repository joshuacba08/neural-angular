# NCheckbox

`NCheckbox` is a native binary checkbox with a clickable label and keyboard support.

## Reactive Forms

Add `NCheckbox` and `ReactiveFormsModule` to the consuming component's imports.

```ts
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NCheckbox } from '@neuralangular/angular-ui';

readonly terms = new FormControl(false, {
  nonNullable: true,
  validators: Validators.requiredTrue,
});
```

```html
<n-checkbox label="I accept the terms" [formControl]="terms" />
```

Use `[formControl]` or `formControlName`. The form receives `true` or `false`. A write of `null` displays an unchecked checkbox. With `updateOn: 'blur'`, the value commits when focus leaves the checkbox. Programmatic writes update the checkbox without emitting `checkedChange`.

## API

| Name            | Kind   | Type      | Description                                                                                    |
| --------------- | ------ | --------- | ---------------------------------------------------------------------------------------------- |
| `label`         | Input  | `string`  | Required visible label.                                                                        |
| `checked`       | Input  | `boolean` | Checked state for standalone use. Defaults to `false`.                                         |
| `indeterminate` | Input  | `boolean` | Mixed state, until the user changes the checkbox. Defaults to `false`.                         |
| `disabled`      | Input  | `boolean` | Disables interaction. Defaults to `false`. A disabled form control also disables the checkbox. |
| `readonly`      | Input  | `boolean` | Keeps the value: the field takes the focus, but people cannot change it. |
| `checkedChange` | Output | `boolean` | Emits on a user change. Supports `[(checked)]`.                                                |
