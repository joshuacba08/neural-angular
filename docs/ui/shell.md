# NShell

`NShell` is the app-frame primitive for composing a sidebar and main content area.

## Status

| Item             | Status                                     |
| ---------------- | ------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`          |
| Public import    | Root package entry only                    |
| Component status | Shipped                                    |
| Source           | `packages/ui/src/shell/shell.component.ts` |

## Import

```ts
import { NShell } from '@neuralangular/angular-ui';
```

## API

| Input             | Type                            | Default     | Description                                           |
| ----------------- | ------------------------------- | ----------- | ----------------------------------------------------- |
| `variant`         | `'default' \| 'compact'`        | `'default'` | Controls sidebar column width.                        |
| `sidebarMode`     | `'fixed' \| 'inline' \| 'none'` | `'fixed'`   | Controls whether the shell reserves a sidebar column. |
| `contentMaxWidth` | `string`                        | `'none'`    | CSS max-width applied to shell content slots.         |
| `skipLink`        | `boolean`                       | `false`     | Adds a button that jumps over the sidebar.            |

## Example

```html
<n-shell sidebarMode="fixed" contentMaxWidth="1180px">
  <n-sidebar>...</n-sidebar>
  <main nShellContent>...</main>
</n-shell>
```

`NShell` styles projected `[nShellContent]` and `[shell-content]` regions.

## Related Components

- `NSidebar`
- `NToolbar`
- `NPageHeader`
