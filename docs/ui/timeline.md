# NTimeline

`NTimeline` and `NTimelineItem` render activity feeds, process histories, model runs, and workflow timelines.

## Status

| Item             | Status                                           |
| ---------------- | ------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                |
| Public import    | Root package entry only                          |
| Component status | Shipped                                          |
| Source           | `packages/ui/src/timeline/timeline.component.ts` |

## Import

```ts
import { NTimeline, NTimelineItem } from '@neuralangular/angular-ui';
```

## API

### `NTimeline`

| Input     | Type                         | Default         | Description                     |
| --------- | ---------------------------- | --------------- | ------------------------------- |
| `density` | `'comfortable' \| 'compact'` | `'comfortable'` | Vertical spacing between items. |

### `NTimelineItem`

| Input         | Type                  | Default     | Description                             |
| ------------- | --------------------- | ----------- | --------------------------------------- |
| `title`       | `string \| undefined` | `undefined` | Item title.                             |
| `description` | `string \| undefined` | `undefined` | Supporting text.                        |
| `time`        | `string \| undefined` | `undefined` | Time label.                             |
| `icon`        | `string \| undefined` | `undefined` | Optional Neural icon name.              |
| `status`      | `NTimelineItemStatus` | `'neutral'` | Dot and rail tone.                      |
| `timeAlign`   | `'inline' \| 'end'`   | `'end'`     | Time placement.                         |
| `timeAccent`  | `boolean`             | `false`     | Applies accent color to the time label. |
| `active`      | `boolean`             | `false`     | Applies active glow treatment.          |

```ts
type NTimelineItemStatus =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'running'
  | 'pending';
```

## Example

```html
<n-timeline density="comfortable">
  <n-timeline-item
    title="Queued"
    description="The render job entered the queue."
    time="09:12"
    status="success"
    icon="check"
  />

  <n-timeline-item
    title="Enhancing frames"
    description="Worker 04 is processing the source video."
    time="09:14"
    status="running"
    [active]="true"
    [timeAccent]="true"
  />
</n-timeline>
```

## Related Components

- `NAIPipeline`
- `NProgress`
- `NStatusDot`
