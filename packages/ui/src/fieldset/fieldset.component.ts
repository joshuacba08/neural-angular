import {
  booleanAttribute,
  Component,
  input,
  model,
  output,
} from '@angular/core';

import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';

let nextFieldsetId = 0;

/** Groups related controls under a legend and can collapse. */
@Component({
  selector: 'n-fieldset',
  standalone: true,
  imports: [NIcon],
  template: `
    <fieldset
      class="n-fieldset"
      [class.n-fieldset--toggleable]="toggleable()"
      [class.n-fieldset--collapsed]="collapsed()"
    >
      <legend class="n-fieldset__legend">
        @if (toggleable()) {
          <button
            type="button"
            class="n-fieldset__toggle"
            [attr.aria-expanded]="!collapsed()"
            [attr.aria-controls]="contentId"
            (click)="toggle()"
          >
            <span class="n-fieldset__chevron" aria-hidden="true">
              <n-icon name="chevron-down" size="xs" />
            </span>
            @if (icon()) {
              <n-icon [name]="icon()!" size="xs" />
            }
            @if (legend()) {
              <span>{{ legend() }}</span>
            }
            <ng-content select="[nFieldsetLegend]" />
          </button>
        } @else {
          <span class="n-fieldset__legend-static">
            @if (icon()) {
              <n-icon [name]="icon()!" size="xs" />
            }
            @if (legend()) {
              <span>{{ legend() }}</span>
            }
            <ng-content select="[nFieldsetLegend]" />
          </span>
        }
      </legend>

      <div
        class="n-fieldset__collapsible"
        [id]="contentId"
        [attr.inert]="collapsed() ? '' : null"
        [attr.aria-hidden]="collapsed() ? 'true' : null"
      >
        <div class="n-fieldset__inner">
          <div class="n-fieldset__content">
            <ng-content />
          </div>
        </div>
      </div>
    </fieldset>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-fieldset {
        min-width: 0;
        margin: 0;
        padding: 0 var(--n-space-5) calc(var(--n-space-5) - 6px);
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
        color: var(--n-text-1);
        transition:
          border-color var(--n-transition-fast),
          padding-bottom var(--n-transition-base);
      }

      .n-fieldset--collapsed {
        padding-bottom: var(--n-space-3);
      }

      .n-fieldset__legend {
        padding: 0;
        margin-inline-start: calc(var(--n-space-1) * -1);
      }

      .n-fieldset__legend-static,
      .n-fieldset__toggle {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
        padding: 6px 12px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: var(--n-surface-2);
        color: var(--n-text-1);
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.2;
      }

      .n-fieldset__toggle {
        cursor: pointer;
        transition:
          background-color var(--n-transition-fast),
          border-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-height: var(--n-touch-target, auto);
      }

      .n-fieldset__toggle:focus-visible {
        border-color: var(--n-color-primary);
        background: color-mix(in srgb, var(--n-color-primary) 12%, var(--n-surface-2));
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-fieldset__toggle:hover {
          border-color: var(--n-color-primary);
          background: color-mix(in srgb, var(--n-color-primary) 12%, var(--n-surface-2));
        }
      }

      .n-fieldset__chevron {
        display: inline-flex;
        transition: transform var(--n-transition-base);
      }

      .n-fieldset--collapsed .n-fieldset__chevron {
        transform: rotate(calc(-90deg * var(--n-dir, 1)));
      }

      .n-fieldset__collapsible {
        display: grid;
        grid-template-rows: 1fr;
        opacity: 1;
        transition:
          grid-template-rows var(--n-transition-base),
          opacity var(--n-transition-fast);
      }

      .n-fieldset--collapsed .n-fieldset__collapsible {
        grid-template-rows: 0fr;
        opacity: 0;
      }

      /* The margin leaves room for the focus ring of the fields. */
      .n-fieldset__inner {
        min-width: 0;
        margin: 0 -6px;
        overflow: hidden;
      }

      .n-fieldset__content {
        padding: var(--n-space-4) 6px 6px;
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        line-height: 1.6;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-fieldset,
        .n-fieldset__chevron,
        .n-fieldset__collapsible {
          transition-duration: 0.01ms !important;
        }
      }
    `,
  ],
})
export class NFieldset {
  /** Text caption rendered inside the native <legend> pill. */
  readonly legend = input<string | undefined>(undefined);
  /** Optional Lucide icon displayed next to the legend. */
  readonly icon = input<NIconName | undefined>(undefined);
  /** Turns the legend into an accessible collapse/expand button. */
  readonly toggleable = input(false, { transform: booleanAttribute });
  /** Two-way bound collapsed state. */
  readonly collapsed = model(false);

  /** Emits the new collapsed boolean on toggle. */
  readonly afterToggle = output<boolean>();

  readonly contentId = `n-fieldset-content-${++nextFieldsetId}`;

  toggle(): void {
    if (!this.toggleable()) {
      return;
    }
    const next = !this.collapsed();
    this.collapsed.set(next);
    this.afterToggle.emit(next);
  }
}
