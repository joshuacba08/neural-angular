# NDropzone

`NDropzone` is a file-selection primitive with native browse, drag/drop handlers, accepted-type checks, max-size checks, max-file-count checks, selected-file state, and rejected-file events.

## Status

| Item             | Status                                           |
| ---------------- | ------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                |
| Public import    | Root package entry only                          |
| Component status | Shipped                                          |
| Source           | `packages/ui/src/dropzone/dropzone.component.ts` |

## Import

```ts
import {
  NDropzone,
  type NDropzoneFile,
  type NDropzoneRejectedFile,
} from '@neuralangular/angular-ui';
```

## API

| Input         | Type                                | Default               | Description                             |
| ------------- | ----------------------------------- | --------------------- | --------------------------------------- |
| `accept`      | `string \| undefined`               | `undefined`           | File accept pattern.                    |
| `multiple`    | `boolean`                           | `false`               | Enables multiple file selection.        |
| `disabled`    | `boolean`                           | `false`               | Disables browse/drop behavior.          |
| `readonly`    | `boolean`                           | `false`               | Keeps the value: the field takes the focus, but people cannot change it. |
| `dragActive`  | `boolean`                           | `false`               | Externally controls drag-active state.  |
| `maxSize`     | `number \| undefined`               | `undefined`           | Maximum bytes per file.                 |
| `maxFiles`    | `number \| undefined`               | `undefined`           | Maximum file count.                     |
| `variant`     | `'default' \| 'compact' \| 'media'` | `'default'`           | Layout treatment.                       |
| `title`       | `string`                            | `'Drop files here'`   | Main text.                              |
| `description` | `string`                            | `''`                  | Supporting text.                        |
| `accentLabel` | `string`                            | `'Browse Files'`      | Inline accent label for default layout. |
| `dragTitle`   | `string`                            | `'Drop to add video'` | Drag-active title.                      |
| `browseLabel` | `string`                            | `'Browse files'`      | Button text in non-default layouts.     |
| `icon`        | `string`                            | `'upload-cloud'`      | Neural icon name.                       |
| `error`       | `string \| undefined`               | `undefined`           | Error state text.                       |
| `files`       | `NDropzoneFile[]`                   | `[]`                  | Model input for selected files.         |

| Output          | Type                      | Description                                   |
| --------------- | ------------------------- | --------------------------------------------- |
| `filesSelected` | `NDropzoneFile[]`         | Emits accepted files.                         |
| `filesRejected` | `NDropzoneRejectedFile[]` | Emits rejected files with reason and message. |

## Example

```html
<n-dropzone
  accept="image/*,video/*"
  [multiple]="true"
  [maxSize]="500 * 1024 * 1024"
  [maxFiles]="4"
  title="Upload media"
  description="Drop videos or images to start processing."
  browseLabel="Select media"
  [(files)]="files"
  (filesSelected)="onFilesSelected($event)"
  (filesRejected)="onFilesRejected($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind an array control with `[formControl]` or `formControlName`.

```ts
readonly attachments = new FormControl<NDropzoneFile[]>([], { nonNullable: true });
```

```html
<n-dropzone [formControl]="attachments" [multiple]="true" accept="image/*" />
```

Accepted selections replace the form value and preserve the original browser `File` objects. A batch with only rejected files leaves the form value intact and emits `filesRejected`. A completed browse or drop marks the control as touched, so file changes commit with `updateOn: 'blur'` even when the gesture does not move focus. Programmatic writes update the displayed files without populating the native file input or emitting selection events. Resetting a nullable control to `null` clears the display. Standalone use still supports `[(files)]`, `filesSelected`, and `filesRejected`.

## Limitations

`NDropzone` does not upload files, create object URLs, generate thumbnails, chunk files, or call a backend. Those workflows belong in the consuming application.
