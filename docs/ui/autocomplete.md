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

| Input         | Type                  | Default     | Description                                                                |
| ------------- | --------------------- | ----------- | -------------------------------------------------------------------------- |
| `label`       | `string`              | `''`        | Visible label associated with the input.                                   |
| `placeholder` | `string`              | `''`        | Input placeholder text.                                                    |
| `suggestions` | `any[]`               | `[]`        | Items shown in the suggestion list.                                        |
| `field`       | `string \| undefined` | `undefined` | Object property used as the display label.                                 |
| `value`       | `any` model           | `null`      | Current input value or selected item.                                      |
| `disabled`    | `boolean`             | `false`     | Disables the control.                                                      |
| `readonly`    | `boolean`             | `false`     | Keeps the value: the control takes the focus, but people cannot change it. |

| Output           | Payload  | Description                            |
| ---------------- | -------- | -------------------------------------- |
| `completeMethod` | `string` | Emitted when the query changes.        |
| `select`         | `any`    | Emitted when a suggestion is selected. |

## Example

```html
<n-autocomplete
  label="Project"
  placeholder="Type a project name"
  [suggestions]="projectSuggestions"
  field="name"
  [(value)]="selectedProject"
  (completeMethod)="loadProjects($event)"
  (select)="openProject($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind the field with `[formControl]` or `formControlName`.

```ts
readonly project = new FormControl<string | { name: string } | null>(null);
```

```html
<n-autocomplete
  label="Project"
  placeholder="Type a project name"
  [suggestions]="projectSuggestions"
  field="name"
  [formControl]="project"
  (completeMethod)="loadProjects($event)"
/>
```

Typing supplies a string. Choosing a suggestion supplies the original item and uses `field` to display its label. A reset to `null` clears the input. Programmatic writes update the field without emitting `valueChange`, `completeMethod`, or `select`. Standalone consumers can continue using `[(value)]` and the same events.

## Keyboard and screen readers

Use `label` to give the field a visible name. The combobox exposes the suggestion list and its active option while focus stays on the text input. Arrow keys open or navigate the suggestions, Enter accepts the active option, and Escape dismisses the list while keeping the typed value. See the [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

## Inside dialogs and scroll containers

The suggestions open in a CDK overlay, so dialogs, cards and containers with scroll do not clip them. They follow the field while its container scrolls, and close when the field scrolls out of view.

The list is not inside the field in the page. Set its tokens on `:root` or on the theme, and style `.nn-ac-drop` without a parent selector.

## Notes

- Pass `field` when suggestions are objects.
- Keep async search debouncing in the consuming app.
- Use a normal text input when the list of valid values is not useful.
