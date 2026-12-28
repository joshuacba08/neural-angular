import {
  booleanAttribute,
  Component,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';
import type { NPanelVariant } from './panel.types.js';

let nextPanelId = 0;

/** Titled container that can collapse. */
@Component({
  selector: 'n-panel',
  standalone: true,
  imports: [NIcon],
  template: `
    <section
      class="n-panel"
      [class.n-panel--outlined]="variant() === 'outlined'"
      [class.n-panel--elevated]="variant() === 'elevated'"
      [class.n-panel--collapsed]="collapsed()"
    >
      <header class="n-panel__header">
        <div class="n-panel__heading">
          @if (icon()) {
            <span class="n-panel__icon" aria-hidden="true">
              <n-icon [name]="icon()!" size="sm" />
            </span>
          }
          <div class="n-panel__titles" [id]="titlesId">
            <ng-content select="[nPanelHeader]" />
            @if (header()) {
              <div
                class="n-panel__title"
                role="heading"
                [id]="titleId"
                [attr.aria-level]="headingLevel()"
              >
                {{ header() }}
              </div>
            }
            @if (subheader()) {
              <p class="n-panel__subheader">{{ subheader() }}</p>
            }
          </div>
        </div>

        <div class="n-panel__actions">
          <ng-content select="[nPanelIcons]" />
          @if (toggleable()) {
            <button
              type="button"
              class="n-panel__toggle"
              [id]="toggleId"
              [attr.aria-labelledby]="toggleId + ' ' + (header() ? titleId : titlesId)"
              [attr.aria-expanded]="!collapsed()"
              [attr.aria-controls]="contentId"
              [attr.aria-label]="collapsed() ? t.expandPanel : t.collapsePanel"
              (click)="toggle()"
            >
              <span class="n-panel__chevron" aria-hidden="true">
                <n-icon name="chevron-down" size="sm" />
              </span>
            </button>
          }
        </div>
      </header>

      <div
        class="n-panel__collapsible"
        [id]="contentId"
        [attr.inert]="collapsed() ? '' : null"
        [attr.aria-hidden]="collapsed() ? 'true' : null"
      >
        <div class="n-panel__inner">
          <div class="n-panel__content">
            <ng-content />
          </div>
          <div class="n-panel__footer">
            <ng-content select="[nPanelFooter]" />
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-panel {
        overflow: hidden;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
        color: var(--n-text-1);
      }

      .n-panel--outlined {
        background: transparent;
        border-color: var(--n-border-2);
      }

      .n-panel--elevated {
        background: var(--n-surface-2);
        box-shadow: var(--n-elevation-3);
      }

      .n-panel__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--n-space-3);
        padding: 14px 18px;
        border-bottom: 1px solid var(--n-border-1);
        background: color-mix(in srgb, var(--n-surface-2) 65%, transparent);
        transition: border-color var(--n-transition-fast);
      }

      .n-panel--collapsed .n-panel__header {
        border-bottom-color: transparent;
      }

      .n-panel__heading {
        display: flex;
        align-items: center;
        gap: var(--n-space-3);
        min-width: 0;
      }

      .n-panel__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border-radius: var(--n-radius-md);
        background: var(--n-color-primary-alpha-10);
        color: var(--n-color-primary-bright);
        flex: 0 0 auto;
      }

      .n-panel__titles {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .n-panel__title {
        margin: 0;
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-15);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.3;
      }

      .n-panel__subheader {
        margin: 2px 0 0;
        color: var(--n-text-3);
        font-size: var(--n-font-size-12);
        line-height: 1.4;
      }

      .n-panel__actions {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
        flex: 0 0 auto;
      }

      .n-panel__toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
        transition:
          border-color var(--n-transition-fast),
          color var(--n-transition-fast),
          background-color var(--n-transition-fast);
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-panel__toggle:focus-visible {
        border-color: var(--n-border-2);
        color: var(--n-text-1);
        background: rgb(var(--n-ink) / 0.04);
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-panel__toggle:hover {
          border-color: var(--n-border-2);
          color: var(--n-text-1);
          background: rgb(var(--n-ink) / 0.04);
        }
      }

      .n-panel__chevron {
        display: inline-flex;
        transition: transform var(--n-transition-base);
      }

      .n-panel--collapsed .n-panel__chevron {
        transform: rotate(calc(-90deg * var(--n-dir, 1)));
      }

      .n-panel__collapsible {
        display: grid;
        grid-template-rows: 1fr;
        opacity: 1;
        transition:
          grid-template-rows var(--n-transition-base),
          opacity var(--n-transition-fast);
      }

      .n-panel--collapsed .n-panel__collapsible {
        grid-template-rows: 0fr;
        opacity: 0;
      }

      .n-panel__inner {
        overflow: hidden;
      }

      .n-panel__content {
        padding: 16px 18px;
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        line-height: 1.65;
      }

      .n-panel__footer:empty {
        display: none;
      }

      .n-panel__footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--n-space-3);
        padding: 12px 18px;
        border-top: 1px solid var(--n-border-1);
        background: color-mix(in srgb, var(--n-surface-2) 45%, transparent);
        color: var(--n-text-3);
        font-size: var(--n-font-size-12);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-panel__chevron,
        .n-panel__collapsible {
          transition-duration: 0.01ms !important;
        }
      }
    `,
  ],
})
export class NPanel {
  protected readonly t = injectNeuralMessages();
  /** Title of the panel. */
  readonly header = input<string | undefined>(undefined);
  /** Level of the title in the page, from 1 to 6. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  /** Text below the title. */
  readonly subheader = input<string | undefined>(undefined);
  /** Optional leading Lucide icon rendered in a tinted badge. */
  readonly icon = input<NIconName | undefined>(undefined);
  /** Surface elevation and border emphasis. */
  readonly variant = input<NPanelVariant>('default');
  /** Renders a header chevron button to smoothly collapse the panel. */
  readonly toggleable = input(false, { transform: booleanAttribute });
  /** Two-way bound collapsed state. */
  readonly collapsed = model(false);

  /** Emits the updated collapsed boolean. */
  readonly afterToggle = output<boolean>();

  readonly contentId = `n-panel-content-${++nextPanelId}`;
  protected readonly titleId = `${this.contentId}-title`;
  protected readonly titlesId = `${this.contentId}-titles`;
  protected readonly toggleId = `${this.contentId}-toggle`;

  toggle(): void {
    if (!this.toggleable()) {
      return;
    }
    const next = !this.collapsed();
    this.collapsed.set(next);
    this.afterToggle.emit(next);
  }
}
