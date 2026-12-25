import { booleanAttribute, Component, computed, input } from '@angular/core';

import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';
import type { NTagSeverity } from './tag.types.js';

/** Colored label for a category or state. */
@Component({
  selector: 'n-tag',
  standalone: true,
  imports: [NIcon],
  template: `
    <span
      class="n-tag"
      [class.n-tag--primary]="normalizedSeverity() === 'primary'"
      [class.n-tag--success]="normalizedSeverity() === 'success'"
      [class.n-tag--info]="normalizedSeverity() === 'info'"
      [class.n-tag--warn]="normalizedSeverity() === 'warn'"
      [class.n-tag--danger]="normalizedSeverity() === 'danger'"
      [class.n-tag--secondary]="normalizedSeverity() === 'secondary'"
      [class.n-tag--contrast]="normalizedSeverity() === 'contrast'"
      [class.n-tag--rounded]="rounded()"
    >
      @if (icon()) {
        <n-icon [name]="icon()!" size="xs" />
      }
      <span class="n-tag__label">
        @if (value()) {
          {{ value() }}
        } @else {
          <ng-content />
        }
      </span>
    </span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        max-width: 100%;
      }

      .n-tag {
        box-sizing: border-box;
        display: inline-flex;
        max-width: 100%;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border: 1px solid color-mix(in srgb, var(--n-color-primary) 28%, transparent);
        border-radius: var(--n-radius-sm);
        background: color-mix(in srgb, var(--n-color-primary) 13%, transparent);
        color: var(--n-color-primary-bright);
        font-family: var(--n-font-body);
        font-size: 11.5px;
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.2;
        white-space: nowrap;
      }

      .n-tag__label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .n-tag--rounded {
        border-radius: var(--n-radius-full);
        padding: 4px 11px;
      }

      .n-tag--success {
        border-color: color-mix(in srgb, var(--n-color-success) 32%, transparent);
        background: color-mix(in srgb, var(--n-color-success) 13%, transparent);
        color: var(--n-color-success);
      }

      .n-tag--info {
        border-color: color-mix(in srgb, var(--n-color-info) 32%, transparent);
        background: color-mix(in srgb, var(--n-color-info) 13%, transparent);
        color: var(--n-color-primary-light);
      }

      .n-tag--warn {
        border-color: color-mix(in srgb, var(--n-color-warning) 34%, transparent);
        background: color-mix(in srgb, var(--n-color-warning) 13%, transparent);
        color: var(--n-color-warning);
      }

      .n-tag--danger {
        border-color: color-mix(in srgb, var(--n-color-danger) 34%, transparent);
        background: color-mix(in srgb, var(--n-color-danger) 13%, transparent);
        color: var(--n-color-danger);
      }

      .n-tag--secondary {
        border-color: var(--n-border-1);
        background: var(--n-surface-2);
        color: var(--n-text-2);
      }

      .n-tag--contrast {
        border-color: var(--n-contrast-border, #e4e7f0);
        background: var(--n-contrast-bg, #f4f5f8);
        color: var(--n-contrast-fg, #0b0c12);
      }
    `,
  ],
})
export class NTag {
  /** Text content (falls back to projected ng-content when omitted). */
  readonly value = input<string | undefined>(undefined);
  /** Semantic palette tint. */
  readonly severity = input<NTagSeverity>('primary');
  /** Optional leading Lucide icon. */
  readonly icon = input<NIconName | undefined>(undefined);
  /** Applies full pill border radius. */
  readonly rounded = input(false, { transform: booleanAttribute });

  readonly normalizedSeverity = computed(() =>
    this.severity() === 'warning' ? 'warn' : this.severity(),
  );
}
