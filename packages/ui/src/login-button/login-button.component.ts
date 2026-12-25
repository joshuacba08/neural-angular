import { booleanAttribute, Component, computed, input } from '@angular/core';

import { NButton } from '../button/button.component.js';
import type { NButtonSize } from '../button/button.types.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NLoginButtonVariant, NLoginProvider } from './login-button.types.js';

interface Brand {
  name: string;
  background?: string;
  color?: string;
  border?: string;
  /** Color of the logo in the neutral variant. By default, the text color. */
  logo?: string;
}

/** Keeps the edge of a dark button visible on a dark page. */
const DARK_EDGE = 'rgb(255 255 255 / 0.2)';

const BRANDS: Record<Exclude<NLoginProvider, 'email'>, Brand> = {
  google: { name: 'Google', background: '#fff', color: '#1f1f1f', border: '#dadce0' },
  github: { name: 'GitHub', background: '#000', color: '#fff', border: DARK_EDGE },
  apple: { name: 'Apple', background: '#000', color: '#fff', border: DARK_EDGE },
  microsoft: { name: 'Microsoft', background: '#2f2f2f', color: '#fff', border: DARK_EDGE },
  facebook: { name: 'Facebook', background: '#0866ff', color: '#fff', border: 'transparent', logo: '#0866ff' },
  x: { name: 'X', background: '#000', color: '#fff', border: DARK_EDGE },
  linkedin: { name: 'LinkedIn', background: '#0a66c2', color: '#fff', border: 'transparent', logo: '#0a66c2' },
  slack: { name: 'Slack', background: '#611f69', color: '#fff', border: 'transparent' },
  amazon: { name: 'Amazon', background: '#f90', color: '#000', border: 'transparent' },
  // The styles of the component have its colors.
  claude: { name: 'Claude' },
};

/**
 * Button to sign in with an external account or with email.
 *
 * The logos come from the login buttons of daisyUI (https://daisyui.com),
 * MIT License, Copyright (c) 2020 Pouya Saadeghi. The Claude button follows
 * https://platform.claude.com/docs/en/manage-claude/oauth-apps/buttons. Each
 * logo is a trademark of its owner.
 */
@Component({
  selector: 'n-login-button',
  standalone: true,
  imports: [NButton],
  host: {
    '[class.n-login-button--brand]': "variant() === 'brand'",
    '[class.n-login-button--claude]': 'isClaude()',
    '[class.n-login-button--full]': 'fullWidth()',
  },
  template: `
    <n-button
      variant="neutral"
      [size]="size()"
      [disabled]="disabled()"
      [loading]="loading()"
      [fullWidth]="fullWidth()"
      [iconOnly]="logoOnly()"
      [ripple]="!isClaude()"
      [ariaLabel]="ariaLabel() ?? (logoOnly() ? text() : null)"
      [style.--n-button-background]="colors()?.background"
      [style.--n-button-color]="colors()?.color"
      [style.--n-button-border-color]="colors()?.border"
      [style.--n-login-button-logo-color]="logoColor()"
    >
      @switch (provider()) {
        @case ('email') {
          <svg class="n-login-button__logo" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
        }
        @case ('google') {
          <svg class="n-login-button__logo" viewBox="64 64 384 384" aria-hidden="true">
            <path fill="#34a853" d="M153 292c30 82 118 95 171 60h62v48A192 192 0 0190 341" />
            <path fill="#4285f4" d="m386 400a140 175 0 0053-179H260v74h102q-7 37-38 57" />
            <path fill="#fbbc02" d="m90 341a208 200 0 010-171l63 49q-12 37 0 73" />
            <path fill="#ea4335" d="m153 219c22-69 116-109 179-50l55-54c-78-75-230-72-297 55" />
          </svg>
        }
        @case ('github') {
          <svg class="n-login-button__logo" viewBox="2 2 20 20" aria-hidden="true">
            <path fill="currentColor" d="M12,2A10,10 0 0,0 2,12C2,16.42 4.87,20.17 8.84,21.5C9.34,21.58 9.5,21.27 9.5,21C9.5,20.77 9.5,20.14 9.5,19.31C6.73,19.91 6.14,17.97 6.14,17.97C5.68,16.81 5.03,16.5 5.03,16.5C4.12,15.88 5.1,15.9 5.1,15.9C6.1,15.97 6.63,16.93 6.63,16.93C7.5,18.45 8.97,18 9.54,17.76C9.63,17.11 9.89,16.67 10.17,16.42C7.95,16.17 5.62,15.31 5.62,11.5C5.62,10.39 6,9.5 6.65,8.79C6.55,8.54 6.2,7.5 6.75,6.15C6.75,6.15 7.59,5.88 9.5,7.17C10.29,6.95 11.15,6.84 12,6.84C12.85,6.84 13.71,6.95 14.5,7.17C16.41,5.88 17.25,6.15 17.25,6.15C17.8,7.5 17.45,8.54 17.35,8.79C18,9.5 18.38,10.39 18.38,11.5C18.38,15.32 16.04,16.16 13.81,16.41C14.17,16.72 14.5,17.33 14.5,18.26C14.5,19.6 14.5,20.68 14.5,21C14.5,21.27 14.66,21.59 15.17,21.5C19.14,20.16 22,16.42 22,12A10,10 0 0,0 12,2Z" />
          </svg>
        }
        @case ('apple') {
          <svg class="n-login-button__logo" viewBox="70 60 1060 1060" aria-hidden="true">
            <path fill="currentColor" d="M1006.933 812.8c-32 153.6-115.2 211.2-147.2 249.6-32 25.6-121.6 25.6-153.6 6.4-38.4-25.6-134.4-25.6-166.4 0-44.8 32-115.2 19.2-128 12.8-256-179.2-352-716.8 12.8-774.4 64-12.8 134.4 32 134.4 32 51.2 25.6 70.4 12.8 115.2-6.4 96-44.8 243.2-44.8 313.6 76.8-147.2 96-153.6 294.4 19.2 403.2zM802.133 64c12.8 70.4-64 224-204.8 230.4-12.8-38.4 32-217.6 204.8-230.4z" />
          </svg>
        }
        @case ('microsoft') {
          <svg class="n-login-button__logo" viewBox="80 80 352 352" aria-hidden="true">
            <path fill="#f24f23" d="M96 96H247V247H96" />
            <path fill="#7eba03" d="M265 96V247H416V96" />
            <path fill="#3ca4ef" d="M96 265H247V416H96" />
            <path fill="#f9ba00" d="M265 265H416V416H265" />
          </svg>
        }
        @case ('facebook') {
          <svg class="n-login-button__logo" viewBox="0 0 32 32" aria-hidden="true">
            <path fill="currentColor" d="M8 12h5V8c0-6 4-7 11-6v5c-4 0-5 0-5 3v2h5l-1 6h-4v12h-6V18H8z" />
          </svg>
        }
        @case ('x') {
          <svg class="n-login-button__logo" viewBox="0 0 300 271" aria-hidden="true">
            <path fill="currentColor" d="m236 0h46l-101 115 118 156h-92.6l-72.5-94.8-83 94.8h-46l107-123-113-148h94.9l65.5 86.6zm-16.1 244h25.5l-165-218h-27.4z" />
          </svg>
        }
        @case ('linkedin') {
          <svg class="n-login-button__logo" viewBox="2 2 28 28" aria-hidden="true">
            <path fill="currentColor" fill-rule="evenodd" d="M26.111,3H5.889c-1.595,0-2.889,1.293-2.889,2.889V26.111c0,1.595,1.293,2.889,2.889,2.889H26.111c1.595,0,2.889-1.293,2.889-2.889V5.889c0-1.595-1.293-2.889-2.889-2.889ZM10.861,25.389h-3.877V12.87h3.877v12.519Zm-1.957-14.158c-1.267,0-2.293-1.034-2.293-2.31s1.026-2.31,2.293-2.31,2.292,1.034,2.292,2.31-1.026,2.31-2.292,2.31Zm16.485,14.158h-3.858v-6.571c0-1.802-.685-2.809-2.111-2.809-1.551,0-2.362,1.048-2.362,2.809v6.571h-3.718V12.87h3.718v1.686s1.118-2.069,3.775-2.069,4.556,1.621,4.556,4.975v7.926Z" />
          </svg>
        }
        @case ('slack') {
          <svg class="n-login-button__logo" viewBox="60 60 392 392" aria-hidden="true" fill="none" stroke-linecap="round" stroke-width="78">
            <path stroke="#36c5f0" d="m110 207h97m0-97h.1v-.1" />
            <path stroke="#2eb67d" d="m305 110v97m97 0v.1h.1" />
            <path stroke="#ecb22e" d="m402 305h-97m0 97h-.1v.1" />
            <path stroke="#e01e5a" d="M110 305h.1v.1m97 0v97" />
          </svg>
        }
        @case ('amazon') {
          <svg class="n-login-button__logo" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
            <path d="M14.463 13.831c-1.753 1.294-4.291 1.981-6.478 1.981-3.066 0-5.825-1.131-7.912-3.019-.163-.147-.019-.35.178-.234 2.253 1.313 5.041 2.1 7.919 2.1 1.941 0 4.075-.403 6.041-1.238.294-.125.544.197.253.409z" />
            <path d="M15.191 13c-.225-.287-1.481-.137-2.047-.069-.172.019-.197-.128-.044-.238 1.003-.703 2.647-.5 2.838-.266.194.238-.05 1.884-.991 2.672-.144.122-.281.056-.219-.103.216-.528.688-1.709.463-1.997zM11.053 11.838l.003.003c.387-.341 1.084-.95 1.478-1.278.156-.125.128-.334.006-.509-.353-.488-.728-.884-.728-1.784v-3c0-1.272.088-2.438-.847-3.313-.738-.706-1.963-.956-2.9-.956-1.831 0-3.875.684-4.303 2.947-.047.241.131.369.287.403l1.866.203c.175-.009.3-.181.334-.356.159-.778.813-1.156 1.547-1.156.397 0 .847.144 1.081.5.269.397.234.938.234 1.397v.25c-1.116.125-2.575.206-3.619.666-1.206.522-2.053 1.584-2.053 3.147 0 2 1.259 3 2.881 3 1.369 0 2.116-.322 3.172-1.403.35.506.463.753 1.103 1.284a.395.395 0 0 0 .456-.044zm-1.94-4.694c0 .75.019 1.375-.359 2.041-.306.544-.791.875-1.331.875-.737 0-1.169-.563-1.169-1.394 0-1.641 1.472-1.938 2.863-1.938v.416z" />
          </svg>
        }
        @case ('claude') {
          <svg class="n-login-button__logo" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#d97757" d="M11.376 24L10.776 23.544L10.44 22.8L10.776 21.312L11.16 19.392L11.472 17.856L11.76 15.96L11.928 15.336L11.904 15.288L11.784 15.312L10.344 17.28L8.16 20.232L6.432 22.056L6.024 22.224L5.304 21.864L5.376 21.192L5.784 20.616L8.16 17.568L9.6 15.672L10.536 14.592L10.512 14.448H10.464L4.128 18.576L3 18.72L2.496 18.264L2.568 17.52L2.808 17.28L4.704 15.96L9.432 13.32L9.504 13.08L9.432 12.96H9.192L8.4 12.912L5.712 12.84L3.384 12.744L1.104 12.624L0.528 12.504L0 11.784L0.048 11.424L0.528 11.112L1.224 11.16L2.736 11.28L5.016 11.424L6.672 11.52L9.12 11.784H9.504L9.552 11.616L9.432 11.52L9.336 11.424L6.96 9.84L4.416 8.16L3.072 7.176L2.352 6.672L1.992 6.216L1.848 5.208L2.496 4.488L3.384 4.56L3.6 4.608L4.488 5.304L6.384 6.768L8.88 8.616L9.24 8.904L9.408 8.808V8.736L9.24 8.472L7.896 6.024L6.456 3.528L5.808 2.496L5.64 1.872C5.576 1.656 5.544 1.416 5.544 1.152L6.288 0.144001L6.696 0L7.704 0.144001L8.112 0.504001L8.736 1.92L9.72 4.152L11.28 7.176L11.736 8.088L11.976 8.904L12.072 9.168H12.24V9.024L12.36 7.296L12.6 5.208L12.84 2.52L12.912 1.752L13.296 0.840001L14.04 0.360001L14.616 0.624001L15.096 1.32L15.024 1.752L14.76 3.6L14.184 6.504L13.824 8.472H14.04L14.28 8.208L15.264 6.912L16.92 4.848L17.64 4.032L18.504 3.12L19.056 2.688H20.088L20.832 3.816L20.496 4.992L19.44 6.336L18.552 7.464L17.28 9.168L16.512 10.536L16.584 10.632H16.752L19.608 10.008L21.168 9.744L22.992 9.432L23.832 9.816L23.928 10.2L23.592 11.016L21.624 11.496L19.32 11.952L15.888 12.768L15.84 12.792L15.888 12.864L17.424 13.008L18.096 13.056H19.728L22.752 13.272L23.544 13.8L24 14.424L23.928 14.928L22.704 15.528L21.072 15.144L17.232 14.232L15.936 13.92H15.744V14.016L16.848 15.096L18.84 16.896L21.36 19.224L21.48 19.8L21.168 20.28L20.832 20.232L18.624 18.552L17.76 17.808L15.84 16.2H15.72V16.368L16.152 17.016L18.504 20.544L18.624 21.624L18.456 21.96L17.832 22.176L17.184 22.056L15.792 20.136L14.376 17.952L13.224 16.008L13.104 16.104L12.408 23.352L12.096 23.712L11.376 24Z" />
          </svg>
        }
      }
      @if (!logoOnly()) {
        <span><ng-content>{{ text() }}</ng-content></span>
      }
    </n-button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        max-width: 100%;
      }

      :host(.n-login-button--full) {
        display: block;
        width: 100%;
      }

      .n-login-button__logo {
        flex: none;
        width: var(--n-icon-size-sm);
        height: var(--n-icon-size-sm);
        color: var(--n-login-button-logo-color, currentColor);
      }

      /*
       * Claude sets the font, the colors and the proportions of its button. All
       * the sizes depend on the size of the text, which is 14px in the medium one.
       */
      :host(.n-login-button--claude) {
        --n-button-background: light-dark(#fff, #141413);
        --n-button-color: light-dark(#141413, #faf9f5);
        --n-button-border-color: light-dark(#87867f, #73726c);
        --n-login-button-hover: light-dark(#f5f4ed, #262624);
      }

      :host(.n-login-button--claude.n-login-button--brand) {
        color-scheme: light;
      }

      :host(.n-login-button--claude) ::ng-deep .n-button {
        height: auto;
        min-height: max(calc(40em / 14), var(--n-touch-target, 0px));
        padding: calc(8em / 14) calc(12em / 14);
        border-radius: calc(8em / 14);
        font: 500 0.875rem/1.4286 ui-sans-serif, system-ui, -apple-system, 'Segoe UI',
          Roboto, 'Helvetica Neue', Arial, sans-serif;
        letter-spacing: normal;
      }

      :host(.n-login-button--claude) ::ng-deep .n-button--sm {
        font-size: 0.7rem;
      }

      :host(.n-login-button--claude) ::ng-deep .n-button--lg {
        font-size: 1.05rem;
      }

      :host(.n-login-button--claude) ::ng-deep .n-button--xl {
        font-size: 1.225rem;
      }

      @media (hover: hover) {
        :host(.n-login-button--claude) ::ng-deep .n-button:hover:not(:disabled) {
          background: var(--n-login-button-hover);
          box-shadow: none;
        }
      }

      :host(.n-login-button--claude) ::ng-deep .n-button:focus-visible:not(:disabled) {
        outline: 2px solid var(--n-button-color);
        outline-offset: 2px;
        box-shadow: 0 0 0 2px var(--n-button-background);
      }

      :host(.n-login-button--claude) ::ng-deep .n-button__content {
        gap: calc(10em / 14);
        padding-block: 0;
      }

      :host(.n-login-button--claude) .n-login-button__logo {
        width: calc(20em / 14);
        height: calc(20em / 14);
      }
    `,
  ],
})
export class NLoginButton {
  private readonly messages = injectNeuralMessages();

  /** Service that signs the user in. Sets the logo, the colors and the text. */
  readonly provider = input.required<NLoginProvider>();
  /**
   * Colors of the brand, or a surface that follows the theme. Claude has a
   * light button, and `neutral` uses its dark one in the dark theme.
   */
  readonly variant = input<NLoginButtonVariant>('brand');
  /** Button height and horizontal padding. */
  readonly size = input<NButtonSize>('md');
  /** Disables user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a spinner and ignores presses. The button keeps the focus. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Expands the button to the full container width. */
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /**
   * Shows only the logo. The text becomes the accessible name. Claude always
   * shows its text.
   */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** Accessible name. By default, the text of the button. */
  readonly ariaLabel = input<string | null>(null);

  protected readonly isClaude = computed(() => this.provider() === 'claude');
  protected readonly logoOnly = computed(
    () => this.iconOnly() && !this.isClaude(),
  );
  private readonly brand = computed(() => {
    const provider = this.provider();
    return provider === 'email' ? null : BRANDS[provider];
  });
  protected readonly colors = computed(() =>
    this.variant() === 'brand' ? this.brand() : null,
  );
  protected readonly logoColor = computed(() =>
    this.variant() === 'neutral' ? this.brand()?.logo : null,
  );
  protected readonly text = computed(() => {
    const brand = this.brand();
    return brand
      ? this.messages.continueWith(brand.name)
      : this.messages.continueWithEmail;
  });
}
