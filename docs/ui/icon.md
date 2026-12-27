# NIcon

`NIcon` is the shared icon primitive for Neural Angular UI. It renders curated Lucide glyphs through Angular-native bindings, inherits `currentColor`, resolves sizes from design tokens, and stays SSR-safe.

## Status

| Item             | Status                               |
| ---------------- | ------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`    |
| Public import    | Root package entry only              |
| Component status | Shipped                              |
| Storybook docs   | `packages/ui/src/icon/icon.docs.mdx` |
| Source           | `packages/ui/src/icon`               |

## Provider

Register the icon set once at the app boundary:

```ts
import {
  provideNeuralIcons,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';

export const appConfig = {
  providers: [
    provideNeuralTheme({ defaultTheme: 'dark' }),
    provideNeuralIcons(),
  ],
};
```

## Import

```ts
import {
  NIcon,
  NEURAL_LUCIDE_ICON_NAMES,
  provideNeuralIcons,
  type NIconName,
} from '@neuralangular/angular-ui';
```

## API

| Input         | Type                                   | Default     | Description                                                                                                                      |
| ------------- | -------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | `NIconName \| ''`                      | `''`        | Registered Neural icon name.                                                                                                     |
| `size`        | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'`      | Token-backed icon size.                                                                                                          |
| `label`       | `string \| undefined`                  | `undefined` | Accessible label for semantic icons.                                                                                             |
| `decorative`  | `boolean`                              | `true`      | Hides the icon from assistive tech when true.                                                                                    |
| `strokeWidth` | `number`                               | `2`         | Lucide SVG stroke width.                                                                                                         |
| `flipRtl`     | `boolean \| undefined`                 | `undefined` | Turns the icon where the text reads from right to left. Without a value, only the arrows and chevrons to the left or right turn. |

## Examples

```html
<n-icon name="sparkles" />
<n-icon name="settings" size="lg" />

<n-icon name="trash-2" size="sm" [decorative]="false" label="Delete project" />
```

```ts
const iconName: NIconName = 'search-x';
console.log(NEURAL_LUCIDE_ICON_NAMES);
```

## Accessibility Notes

- Decorative icons render with `aria-hidden="true"`.
- Semantic icons render with `role="img"`.
- If `decorative` is false and `label` is omitted, `NIcon` derives a readable label from the icon name.
- Prefer visible text next to icons for unfamiliar actions.

## Related Components

- `NButton`
- `NBadge`
- `NEmptyState`
- `NPageHeader`
