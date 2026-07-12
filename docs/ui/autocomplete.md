# NAutoComplete

`NAutoComplete` combines text entry with a suggestion list. Use it when users can type freely but should be guided toward known entities, commands, labels, or records.

## Status

| Item             | Status                                                   |
| ---------------- | -------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                        |
| Public import    | Root package entry only                                  |
| Component status | Shipped                                                  |
| Source           | `packages/ui/src/autocomplete/autocomplete.component.ts` |

## Import

```ts
import { NAutoComplete } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input         | Type                  | Default     | Description                                |
| ------------- | --------------------- | ----------- | ------------------------------------------ |
| `placeholder` | `string`              | `''`        | Input placeholder text.                    |
| `suggestions` | `any[]`               | `[]`        | Items shown in the suggestion list.        |
| `field`       | `string \| undefined` | `undefined` | Object property used as the display label. |
| `value`       | `any` model           | `null`      | Current input value or selected item.      |

| Output           | Payload  | Description                            |
| ---------------- | -------- | -------------------------------------- |
| `completeMethod` | `string` | Emitted when the query changes.        |
| `select`         | `any`    | Emitted when a suggestion is selected. |

## Example

```html
<n-autocomplete
  placeholder="Search projects"
  [suggestions]="projectSuggestions"
  field="name"
  [(value)]="selectedProject"
  (completeMethod)="loadProjects($event)"
  (select)="openProject($event)"
/>
```

## Notes

- Pass `field` when suggestions are objects.
- Keep async search debouncing in the consuming app.
- Use a normal text input when the list of valid values is not useful.
