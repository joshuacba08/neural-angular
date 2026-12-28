# NSpeedDial

`NSpeedDial` is a floating action control that reveals multiple action items.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped MVP primitive             |
| Source           | `packages/ui/src/speed-dial`      |

## Import

```ts
import { NSpeedDial, NSpeedDialItem } from '@neuralangular/angular-ui';
```

## API

### `NSpeedDial`

| Input            | Type                                                      | Default           |
| ---------------- | --------------------------------------------------------- | ----------------- |
| `icon`           | `string`                                                  | `'plus'`          |
| `activeIcon`     | `string`                                                  | `'x'`             |
| `buttonVariant`  | `'primary' \| 'gemini' \| 'secondary'`                    | `'primary'`       |
| `type`           | `'linear' \| 'semi' \| 'radial'`                          | `'linear'`        |
| `direction`      | `'up' \| 'down' \| 'start' \| 'end' \| 'left' \| 'right'` | `'up'`            |
| `radius`         | `number`                                                  | `80`              |
| `stagger`        | `number`                                                  | `80`              |
| `dismissable`    | `boolean`                                                 | `true`            |
| `ariaLabel`      | `string`                                                  | `'Quick actions'` |
| `open` (two-way) | `boolean`                                                 | `false`           |

### `NSpeedDialItem`

| Input   | Type                                             | Default     |
| ------- | ------------------------------------------------ | ----------- |
| `icon`  | `string`                                         | Required    |
| `title` | `string`                                         | `''`        |
| `tone`  | `'default' \| 'danger' \| 'primary' \| 'violet'` | `'default'` |

| Output      | Type    |
| ----------- | ------- |
| `clickItem` | `Event` |

## Example

```html
<n-speed-dial icon="plus" activeIcon="x" type="linear" direction="up">
  <button
    n-speed-dial-item
    icon="trash-2"
    title="Delete"
    tone="danger"
    (clickItem)="delete()"
  />
  <button
    n-speed-dial-item
    icon="share-2"
    title="Share"
    (clickItem)="share()"
  />
</n-speed-dial>
```

The actions close after each press, with Escape, and with a press outside unless `dismissable` is `false`.

## Related Components

- `NButton`
- `NTooltipDirective`
- `NIcon`
