# Media Utilities

The media module exposes shared structural types and pure helper functions used by upload and media preview primitives.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped helper API                |
| Source           | `packages/ui/src/media`           |

## Import

```ts
import {
  formatFileSize,
  getFileExtension,
  getMediaKindFromFile,
  getMediaKindFromMime,
  matchesAccept,
  type NFileLike,
  type NMediaKind,
  type NUploadStatus,
} from '@neuralangular/angular-ui';
```

## Types

```ts
type NMediaKind =
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'archive'
  | 'unknown';

type NUploadStatus =
  | 'idle'
  | 'uploading'
  | 'processing'
  | 'success'
  | 'warning'
  | 'error';
```

`NFileLike` is a structural file metadata shape. It intentionally avoids owning upload transport or backend state.

## Helpers

| Helper                        | Purpose                                         |
| ----------------------------- | ----------------------------------------------- |
| `formatFileSize(size)`        | Formats byte counts into readable labels.       |
| `getFileExtension(name)`      | Extracts a file extension.                      |
| `getMediaKindFromMime(type)`  | Infers media kind from MIME type.               |
| `getMediaKindFromFile(file)`  | Infers media kind from file name and MIME type. |
| `matchesAccept(file, accept)` | Checks a file against an accept string.         |

## Limitations

The helpers do not inspect file bytes, validate real media contents, generate thumbnails, create object URLs, or communicate with a backend.
