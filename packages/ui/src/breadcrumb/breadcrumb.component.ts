import {
  booleanAttribute,
  Component,
  input,
  output,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NBreadcrumbItem } from './breadcrumb.types.js';

/** Trail of links from the root to the current page. */
@Component({
  selector: 'n-breadcrumb',
  standalone: true,
  imports: [NIcon],
  template: `
    <nav [attr.aria-label]="ariaLabel()">
      <ol class="n-breadcrumb">
        @for (item of items(); track $index; let isLast = $last) {
          <li class="n-breadcrumb__item">
            @if (!isLast) {
              @if (isNavigable(item)) {
                <a
                  [href]="item.url!"
                  class="n-breadcrumb__link"
                  [attr.aria-label]="accessibleName(item)"
                  [class.n-breadcrumb__link--disabled]="item.disabled"
                  (click)="onItemClick($event, item, $index)"
                >
                  @if (item.icon) {
                    <n-icon
                      [name]="resolveIcon(item.icon)"
                      [size]="isHomeIcon(item.icon) ? 'xs' : 'sm'"
                      style="width: 13px; height: 13px;"
                    />
                  }
                  @if (item.label) {
                    <span>{{ item.label }}</span>
                  }
                </a>
              } @else {
                <button
                  type="button"
                  class="n-breadcrumb__link"
                  [attr.aria-label]="accessibleName(item)"
                  [class.n-breadcrumb__link--disabled]="item.disabled"
                  [disabled]="item.disabled"
                  (click)="onItemClick($event, item, $index)"
                >
                  @if (item.icon) {
                    <n-icon
                      [name]="resolveIcon(item.icon)"
                      [size]="isHomeIcon(item.icon) ? 'xs' : 'sm'"
                      style="width: 13px; height: 13px;"
                    />
                  }
                  @if (item.label) {
                    <span>{{ item.label }}</span>
                  }
                </button>
              }

              <span class="n-breadcrumb__separator" aria-hidden="true">
                @switch (separator()) {
                  @case ('chevron') {
                    <n-icon name="chevron-right" size="xs" style="width: 11px; height: 11px;" />
                  }
                  @case ('slash') {
                    <n-icon name="slash" size="xs" style="width: 11px; height: 11px;" />
                  }
                  @case ('dot') {
                    <span class="n-breadcrumb__dot"></span>
                  }
                }
              </span>
            } @else {
              <span
                class="n-breadcrumb__current"
                [class.n-breadcrumb__current--gradient]="activeGradient()"
                aria-current="page"
              >
                @if (item.icon) {
                  <n-icon
                    [name]="resolveIcon(item.icon)"
                    [size]="isHomeIcon(item.icon) ? 'xs' : 'sm'"
                    style="width: 13px; height: 13px;"
                  />
                }
                @if (item.label) {
                  <span>{{ item.label }}</span>
                } @else {
                  <span class="n-breadcrumb__name">{{
                    accessibleName(item)
                  }}</span>
                }
              </span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-breadcrumb {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .n-breadcrumb__item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .n-breadcrumb__link {
        font-size: var(--n-font-size-13, 13px);
        color: var(--n-text-3, #8f8fbf);
        text-decoration: none;
        cursor: pointer;
        transition: color var(--n-transition-fast, 120ms);
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: var(--n-touch-target, auto);
      }

      button.n-breadcrumb__link {
        background: none;
        border: none;
        padding: 0;
        font: inherit;
        text-align: inherit;
      }

      @media (hover: hover) {
        .n-breadcrumb__link:hover:not(.n-breadcrumb__link--disabled) {
          color: var(--n-color-primary-bright, #4285f4);
        }
      }

      .n-breadcrumb__link--disabled {
        color: var(--n-text-4, #555577);
        cursor: not-allowed;
        pointer-events: none;
      }

      .n-breadcrumb__current {
        position: relative;
        font-size: var(--n-font-size-13, 13px);
        color: var(--n-text-1, #ffffff);
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      .n-breadcrumb__current--gradient {
        font-weight: 600;
        background: var(--n-progress-fill-primary);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
        color: transparent;
      }

      /* Names a current page that only shows an icon. */
      .n-breadcrumb__name {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .n-breadcrumb__separator {
        color: var(--n-text-4, #555577);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .n-breadcrumb__dot {
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: var(--n-text-4, #555577);
        display: inline-block;
      }

      @media (forced-colors: active) {
        .n-breadcrumb__dot {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NBreadcrumb {
  protected readonly t = injectNeuralMessages();
  /** Ordered trail segments with label, icon, url, and disabled flags. */
  readonly items = input.required<readonly NBreadcrumbItem[]>();
  /** Divider between breadcrumb segments. */
  readonly separator = input<'chevron' | 'slash' | 'dot'>('chevron');
  /** Applies a gradient to the text of the last item. */
  readonly activeGradient = input(false, { transform: booleanAttribute });
  /** Accessible name of the navigation. */
  readonly ariaLabel = input(this.t.breadcrumb);
  /** Emitted when an ancestor segment is clicked. */
  readonly itemClick = output<{ item: NBreadcrumbItem; index: number; event: Event }>();

  isNavigable(item: NBreadcrumbItem): boolean {
    if (item.disabled) {
      return false;
    }

    const url = item.url?.trim();
    if (!url) {
      return false;
    }

    return url !== '#' && url !== 'javascript:void(0)' && !url.startsWith('javascript:');
  }

  onItemClick(event: Event, item: NBreadcrumbItem, index: number): void {
    if (!this.isNavigable(item)) {
      event.preventDefault();
    }

    this.itemClick.emit({ item, index, event });
  }

  /** Names icon-only items; items with a label are named by their text. */
  protected accessibleName(item: NBreadcrumbItem): string | null {
    return item.ariaLabel ?? (item.label ? null : (item.icon ? this.resolveIcon(item.icon) : null));
  }

  resolveIcon(icon: string): string {
    return icon === 'house' ? 'home' : icon;
  }

  isHomeIcon(icon: string): boolean {
    return icon === 'house' || icon === 'home';
  }
}
