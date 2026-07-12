# NTabs

`NTabs` and `NTabItem` provide a lightweight local tablist primitive with line and pill variants.

## Status

| Item             | Status                                   |
| ---------------- | ---------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`        |
| Public import    | Root package entry only                  |
| Component status | Shipped                                  |
| Source           | `packages/ui/src/tabs/tabs.component.ts` |

## Import

```ts
import { NTabs, NTabItem } from '@neuralangular/angular-ui';
```

## API

### `NTabs`

| Input     | Type               | Default  | Description                    |
| --------- | ------------------ | -------- | ------------------------------ |
| `value`   | `string`           | `''`     | Current selected tab value.    |
| `variant` | `'line' \| 'pill'` | `'line'` | Visual treatment.              |
| `size`    | `'sm' \| 'md'`     | `'md'`   | Tab item height and text size. |

| Output        | Type     | Description                   |
| ------------- | -------- | ----------------------------- |
| `valueChange` | `string` | Emits the selected tab value. |

### `NTabItem`

| Input      | Type                  | Default     | Description                           |
| ---------- | --------------------- | ----------- | ------------------------------------- |
| `value`    | `string`              | Required    | Tab value.                            |
| `label`    | `string \| undefined` | `undefined` | Visible label. Falls back to `value`. |
| `icon`     | `string \| undefined` | `undefined` | Optional Neural icon name.            |
| `badge`    | `string \| undefined` | `undefined` | Optional badge text.                  |
| `disabled` | `boolean`             | `false`     | Disables selection.                   |

## Example

```html
<n-tabs [value]="tab" (valueChange)="tab = $event" variant="pill">
  <n-tab-item value="overview" label="Overview" icon="layout-dashboard" />
  <n-tab-item value="runs" label="Runs" badge="8" />
  <n-tab-item value="settings" label="Settings" />
</n-tabs>
```

## Usage Notes

- `NTabs` controls selection state only. It does not render tab panels.
- Render panels in the consuming component based on the selected value.
- Use real routing when tabs represent route-level navigation.

## Related Components

- `NBadge`
- `NCommandBar`
- `NSidebarItem`
