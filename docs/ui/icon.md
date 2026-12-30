# NIcon

`NIcon` is the shared icon primitive for Neural Angular UI. It renders a curated pack of Lucide icons with ng-icons, inherits `currentColor`, resolves sizes from design tokens, and stays SSR-safe.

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

To add icons, install the ng-icons package of their set and give each one a name. An SVG of your own is a text:

```ts
import { lucideRocket } from '@ng-icons/lucide';
import { provideNeuralIcons } from '@neuralangular/angular-ui';

const neuralHex =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l9 5v10l-9 5-9-5V7z"/></svg>';

export const appConfig = {
  providers: [
    provideNeuralIcons({
      extra: { rocket: lucideRocket, 'neural-hex': neuralHex },
    }),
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
| `strokeWidth` | `number`                               | `2`         | Width of the lines.                                                                                                              |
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
