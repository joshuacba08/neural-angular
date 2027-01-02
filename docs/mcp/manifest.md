# The API manifests

The `ai/manifest.json` of `packages/ui`, `packages/flow`, `packages/charts`,
`packages/editor`, `packages/scheduler` and `packages/mobile` describes the public API of each package.
They are generated: do not edit them by hand.

```bash
pnpm ui:manifest
pnpm flow:manifest
pnpm charts:manifest
pnpm editor:manifest
pnpm scheduler:manifest
pnpm mobile:manifest
```

Commit the result with the change that caused it.

## Contents

| Key | Contents |
| --- | --- |
| `declarations` | Components and directives: selector, inputs, outputs, documented methods, content slots and `--n-*` tokens |
| `services` | Injectable services, with their methods and documented properties |
| `types` | Exported interfaces and type aliases |
| `symbols` | Other exports: functions, constants and classes |

Inputs also have `default`, `values` (allowed strings), `required` and `twoWay`.
Declarations have `forms: true` when they work with Angular forms.
All of them have `from` when they are in another entry point, such as
`@neuralangular/angular-flow/layouts`.

`schemaVersion` changes only when a reader of the previous format would break.
The manifest has no package version: read it from the `package.json` next to it.

## Documenting a component

Descriptions come from JSDoc, so the manifest, the site and editors show the
same text.

```ts
/** Main action plus a menu of related actions. */
@Component({ selector: 'n-split-button' /* ... */ })
export class NSplitButton {
  /** Actions of the menu. */
  readonly model = input<NSplitButtonItem[]>([]);
}
```

- Every component, directive, input, output, service and exported function needs
  a description.
- A public method appears in the manifest only if it has JSDoc. Leave it out
  when the method exists for the component's own template.
- `@experimental` marks an API that can change in a minor release.
- `@deprecated` marks an API to avoid. Say what to use instead.
- `@docsPrivate` marks an export that apps should not use directly.

## Checks

CI runs these:

- `@neural/angular-ui:lint`, `@neural/angular-mobile:lint`,
  `@neural/angular-flow:test`, `@neural/angular-charts:test`,
  `@neural/angular-editor:test` and `@neural/angular-scheduler:test` fail when a description is missing or the
  manifest is out of date.
- `site:lint` fails when an example in the component catalog uses a component,
  input, output or value that does not exist, or does not import what it uses.

The site's component pages take their API tables from the manifest. Their
guidance, examples and accessibility notes are still written by hand in
`apps/site/src/data/*-catalog.ts`.
