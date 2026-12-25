# NAvatar

`NAvatar` renders user, agent, or entity identity through initials, images, variants, sizes, and optional presence status. `NAvatarGroup` provides a stacked group wrapper.

## Status

| Item             | Status                                       |
| ---------------- | -------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`            |
| Public import    | Root package entry only                      |
| Component status | Shipped                                      |
| Storybook docs   | `packages/ui/src/avatar/avatar.docs.mdx`     |
| Source           | `packages/ui/src/avatar/avatar.component.ts` |

## Import

```ts
import { NAvatar, NAvatarGroup } from '@neuralangular/angular-ui';
```

## API

| Input     | Type                                                      | Default         | Description                                   |
| --------- | --------------------------------------------------------- | --------------- | --------------------------------------------- |
| `src`     | `string \| undefined`                                     | `undefined`     | Optional image URL.                           |
| `alt`     | `string \| undefined`                                     | `undefined`     | Image alt text and accessible label fallback. |
| `name`    | `string`                                                  | `''`            | Used for initials when `src` is not provided. |
| `size`    | `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'`                    | `'md'`          | Avatar dimensions.                            |
| `variant` | `'blue-violet' \| 'violet-pink' \| 'gemini' \| 'surface'` | `'blue-violet'` | Background treatment when no image is used.   |
| `shape`   | `'circle' \| 'rounded'`                                   | `'circle'`      | Shape treatment. `rounded` is deprecated.     |
| `status`  | `NAvatarStatus`                                           | `null`          | Optional presence marker.                     |

```ts
type NAvatarStatus = 'online' | 'active' | 'away' | 'offline' | 'busy' | null;
```

`busy` is retained for compatibility and resolves to `active`.

## Examples

```html
<n-avatar name="Ada Lovelace" />
<n-avatar name="Grace Hopper" variant="gemini" status="online" />
<n-avatar src="/assets/user.png" alt="Lin Chen" name="Lin Chen" />
```

```html
<n-avatar-group>
  <n-avatar name="Ada Lovelace" size="sm" />
  <n-avatar name="Grace Hopper" size="sm" variant="violet-pink" />
  <n-avatar name="Lin Chen" size="sm" variant="surface" />
</n-avatar-group>
```

## Accessibility Notes

- `alt || name` is used as the accessible label.
- Initials are marked `aria-hidden` because the avatar already exposes a label.
- Screen readers say the status after the name. Pair it with visible text when it is important.
- `max` in `NAvatarGroup` limits the avatars and counts the rest.
- Prefer `shape="circle"` for new UI.

## Related Components

- `NChip` for identity tags.
- `NStatusDot` for standalone presence indicators.
- `NCardRowAvatar` for compact row-card identities.
