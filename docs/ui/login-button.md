# NLoginButton

`NLoginButton` signs people in with an external account or with email. It has the logo, the colors and the text of each provider. It only shows the design: the app starts the sign-in in `(click)`.

## Import

```ts
import { NLoginButton } from '@neuralangular/angular-ui';
```

## API

| Input       | Type                   | Default   | Description                                                             |
| ----------- | ---------------------- | --------- | ----------------------------------------------------------------------- |
| `provider`  | `NLoginProvider`       | Required  | Service that signs the user in. Sets the logo, the colors and the text. |
| `variant`   | `'brand' \| 'neutral'` | `'brand'` | Colors of the brand, or a surface that follows the theme.               |
| `size`      | `NButtonSize`          | `'md'`    | Height and horizontal padding.                                          |
| `disabled`  | `boolean`              | `false`   | Ignores presses and leaves the tab order.                               |
| `loading`   | `boolean`              | `false`   | Shows a spinner and ignores presses. Keeps the focus.                   |
| `fullWidth` | `boolean`              | `false`   | Fills the width of the container.                                       |
| `iconOnly`  | `boolean`              | `false`   | Shows only the logo. The text becomes the accessible name.              |
| `ariaLabel` | `string \| null`       | `null`    | Accessible name. By default, the text of the button.                    |

```ts
type NLoginProvider =
  | 'email'
  | 'google'
  | 'github'
  | 'apple'
  | 'microsoft'
  | 'facebook'
  | 'x'
  | 'linkedin'
  | 'slack'
  | 'amazon'
  | 'claude';
```

## Examples

```html
<n-login-button provider="google" (click)="signIn('google')" />
<n-login-button provider="github" variant="neutral" fullWidth />
<n-login-button provider="apple" iconOnly />
<n-login-button provider="google">Sign up with Google</n-login-button>
```

The default text is “Continue with Google”. It comes from the `continueWith` and `continueWithEmail` messages, so `provideNeuralMessages` translates it.

For another provider, use the `neutral` variant of `NButton` with your logo. See [button.md](./button.md#your-own-colors).

## Claude

Claude has design rules of its own, so its button does not look like the others: it keeps the official font, colors, corners and proportions, and has no ripple. You can only choose the size and the light or the dark button. `brand` is the light one, and `neutral` follows the theme.

- Use one of the [official texts](https://platform.claude.com/docs/en/manage-claude/oauth-apps/buttons): “Continue with Claude”, “Sign in with Claude”, “Sign up with Claude” or “Log in with Claude”. The page only lists them in English, so check with Anthropic before you publish a translation.
- `iconOnly` has no effect, because the rules do not include a button without text.
- [Sign in with Claude](https://platform.claude.com/docs/en/manage-claude/oauth-apps/sign-in-with-claude) is in beta, and Anthropic reviews each app before it opens to everyone. Some people in Claude Enterprise organizations cannot use it, so offer another way to sign in.

## Brand Rules

Each logo is a trademark of its owner. Check the design rules of each provider before you publish.
