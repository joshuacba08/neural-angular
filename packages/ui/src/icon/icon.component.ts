import {
  booleanAttribute,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import type { NIconName, NIconSize } from './icon.types.js';

const ICON_SIZE_VARS: Record<NIconSize, string> = {
  xs: 'var(--n-icon-size-xs)',
  sm: 'var(--n-icon-size-sm)',
  md: 'var(--n-icon-size-md)',
  lg: 'var(--n-icon-size-lg)',
  xl: 'var(--n-icon-size-xl)',
};

/** Arrows and chevrons that point back or forward in the text. */
const READING_ARROW = /^(arrow|chevron|chevrons)-(left|right)$/;

/** Icon from the Lucide set registered with Neural. */
@Component({
  selector: 'n-icon',
  standalone: true,
  imports: [LucideDynamicIcon],
  host: {
    '[attr.data-icon-name]': 'name() || null',
    '[attr.data-icon-size]': 'size()',
    '[attr.data-icon-spin]': 'spin() ? "true" : null',
    '[attr.data-icon-flip]': 'flips() ? "rtl" : null',
    '[style.--n-icon-current-size]': 'iconDimension()',
  },
  template: `
    @if (name()) {
      <svg
        class="n-icon"
        [lucideIcon]="name()"
        [attr.focusable]="'false'"
        [attr.aria-hidden]="decorative() ? 'true' : null"
        [attr.role]="decorative() ? null : 'img'"
        [attr.aria-label]="decorative() ? null : resolvedLabel()"
        [attr.title]="decorative() ? null : resolvedLabel()"
        [attr.stroke-width]="strokeWidth()"
      />
    } @else {
      <span
        class="n-icon n-icon--custom"
        [attr.aria-hidden]="decorative() ? 'true' : null"
        [attr.role]="decorative() ? null : 'img'"
        [attr.aria-label]="decorative() ? null : resolvedLabel()"
        [attr.title]="decorative() ? null : resolvedLabel()"
      >
        <ng-content />
      </span>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        justify-content: center;
        width: var(--n-icon-current-size);
        height: var(--n-icon-current-size);
        min-width: var(--n-icon-current-size);
        color: currentColor;
        line-height: 0;
        transition:
          color var(--n-transition-fast),
          opacity var(--n-transition-fast),
          transform var(--n-transition-fast);
        vertical-align: -0.125em;
      }

      .n-icon {
        display: block;
        width: 100%;
        height: 100%;
        color: currentColor;
        overflow: visible;
        pointer-events: none;
        stroke: currentColor;
      }

      :host([data-icon-flip='rtl']) .n-icon {
        transform: scaleX(var(--n-dir, 1));
      }

      .n-icon--custom {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      :host([data-icon-spin='true']) .n-icon {
        animation: n-icon-spin 1s linear infinite;
      }

      @keyframes n-icon-spin {
        from {
          transform: rotate(0deg);
        }
        to {
          transform: rotate(360deg);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        :host([data-icon-spin='true']) .n-icon {
          animation-duration: 3s;
        }
      }
    `,
  ],
})
export class NIcon {
  /** Registered Lucide icon name available through the Neural provider. */
  readonly name = input<NIconName | ''>('');
  /** Applies one of the shared icon size tokens. */
  readonly size = input<NIconSize>('md');
  /**
   * Accessible label used when decorative is false. Falls back to the icon
   * name.
   */
  readonly label = input<string | undefined>(undefined);
  /** Hides the icon from assistive technologies when it is purely visual. */
  readonly decorative = input(true, { transform: booleanAttribute });
  /** Adjusts the Lucide stroke weight while preserving the same glyph. */
  readonly strokeWidth = input(2, { transform: numberAttribute });
  /** Continuously rotates the icon (useful for loaders such as `loader-circle`). */
  readonly spin = input(false, { transform: booleanAttribute });

  /**
   * Turns the icon around where the text reads from right to left. Without a
   * value, only the arrows and chevrons to the left or to the right turn.
   */
  readonly flipRtl = input<boolean | undefined, unknown>(undefined, {
    transform: (value) =>
      value === undefined ? undefined : booleanAttribute(value),
  });

  protected readonly flips = computed(
    () => this.flipRtl() ?? READING_ARROW.test(this.name()),
  );

  readonly iconDimension = computed(() => ICON_SIZE_VARS[this.size()]);

  readonly resolvedLabel = computed(() => {
    const explicit = this.label()?.trim();

    if (explicit) {
      return explicit;
    }

    const iconName = this.name().trim();

    if (!iconName) {
      return undefined;
    }

    return iconName
      .split(/[-_]+/g)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() + part.slice(1))
      .join(' ');
  });
}
