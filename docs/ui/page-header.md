# NPageHeader

`NPageHeader` is a page-level heading block with optional icon, eyebrow, title, description, and projected actions.

## Status

| Item             | Status                                                 |
| ---------------- | ------------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                      |
| Public import    | Root package entry only                                |
| Component status | Shipped                                                |
| Source           | `packages/ui/src/page-header/page-header.component.ts` |

## Import

```ts
import { NPageHeader } from '@neuralangular/angular-ui';
```

## API

| Input         | Type                  | Default     | Description                    |
| ------------- | --------------------- | ----------- | ------------------------------ |
| `eyebrow`     | `string \| undefined` | `undefined` | Small uppercase context label. |
| `title`       | `string \| undefined` | `undefined` | Main page title.               |
| `description` | `string \| undefined` | `undefined` | Supporting copy.               |
| `icon`        | `string \| undefined` | `undefined` | Optional Neural icon name.     |

## Example

```html
<n-page-header
  icon="sparkles"
  eyebrow="AI workspace"
  title="Render pipelines"
  description="Monitor model runs, workers, and generated assets."
>
  <n-button pageHeaderAction size="sm">New pipeline</n-button>
</n-page-header>
```

Content with `pageHeaderBreadcrumb` goes above the title.

## Related Components

- `NShell`
- `NToolbar`
- `NButton`
