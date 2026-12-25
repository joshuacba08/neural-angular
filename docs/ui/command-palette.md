# NCommandPalette

`NCommandPalette` renders a searchable command surface for keyboard-first navigation and workflows. It is composed from a palette root, groups, and items.

## Status

| Item             | Status                                                         |
| ---------------- | -------------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                              |
| Public import    | Root package entry only                                        |
| Component status | Shipped                                                        |
| Source           | `packages/ui/src/command-palette/command-palette.component.ts` |

## Import

```ts
import {
  NCommandPalette,
  NCommandPaletteGroup,
  NCommandPaletteItem,
} from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

### `NCommandPalette`

| Input         | Type      | Default                         | Description                               |
| ------------- | --------- | ------------------------------- | ----------------------------------------- |
| `placeholder` | `string`  | `'Type a command or search...'` | Search input placeholder.                 |
| `emptyText`   | `string`  | `'No matching items'`           | Text shown when nothing matches.          |
| `autoFocus`   | `boolean` | `true`                          | Focuses the search field when it appears. |

| Output     | Payload                         | Description                       |
| ---------- | ------------------------------- | --------------------------------- |
| `selected` | `NCommandPaletteItemClickEvent` | Emitted when an item is selected. |
| `closed`   | `void`                          | Emitted when the palette closes.  |

### `NCommandPaletteGroup`

| Input   | Type     | Default  | Description    |
| ------- | -------- | -------- | -------------- |
| `label` | `string` | Required | Group heading. |

### `NCommandPaletteItem`

| Input         | Type                  | Default     | Description                 |
| ------------- | --------------------- | ----------- | --------------------------- |
| `value`       | `string`              | Required    | Stable command value.       |
| `label`       | `string`              | Required    | Visible command label.      |
| `description` | `string \| undefined` | `undefined` | Supporting text.            |
| `icon`        | `string \| undefined` | `undefined` | Optional icon name.         |
| `iconColor`   | `string \| undefined` | `undefined` | Optional inline icon color. |
| `shortcut`    | `string \| undefined` | `undefined` | Keyboard hint text.         |

## Example

```html
<n-command-palette (selected)="runCommand($event)" (closed)="closePalette()">
  <n-command-palette-group label="Workspace">
    <n-command-palette-item
      value="new-file"
      label="New file"
      icon="file-plus"
      shortcut="N"
    />
    <n-command-palette-item
      value="deploy"
      label="Deploy project"
      description="Build and publish the current project"
      icon="rocket"
    />
  </n-command-palette-group>
</n-command-palette>
```

## Notes

- Keep command `value` stable so analytics and shortcuts can depend on it.
- Use groups for scanability, not as decoration.
- Global keyboard shortcut handling belongs in the consuming app.
