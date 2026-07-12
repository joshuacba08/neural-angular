# NStreamingText

`NStreamingText` renders consumer-provided text with optional streaming cursor treatment.

## Status

| Item             | Status                                                       |
| ---------------- | ------------------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                            |
| Public import    | Root package entry only                                      |
| Component status | Shipped                                                      |
| Source           | `packages/ui/src/streaming-text/streaming-text.component.ts` |

## Import

```ts
import { NStreamingText } from '@neuralangular/angular-ui';
```

## API

| Input         | Type                                             | Default       |
| ------------- | ------------------------------------------------ | ------------- |
| `text`        | `string`                                         | `''`          |
| `state`       | `'idle' \| 'streaming' \| 'complete' \| 'error'` | `'idle'`      |
| `surface`     | `'card' \| 'inline'`                             | `'card'`      |
| `cursor`      | `boolean`                                        | `true`        |
| `cursorLabel` | `string`                                         | `'Streaming'` |
| `mono`        | `boolean`                                        | `false`       |

## Example

```html
<n-streaming-text [text]="streamedText" state="streaming" />
```

## Limitations

`NStreamingText` does not create a stream. The consuming app updates `text` as data arrives.
