# Panel And Popover Patterns

This page documents reusable overlay panel patterns built on `NPopoverDirective` and `NTooltipDirective`.

## Status

| Item           | Status                                              |
| -------------- | --------------------------------------------------- |
| Package        | `@neuralangular/angular-ui@0.1.2`                   |
| Public import  | Root package entry only                             |
| Pattern status | Shipped primitives with app-level panel composition |

## Imports

```ts
import {
  NPopoverDirective,
  NTooltipDirective,
} from '@neuralangular/angular-ui';
```

## Popover Example

```html
<button
  type="button"
  [nPopover]="menu"
  nPopoverPosition="bottom"
  nPopoverTrigger="click"
>
  Actions
</button>

<ng-template #menu>
  <div class="n-ctx-menu">
    <button type="button" class="n-ctx-item">Settings</button>
    <button type="button" class="n-ctx-item">Monitor</button>
  </div>
</ng-template>
```

## Tooltip Example

```html
<button
  type="button"
  nTooltip="Saves progress instantly"
  nTooltipPosition="top"
>
  Save
</button>
```

## Styling Helpers

| Class                 | Purpose                      |
| --------------------- | ---------------------------- |
| `.n-glass-panel`      | Glass-style panel container. |
| `.n-ctx-menu`         | Context menu layout.         |
| `.n-ctx-item`         | Context menu item.           |
| `.n-ctx-item--active` | Active menu item.            |
| `.n-ctx-item--danger` | Destructive menu item.       |

## Related Components

- `NPopoverDirective`
- `NTooltipDirective`
- `NDialogService`
