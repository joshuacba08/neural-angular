# NStatusDot

`NStatusDot` is a compact presence and state indicator. Use it inside lists, cards, tables, avatars, and dense metadata rows.

## Status

| Item             | Status                                               |
| ---------------- | ---------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                    |
| Public import    | Root package entry only                              |
| Component status | Shipped                                              |
| Storybook docs   | `packages/ui/src/status-dot/status-dot.docs.mdx`     |
| Source           | `packages/ui/src/status-dot/status-dot.component.ts` |

## Import

```ts
import { NStatusDot } from '@neuralangular/angular-ui';
```

## API

| Input    | Type                  | Default     | Description              |
| -------- | --------------------- | ----------- | ------------------------ |
| `status` | `NStatusDotStatus`    | `'neutral'` | Color state.             |
| `pulse`  | `boolean`             | `false`     | Enables pulse animation. |
| `label`  | `string \| undefined` | `undefined` | Accessible status label. |

```ts
type NStatusDotStatus =
  | 'neutral'
  | 'online'
  | 'offline'
  | 'busy'
  | 'away'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';
```

## Examples

```html
<n-status-dot status="online" label="Online" />
<n-status-dot status="busy" [pulse]="true" label="Busy" />
<n-status-dot status="warning" />
```

## Accessibility Notes

- Provide `label` when the dot communicates meaningful state.
- Without `label`, the dot is marked `aria-hidden="true"`.
- Do not rely on color alone for critical status. Pair the dot with text when possible.
- Pulse animation is disabled when `prefers-reduced-motion: reduce` is active.

## Related Components

- `NBadge` for text status.
- `NAvatar` for identity with presence.
- `NAlert` for larger status messages.
