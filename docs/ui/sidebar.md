# NSidebar

`NSidebar` provides a structured navigation rail with brand, sections, items, badges, active state, optional links, and an optional footer slot.

## Status

| Item             | Status                                         |
| ---------------- | ---------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`              |
| Public import    | Root package entry only                        |
| Component status | Shipped                                        |
| Source           | `packages/ui/src/sidebar/sidebar.component.ts` |

## Import

```ts
import {
  NSidebar,
  NSidebarItem,
  NSidebarSection,
} from '@neuralangular/angular-ui';
```

## API

### `NSidebar`

| Input       | Type                      | Default             | Description                                |
| ----------- | ------------------------- | ------------------- | ------------------------------------------ |
| `variant`   | `'default' \| 'floating'` | `'default'`         | Standard edge rail or inset floating rail. |
| `size`      | `'sm' \| 'md' \| 'lg'`    | `'md'`              | Sidebar width.                             |
| `collapsed` | `boolean`                 | `false`             | Leaves the icons, with labels as tooltips. |
| `ariaLabel` | `string`                  | `'Main navigation'` | Accessible nav label.                      |

### `NSidebarSection`

| Input   | Type                  | Default     | Description             |
| ------- | --------------------- | ----------- | ----------------------- |
| `label` | `string \| undefined` | `undefined` | Optional section label. |

### `NSidebarItem`

| Input      | Type                  | Default     | Description                                         |
| ---------- | --------------------- | ----------- | --------------------------------------------------- |
| `icon`     | `string \| undefined` | `undefined` | Optional Neural icon name.                          |
| `label`    | `string`              | `''`        | Item label.                                         |
| `badge`    | `string \| undefined` | `undefined` | Optional badge text.                                |
| `active`   | `boolean`             | `false`     | Applies active state and `aria-current`.            |
| `disabled` | `boolean`             | `false`     | Disables button items and prevents link navigation. |
| `href`     | `string \| undefined` | `undefined` | Renders an anchor when provided and not disabled.   |

| Output      | Type         | Description                                                                                         |
| ----------- | ------------ | --------------------------------------------------------------------------------------------------- |
| `itemClick` | `MouseEvent` | Emitted when the item is activated. With `href`, call `preventDefault()` to use the Angular router. |

## Example

```html
<n-sidebar ariaLabel="Workspace navigation">
  <div nSidebarBrand>
    <strong>Neural</strong>
    <small>Console</small>
  </div>

  <n-sidebar-section label="Main">
    <n-sidebar-item
      icon="layout-dashboard"
      label="Dashboard"
      href="/dashboard"
      [active]="true"
    />
    <n-sidebar-item icon="sparkles" label="Pipelines" badge="New" />
  </n-sidebar-section>

  <div nSidebarFooter>
    <n-button size="sm" variant="ghost">Settings</n-button>
  </div>
</n-sidebar>
```

## Related Components

- `NShell`
- `NToolbar`
- `NBadge`
- `NIcon`
