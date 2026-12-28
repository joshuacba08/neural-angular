# NPopoverDirective

`NPopoverDirective` shows string or template content in a positioned CDK overlay.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/popover`         |

## Import

```ts
import {
  NPopoverDirective,
  provideNeuralOverlay,
} from '@neuralangular/angular-ui';
```

## API

| Input alias        | Type                                                         | Default    | Description                                                         |
| ------------------ | ------------------------------------------------------------ | ---------- | ------------------------------------------------------------------- |
| `nPopover`         | `TemplateRef<unknown> \| string`                             | `''`       | Popover content.                                                    |
| `nPopoverPosition` | `'top' \| 'bottom' \| 'start' \| 'end' \| 'left' \| 'right'` | `'bottom'` | Preferred position. `start` and `end` follow the reading direction. |
| `nPopoverDisabled` | `boolean`                                                    | `false`    | Disables popover behavior.                                          |
| `nPopoverTrigger`  | `'click' \| 'hover' \| 'focus'`                              | `'click'`  | Interaction that opens the popover.                                 |

## Examples

```html
<button type="button" [nPopover]="'Quick details'">Details</button>
```

```html
<ng-template #menu>
  <div class="menu-content">Projected content</div>
</ng-template>

<button type="button" [nPopover]="menu" nPopoverTrigger="click">
  Open menu
</button>
```

## Usage Notes

- Click-triggered popovers close on transparent backdrop click or Escape.
- Hover popovers also open with the keyboard focus, and stay open while the pointer is over them.
- Focus popovers close when the trigger loses the focus.
- Use dialog or drawer for complex interactive workflows.

## Related Components

- `NTooltipDirective`
- `NDialogService`
- `provideNeuralOverlay`
