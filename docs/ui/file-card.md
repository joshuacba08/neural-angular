# NFileCard

`NFileCard` displays selected, uploaded, or processed file metadata with status, progress, and optional actions.

## Status

| Item             | Status                                             |
| ---------------- | -------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                  |
| Public import    | Root package entry only                            |
| Component status | Shipped                                            |
| Source           | `packages/ui/src/file-card/file-card.component.ts` |

## Import

```ts
import { NFileCard, type NFileLike } from '@neuralangular/angular-ui';
```

## API

| Input          | Type                                   | Default     | Description                   |
| -------------- | -------------------------------------- | ----------- | ----------------------------- |
| `file`         | `NFileLike \| undefined`               | `undefined` | File metadata object.         |
| `name`         | `string \| undefined`                  | `undefined` | Overrides `file.name`.        |
| `size`         | `number \| undefined`                  | `undefined` | Overrides `file.size`.        |
| `type`         | `string \| undefined`                  | `undefined` | Overrides `file.type`.        |
| `extension`    | `string \| undefined`                  | `undefined` | Overrides inferred extension. |
| `status`       | `NUploadStatus \| undefined`           | `undefined` | Overrides `file.status`.      |
| `progress`     | `number \| undefined`                  | `undefined` | Overrides `file.progress`.    |
| `error`        | `string \| undefined`                  | `undefined` | Overrides `file.error`.       |
| `variant`      | `'default' \| 'compact' \| 'detailed'` | `'default'` | Layout density.               |
| `removable`    | `boolean`                              | `false`     | Shows remove action.          |
| `downloadable` | `boolean`                              | `false`     | Shows download action.        |
| `previewable`  | `boolean`                              | `false`     | Shows preview action.         |

| Output     | Type   | Description                   |
| ---------- | ------ | ----------------------------- |
| `removed`  | `void` | Remove action.                |
| `download` | `void` | Download action.              |
| `preview`  | `void` | Preview action.               |
| `retry`    | `void` | Retry action for error state. |

## Example

```html
<n-file-card
  [file]="file"
  variant="detailed"
  [removable]="true"
  [previewable]="true"
  [downloadable]="true"
  (removed)="removeFile(file)"
  (preview)="previewFile(file)"
  (download)="downloadFile(file)"
/>
```

## Limitations

Preview, download, retry, and remove are emitted actions only. Actual backend integration and browser download behavior belong in the consuming app.
