# NJobCard

`NJobCard` presents compact task, render, build, or queue items with thumbnail, status, and progress metadata.

## Status

| Item             | Status                                           |
| ---------------- | ------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                |
| Public import    | Root package entry only                          |
| Component status | Shipped                                          |
| Source           | `packages/ui/src/job-card/job-card.component.ts` |

## Import

```ts
import { NJobCard } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input           | Type                                                           | Default     | Description                 |
| --------------- | -------------------------------------------------------------- | ----------- | --------------------------- |
| `thumbnail`     | `string \| undefined`                                          | `undefined` | Optional preview image URL. |
| `title`         | `string`                                                       | Required    | Primary item title.         |
| `subtitle`      | `string`                                                       | `''`        | Secondary text.             |
| `status`        | `string \| undefined`                                          | `undefined` | Status label.               |
| `statusType`    | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'neutral'` | `'primary'` | Status tone.                |
| `progress`      | `number \| undefined`                                          | `undefined` | Optional progress value.    |
| `progressLabel` | `string`                                                       | `''`        | Text shown near progress.   |

## Example

```html
<n-job-card
  title="Render product gallery"
  subtitle="Queued 2 minutes ago"
  status="Running"
  statusType="primary"
  [progress]="68"
  progressLabel="68%"
/>
```

## Notes

- Use `statusType="danger"` only for failed or blocked jobs.
- Keep thumbnails small and meaningful.
- Prefer stable progress values from the backend for long-running jobs.
