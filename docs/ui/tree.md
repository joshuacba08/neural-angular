# NTree

`NTree` renders expandable hierarchical data. Use it for folders, navigation maps, nested entities, permissions, and structured records.

## Status

| Item             | Status                                   |
| ---------------- | ---------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`        |
| Public import    | Root package entry only                  |
| Component status | Shipped                                  |
| Source           | `packages/ui/src/tree/tree.component.ts` |

## Import

```ts
import { NTree, type NTreeNode } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input  | Type          | Default | Description      |
| ------ | ------------- | ------- | ---------------- |
| `data` | `NTreeNode[]` | `[]`    | Root tree nodes. |
| `selection` | `NTreeNode \| null` model | `null` | Selected node. |
| `filter` | `boolean` | `false` | Shows a search box. |

```ts
interface NTreeNode<T = any> {
  label: string;
  data?: T;
  icon?: string;
  expandedIcon?: string;
  collapsedIcon?: string;
  children?: NTreeNode<T>[];
  expanded?: boolean;
}
```

## Example

```html
<n-tree [data]="workspaceTree" />
```

```ts
workspaceTree: NTreeNode[] = [
  {
    label: 'src',
    icon: 'folder',
    expanded: true,
    children: [
      { label: 'app.ts', icon: 'file-code' },
      { label: 'routes.ts', icon: 'file-code' },
    ],
  },
];
```

## Notes

- The current component mutates each node `expanded` state directly.
- Use stable node objects when preserving expanded state matters.
- For large trees, filter or virtualize data in the consuming app.
