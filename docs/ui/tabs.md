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
import { NTabs, NTabItem, NTabPanel } from '@neuralangular/angular-ui';
```

## API

### `NTabs`

| Input     | Type               | Default  | Description                    |
| --------- | ------------------ | -------- | ------------------------------ |
| `value`   | `string`           | `''`     | Current selected tab value.    |
| `variant` | `'line' \| 'pill'` | `'line'` | Visual treatment.              |
| `size`    | `'sm' \| 'md'`     | `'md'`   | Tab item height and text size. |
| `ariaLabel` | `string` | `''` | Accessible name of the group of tabs. |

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

## Reactive Forms

Import `ReactiveFormsModule` and bind `NTabs` to a `FormControl<string | null>` using `[formControl]` or `formControlName`.

```ts
readonly layout = new FormControl('compact');
```

```html
<n-tabs [formControl]="layout">
  <n-tab-item value="compact" label="Compact" />
  <n-tab-item value="spacious" label="Spacious" />
</n-tabs>
```

The form value matches the selected item's `value`. A reset to `null` clears the selection, and an empty string can still select an item with `value=""`. Disabling the control disables all tabs. Programmatic writes update selection without emitting `valueChange`, and with `updateOn: 'blur'` a user change commits when focus leaves the tab list. Standalone usage continues to support `[value]`, `(valueChange)`, and `[(value)]`.

## Usage Notes

- An `NTabPanel` inside `NTabs` follows the active tab. Outside, set its `activeValue`.
- The arrow keys, Home and End move between tabs and select them.
- Use real routing when tabs represent route-level navigation.

## Related Components

- `NBadge`
- `NCommandBar`
- `NSidebarItem`
