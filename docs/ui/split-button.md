# NSplitButton

`NSplitButton` combines a primary action with a secondary menu of related actions. Use it when one action is dominant but adjacent alternatives must remain available.

## Status

| Item             | Status                                                   |
| ---------------- | -------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                        |
| Public import    | Root package entry only                                  |
| Component status | Shipped                                                  |
| Source           | `packages/ui/src/split-button/split-button.component.ts` |

## Import

```ts
import { NSplitButton, type NSplitButtonItem } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type                     | Default          | Description                         |
| ----------- | ------------------------ | ---------------- | ----------------------------------- |
| `label`     | `string`                 | Required         | Primary button label.               |
| `icon`      | `string \| undefined`    | `undefined`      | Optional primary icon.              |
| `model`     | `NSplitButtonItem[]`     | `[]`             | Menu items.                         |
| `variant`   | `'primary' \| 'neutral'` | `'neutral'`      | Visual treatment.                   |
| `disabled`  | `boolean`                | `false`          | Disables both buttons.              |
| `menuLabel` | `string`                 | `'More actions'` | Accessible name of the menu button. |

| Output      | Payload            | Description                         |
| ----------- | ------------------ | ----------------------------------- |
| `click`     | `Event`            | Emitted from the primary action.    |
| `menuClick` | `NSplitButtonItem` | Emitted when a menu item is chosen. |

```ts
interface NSplitButtonItem {
  label: string;
  icon?: string;
  iconColor?: string;
  separator?: boolean;
  disabled?: boolean;
  command?: (event?: Event) => void;
}
```

## Example

```html
<n-split-button
  label="Publish"
  icon="upload"
  variant="primary"
  [model]="publishActions"
  (click)="publish()"
  (menuClick)="runPublishAction($event)"
/>
```

## Notes

- Keep secondary actions closely related to the primary action.
- Do not hide destructive actions in a split menu without confirmation.
- Use `NButton` when there is only one action.
