# NAIPipeline

`NAIPipeline` and `NAIPipelineStep` render AI workflow stages, processing steps, and job progress.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/ai-pipeline`     |

## Import

```ts
import {
  NAIPipeline,
  NAIPipelineStep,
  type NAIPipelineStep as NAIPipelineStepModel,
} from '@neuralangular/angular-ui';
```

## API

### `NAIPipeline`

| Input          | Type                              | Default         |
| -------------- | --------------------------------- | --------------- |
| `label`        | `string \| undefined`             | `undefined`     |
| `steps`        | `readonly NAIPipelineStepModel[]` | `[]`            |
| `orientation`  | `'vertical' \| 'horizontal'`      | `'vertical'`    |
| `density`      | `'comfortable' \| 'compact'`      | `'comfortable'` |
| `showProgress` | `boolean`                         | `true`          |
| `showStatus`   | `boolean`                         | `true`          |

### `NAIPipelineStep`

| Input           | Type                                                                       | Default         |
| --------------- | -------------------------------------------------------------------------- | --------------- |
| `title`         | `string \| undefined`                                                      | `undefined`     |
| `description`   | `string \| undefined`                                                      | `undefined`     |
| `icon`          | `string \| undefined`                                                      | `undefined`     |
| `status`        | `'pending' \| 'running' \| 'success' \| 'warning' \| 'error' \| 'skipped'` | `'pending'`     |
| `progress`      | `number \| undefined`                                                      | `undefined`     |
| `metadata`      | `string \| undefined`                                                      | `undefined`     |
| `active`        | `boolean`                                                                  | `false`         |
| `orientation`   | `'vertical' \| 'horizontal'`                                               | `'vertical'`    |
| `density`       | `'comfortable' \| 'compact'`                                               | `'comfortable'` |
| `showProgress`  | `boolean`                                                                  | `true`          |
| `showStatus`    | `boolean`                                                                  | `true`          |
| `showConnector` | `boolean`                                                                  | `true`          |

## Example

```html
<n-ai-pipeline [steps]="pipelineSteps" />

<n-ai-pipeline orientation="horizontal" density="compact">
  <n-ai-pipeline-step title="Analyze" status="success" icon="search" />
  <n-ai-pipeline-step
    title="Enhance"
    status="running"
    icon="sparkles"
    [progress]="68"
  />
</n-ai-pipeline>
```

## Limitations

The pipeline UI does not orchestrate jobs, retries, queues, workers, or backend processing.
