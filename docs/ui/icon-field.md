# NIconField

`NIconField` composes form controls with prefix or suffix icons. Use it for search fields, URL inputs, command prompts, and fields with trailing status actions.

## Status

| Item             | Status                                               |
| ---------------- | ---------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                    |
| Public import    | Root package entry only                              |
| Component status | Shipped                                              |
| Source           | `packages/ui/src/icon-field/icon-field.component.ts` |

## Import

```ts
import { NIconField, NInputIcon } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

### `NIconField`

`NIconField` has no public inputs. It lays out projected controls and icons.

### `NInputIcon`

| Input      | Type                   | Default    | Description             |
| ---------- | ---------------------- | ---------- | ----------------------- |
| `position` | `'prefix' \| 'suffix'` | `'prefix'` | Icon position in field. |

## Example

```html
<n-icon-field>
  <n-icon nInputIcon position="prefix" name="search" size="sm" />
  <input type="search" placeholder="Search repositories" />
  <n-icon nInputIcon position="suffix" name="command" size="sm" />
</n-icon-field>
```

## Notes

- Prefix icons should clarify the field purpose.
- Suffix icons should represent actions or state.
- For an action, put `nInputIcon` on a `<button>` with an `aria-label`. Other icons do not react to the pointer.
