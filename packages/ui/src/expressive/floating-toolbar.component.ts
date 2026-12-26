import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
} from '@angular/core';

export type NFloatingToolbarOrientation = 'horizontal' | 'vertical';
export type NFloatingToolbarTone = 'surface' | 'vibrant';

/**
 * Material 3 Expressive-inspired pill floating toolbar for contextual actions.
 * Supports horizontal or vertical rails, frosted elevation, and vibrant tonal surface.
 */
@Component({
  selector: 'n-floating-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'toolbar',
    class: 'n-floating-toolbar-host',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-orientation]': 'orientation()',
    '[class.n-floating-toolbar-host--vertical]': 'orientation() === "vertical"',
    '[class.n-floating-toolbar-host--vibrant]': 'tone() === "vibrant"',
    '[class.n-floating-toolbar-host--sticky]': 'sticky()',
  },
  template: `<ng-content />`,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2, 8px);
        padding: 6px;
        border-radius: var(--n-radius-full, 9999px);
        background: color-mix(in srgb, var(--n-surface-2, #141426) 92%, transparent);
        border: 1px solid var(--n-border-2, rgba(255, 255, 255, 0.14));
        box-shadow: var(--n-elevation-4, 0 16px 40px rgba(0, 0, 0, 0.55));
        backdrop-filter: blur(16px);
        transition:
          transform var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          box-shadow var(--n-duration-base, 250ms) ease;
      }

      :host(.n-floating-toolbar-host--vertical) {
        flex-direction: column;
      }

      :host(.n-floating-toolbar-host--vibrant) {
        background: color-mix(
          in srgb,
          var(--n-color-primary, #4285f4) 18%,
          var(--n-surface-2, #141426)
        );
        border-color: color-mix(
          in srgb,
          var(--n-color-primary, #4285f4) 44%,
          transparent
        );
        box-shadow:
          var(--n-elevation-4, 0 16px 40px rgba(0, 0, 0, 0.55)),
          var(--n-glow-primary-sm, 0 0 18px rgba(66, 133, 244, 0.32));
      }

      :host(.n-floating-toolbar-host--sticky) {
        position: sticky;
        bottom: var(--n-space-4, 16px);
        z-index: var(--n-z-sticky, 200);
      }
    `,
  ],
})
export class NFloatingToolbar {
  /** Toolbar layout direction (`'horizontal'` or `'vertical'`). */
  readonly orientation = input<NFloatingToolbarOrientation>('horizontal');
  /** Visual surface treatment (`'surface'` neutral frosted or `'vibrant'` brand-tinted). */
  readonly tone = input<NFloatingToolbarTone>('surface');
  /** Applies sticky bottom positioning for floating overlay workflows. */
  readonly sticky = input(false, { transform: booleanAttribute });
  /** Accessible name describing the toolbar actions. */
  readonly ariaLabel = input<string | null>(null);
}
