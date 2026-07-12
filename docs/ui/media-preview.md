# NMediaPreview

`NMediaPreview` renders image, video, audio, generic file, or empty preview states from URL strings.

## Status

| Item             | Status                                                     |
| ---------------- | ---------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                          |
| Public import    | Root package entry only                                    |
| Component status | Shipped                                                    |
| Source           | `packages/ui/src/media-preview/media-preview.component.ts` |

## Import

```ts
import { NMediaPreview } from '@neuralangular/angular-ui';
```

## API

| Input              | Type                                                | Default                                | Description                           |
| ------------------ | --------------------------------------------------- | -------------------------------------- | ------------------------------------- |
| `src`              | `string \| undefined`                               | `undefined`                            | Media URL.                            |
| `kind`             | `'auto' \| 'image' \| 'video' \| 'audio' \| 'file'` | `'auto'`                               | Preview kind.                         |
| `alt`              | `string \| undefined`                               | `undefined`                            | Image alt text.                       |
| `poster`           | `string \| undefined`                               | `undefined`                            | Video poster URL.                     |
| `title`            | `string \| undefined`                               | `undefined`                            | Caption or file title.                |
| `description`      | `string \| undefined`                               | `undefined`                            | Caption or fallback text.             |
| `fit`              | `'contain' \| 'cover'`                              | `'contain'`                            | Object-fit behavior for visual media. |
| `ratio`            | `'square' \| 'video' \| 'wide' \| 'auto'`           | `'video'`                              | Preview stage ratio.                  |
| `controls`         | `boolean`                                           | `true`                                 | Native media controls.                |
| `muted`            | `boolean`                                           | `false`                                | Video/audio muted state.              |
| `autoplay`         | `boolean`                                           | `false`                                | Native autoplay state.                |
| `loop`             | `boolean`                                           | `false`                                | Native loop state.                    |
| `icon`             | `string`                                            | `'file-text'`                          | Fallback icon.                        |
| `emptyTitle`       | `string`                                            | `'No preview available'`               | Empty-state title.                    |
| `emptyDescription` | `string`                                            | `'Select a media file to preview it.'` | Empty-state description.              |

## Example

```html
<n-media-preview
  src="assets/demo/frame.jpg"
  kind="image"
  alt="Enhanced frame preview"
  title="Enhanced frame"
  description="Preview generated from the selected media."
/>
```

## Limitations

`NMediaPreview` does not create object URLs, decode media, extract thumbnails, use Canvas, use WebCodecs, or inspect local `File` objects.
