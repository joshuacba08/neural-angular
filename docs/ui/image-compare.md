# NImageCompare

`NImageCompare` is a before/after image comparison primitive for restoration, upscaling, design review, and media QA workflows.

## Status

| Item             | Status                                                     |
| ---------------- | ---------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                          |
| Public import    | Root package entry only                                    |
| Component status | Shipped                                                    |
| Source           | `packages/ui/src/image-compare/image-compare.component.ts` |

## Import

```ts
import { NImageCompare } from '@neuralangular/angular-ui';
```

## API

| Input         | Type                         | Default          | Description                                                         |
| ------------- | ---------------------------- | ---------------- | ------------------------------------------------------------------- |
| `beforeSrc`   | `string`                     | `''`             | Before image URL.                                                   |
| `afterSrc`    | `string`                     | `''`             | After image URL.                                                    |
| `beforeAlt`   | `string`                     | `'Before image'` | Before image alt text.                                              |
| `afterAlt`    | `string`                     | `'After image'`  | After image alt text.                                               |
| `beforeMode`  | `'image' \| 'filter'`        | `'image'`        | Uses a distinct before image or a filtered copy of the after image. |
| `value`       | `number`                     | `50`             | Split value from 0 to 100. Supports `[(value)]`.                    |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'`   | Split orientation.                                                  |
| `showLabels`  | `boolean`                    | `true`           | Shows before/after labels.                                          |
| `beforeLabel` | `string`                     | `'Before'`       | Before label.                                                       |
| `afterLabel`  | `string`                     | `'After'`        | After label.                                                        |
| `disabled`    | `boolean`                    | `false`          | Disables interaction.                                               |

## Example

```html
<n-image-compare
  beforeSrc="assets/demo/before.jpg"
  afterSrc="assets/demo/after.jpg"
  beforeAlt="Original frame"
  afterAlt="Enhanced frame"
  beforeLabel="Original"
  afterLabel="Enhanced"
  [(value)]="compareValue"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a `FormControl<number | null>` with `[formControl]` or `formControlName`.

```ts
readonly split = new FormControl(50);
```

```html
<n-image-compare [formControl]="split" [afterSrc]="previewUrl" />
```

Keyboard and pointer changes update the split percentage. Programmatic writes update the divider without emitting `valueChange`. A nullable reset centers the divider at 50%, and disabling the control blocks interaction. Standalone usage continues to support `[(value)]`.

## Accessibility Notes

- The stage exposes `role="slider"`.
- Keyboard support includes arrows, `Home`, and `End`.
- Both images keep alt text in image mode.

## Limitations

Filter mode reuses the after image source for the degraded preview. Dual-image mode requires distinct before and after assets.
