# NRadioGroup

`NRadioGroup` uses native radio inputs for mutually exclusive selection, with a visible legend and arrow-key navigation.

## Reactive Forms

Add `NRadioGroup` and `ReactiveFormsModule` to the consuming component's imports.

```ts
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NRadioGroup, type NRadioOption } from '@neuralangular/angular-ui';

readonly delivery = new FormControl<number | null>(null, Validators.required);
readonly methods: readonly NRadioOption<number>[] = [
  { value: 0, label: 'Standard' },
  { value: 1, label: 'Pickup' },
  { value: 2, label: 'Express', disabled: true },
];
```

```html
<n-radio-group
  label="Delivery method"
  [options]="methods"
  [formControl]="delivery"
/>
```

Use `[formControl]` or `formControlName`. The control receives the selected option's original value, preserving `string`, `number`, or `boolean` types. Use unique values within each group. A reset to `null` clears the selection. With `updateOn: 'blur'`, the change commits when focus leaves the group. Programmatic writes update the selection without emitting `valueChange`.

## Descriptions and direction

Each option accepts a `description`, which screen readers read after the label. `orientation="horizontal"` puts the options side by side.

```html
<n-radio-group
  label="Plan"
  orientation="horizontal"
  [options]="[
    { value: 'hobby', label: 'Hobby', description: 'One project' },
    { value: 'team', label: 'Team', description: 'Up to 10 people' }
  ]"
/>
```

## API

| Name          | Kind   | Type                         | Description                                                                                  |
| ------------- | ------ | ---------------------------- | -------------------------------------------------------------------------------------------- |
| `label`       | Input  | `string`                     | Required visible legend.                                                                     |
| `options`     | Input  | `readonly NRadioOption<T>[]` | Options with a `value`, a `label`, and optional `description` and `disabled`.                |
| `orientation` | Input  | `'vertical' \| 'horizontal'` | Direction of the options. Defaults to `'vertical'`.                                          |
| `value`       | Input  | `T \| null`                  | Selected value for standalone use. Defaults to `null`.                                       |
| `disabled`    | Input  | `boolean`                    | Disables every option. Defaults to `false`. A disabled form control also disables the group. |
| `readonly`    | Input  | `boolean`                    | Keeps the value: the field takes the focus, but people cannot change it. |
| `valueChange` | Output | `T`                          | Emits on a user selection. Supports `[(value)]`.                                             |
