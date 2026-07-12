# NEmptyState

`NEmptyState` is a structured empty, error, or no-results surface. It combines an optional icon, title, description, and projected actions.

## Status

| Item             | Status                                                 |
| ---------------- | ------------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                      |
| Public import    | Root package entry only                                |
| Component status | Shipped                                                |
| Storybook docs   | `packages/ui/src/empty-state/empty-state.docs.mdx`     |
| Source           | `packages/ui/src/empty-state/empty-state.component.ts` |

## Import

```ts
import { NEmptyState } from '@neuralangular/angular-ui';
```

`NEmptyState` internally imports `NIcon`; consumers only need to import `NIcon` when they use it elsewhere in the same template.

## API

| Input         | Type                                | Default      | Description                |
| ------------- | ----------------------------------- | ------------ | -------------------------- |
| `icon`        | `string \| undefined`               | `undefined`  | Optional Neural icon name. |
| `title`       | `string \| undefined`               | `undefined`  | Main empty-state title.    |
| `description` | `string \| undefined`               | `undefined`  | Supporting explanation.    |
| `variant`     | `'primary' \| 'neutral' \| 'error'` | `'primary'`  | Visual tone.               |
| `orientation` | `'vertical' \| 'horizontal'`        | `'vertical'` | Layout direction.          |

## Examples

```html
<n-empty-state
  icon="inbox"
  title="No projects yet"
  description="Create your first project to start organizing work."
>
  <n-button size="sm">Create project</n-button>
</n-empty-state>
```

```html
<n-empty-state
  variant="error"
  orientation="horizontal"
  icon="triangle-alert"
  title="Connection failed"
  description="Check your network settings and try again."
>
  <n-button variant="danger" size="sm">Retry</n-button>
</n-empty-state>
```

## Usage Notes

- Use `primary` for normal empty states with a recommended next action.
- Use `neutral` for quiet placeholders inside dense tools.
- Use `error` for recoverable failure states.
- Project real buttons or links into the actions slot.

## Related Components

- `NButton` for actions.
- `NIcon` for visual symbols.
- `NAlert` for inline status messages.
