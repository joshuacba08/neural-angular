# NButton

`NButton` is the primary action primitive in `@neuralangular/angular-ui`. It renders a real internal `<button>`, or a real link with `href`, supports projected content, and uses the public `--n-*` token layer for sizing, color, focus, loading, and motion states.

## Status

| Item             | Status                                       |
| ---------------- | -------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`            |
| Public import    | Root package entry only                      |
| Component status | Shipped                                      |
| Storybook docs   | `packages/ui/src/button/button.docs.mdx`     |
| Source           | `packages/ui/src/button/button.component.ts` |

## Import

```ts
import { NButton } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type                              | Default     | Description                                                                    |
| ----------- | --------------------------------- | ----------- | ------------------------------------------------------------------------------ |
| `variant`   | `NButtonVariant`                  | `'primary'` | Look and importance of the button.                                             |
| `size`      | `'sm' \| 'md' \| 'lg' \| 'xl'`    | `'md'`      | Height and horizontal padding.                                                 |
| `href`      | `string`                          | `undefined` | Turns the button into a link to this address.                                  |
| `target`    | `string`                          | `undefined` | Where the link opens, such as `_blank`. Needs `href`.                          |
| `type`      | `'button' \| 'submit' \| 'reset'` | `'button'`  | Native button type. Use `submit` to send a form.                               |
| `disabled`  | `boolean`                         | `false`     | Ignores presses and leaves the tab order.                                      |
| `loading`   | `boolean`                         | `false`     | Shows a spinner instead of the content, sets `aria-busy`, and ignores presses. |
| `fullWidth` | `boolean`                         | `false`     | Fills the width of the container.                                              |
| `iconOnly`  | `boolean`                         | `false`     | Makes the button round. Set `ariaLabel` too.                                   |
| `ripple`    | `boolean`                         | `true`      | Draws a wave where the button is pressed.                                      |
| `selected`  | `boolean`                         | `undefined` | Turns the button into a toggle and says if it is on.                           |
| `expressive` | `boolean`                        | `false`     | Rounds the corners less, with a spring, while it is pressed or selected.       |
| `ariaLabel` | `string \| null`                  | `null`      | Accessible name, needed when `iconOnly` is true.                               |

```ts
type NButtonVariant =
  | 'primary'
  | 'gemini'
  | 'accent'
  | 'danger'
  | 'outline'
  | 'outline-gemini'
  | 'tonal'
  | 'tonal-violet'
  | 'ghost'
  | 'secondary'
  | 'neutral';
```

## Examples

```html
<n-button>Save changes</n-button>
<n-button variant="secondary">Cancel</n-button>
<n-button variant="danger" [loading]="isDeleting">Delete</n-button>
<n-button type="submit" [fullWidth]="true">Submit form</n-button>
```

```html
<n-button variant="gemini">
  <n-icon name="sparkles" size="sm" />
  Generate
</n-button>
```

```html
<n-button [iconOnly]="true" ariaLabel="Add item">
  <n-icon name="plus" size="sm" />
</n-button>
```

## Variant Guidance

| Variant          | Look                           | Use                                                                     |
| ---------------- | ------------------------------ | ----------------------------------------------------------------------- |
| `primary`        | Blue to violet gradient        | The main action of a screen or dialog. Use one.                         |
| `gemini`         | Gemini gradient                | An AI action, such as “Generate”, or the main action of a landing page. |
| `accent`         | Violet to pink gradient        | A second featured action, away from the main one.                       |
| `danger`         | Solid red                      | An action that deletes or cannot be undone.                             |
| `outline`        | Gradient border                | A secondary action that must stay visible.                              |
| `outline-gemini` | Gemini gradient border         | A secondary action beside a `gemini` button.                            |
| `tonal`          | Soft blue background           | A frequent action that does not compete with the main one.              |
| `tonal-violet`   | Soft violet background         | The same, for AI or creative actions.                                   |
| `ghost`          | Thin border, blue text         | Actions in toolbars, tables and cards.                                  |
| `secondary`      | Thin border, muted text        | “Cancel” or “Back”, beside the main action.                             |
| `neutral`        | Surface that follows the theme | Actions without emphasis, and buttons with your own colors.             |

## Links

Set `href` to open another page. The button becomes a real link (`<a>`) with the same look, so people can open it in a new tab or copy its address. `target="_blank"` opens a new tab: say so in the text or with an icon.

```html
<n-button href="/pricing">See the plans</n-button>
```

With the Angular router, navigate from the click to avoid loading the whole page. Leave the presses with Ctrl, Cmd or Shift to the browser, which opens a new tab or window:

```ts
@Component({
  imports: [NButton],
  template: `
    <n-button href="/pricing" (click)="open($event)">See the plans</n-button>
  `,
})
export class Home {
  private readonly router = inject(Router);

  protected open(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    void this.router.navigateByUrl('/pricing');
  }
}
```

A link with `disabled` is a disabled `<button>`, because HTML has no disabled links. With `loading`, the link stays but does not open.

## Your Own Colors

The `neutral` variant reads its colors from CSS variables:

```html
<n-button
  variant="neutral"
  style="--n-button-background: #5865f2; --n-button-color: #fff; --n-button-border-color: transparent"
>
  Join the community
</n-button>
```

## Ripple

The wave stays while the button is pressed and fades when it is released. `[ripple]="false"` turns it off in one button, and `--n-ripple-opacity: 0` in `:root` turns it off in the whole app. It does not appear with `prefers-reduced-motion: reduce`.

## Toggle

`[selected]` turns the button into a toggle with `aria-pressed`. The variants without a fill, such as `secondary` and `tonal`, get one while they are selected. A selected link has `aria-current` instead. To join several buttons, see [expressive.md](./expressive.md).

```html
<n-button variant="secondary" [selected]="pinned()" (click)="togglePin()">Pin</n-button>
```

## Accessibility Notes

- `NButton` uses a native internal `<button>`, or a native `<a>` with `href`.
- `loading` sets `aria-busy="true"` and `aria-disabled="true"`, and keeps the focus on the button.
- Provide `ariaLabel` whenever `iconOnly` is true.
- The focus ring is driven by `:focus-visible`.
- Motion is reduced when `prefers-reduced-motion: reduce` is active.

## Related Components

- `NLoginButton` to sign in with Google, GitHub and other accounts.
- `NIcon` for icon composition.
- `NSplitButton` for split primary/secondary actions.
- `NToggleButton` for binary action state.
- `NSpeedDial` for floating compact action menus.
