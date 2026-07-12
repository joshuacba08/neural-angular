# NStepper

`NStepper` and `NStep` render linear workflow steps with completed, active, and upcoming visual states.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped MVP primitive             |
| Source           | `packages/ui/src/stepper`         |

## Import

```ts
import { NStep, NStepper } from '@neuralangular/angular-ui';
```

## API

### `NStepper`

| Input        | Type     | Default |
| ------------ | -------- | ------- |
| `activeStep` | `number` | `0`     |

### `NStep`

| Input           | Type     | Default      |
| --------------- | -------- | ------------ |
| `label`         | `string` | Required     |
| `icon`          | `string` | Required     |
| `completedIcon` | `string` | `'check'`    |
| `activeIcon`    | `string` | `'sparkles'` |

## Example

```html
<n-stepper [activeStep]="currentStep">
  <n-step label="Import" icon="upload">
    <p>Upload the source file.</p>
  </n-step>

  <n-step label="Extract" icon="film">
    <p>Extract frames from the video stream.</p>
  </n-step>
</n-stepper>
```

## Related Components

- `NAIPipeline`
- `NTimeline`
- `NProgress`
