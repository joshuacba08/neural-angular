import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  type ConnectedPosition,
} from '@angular/cdk/overlay';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { NRippleDirective } from '../ripple/ripple.directive.js';
import {
  focusMenuItem,
  handleMenuKeydown,
  restoreMenuFocus,
} from '../menu/menu-keyboard.js';
import { provideHostDirection } from '../overlay/direction.js';

export interface NSplitButtonItem {
  label: string;
  icon?: string;
  iconColor?: string;
  /** Shows a line instead of an action. */
  separator?: boolean;
  /** Shows the action but does not let the user press it. */
  disabled?: boolean;
  command?: (event?: Event) => void;
}

/** Main action plus a menu of related actions. */
@Component({
  selector: 'n-split-button',
  standalone: true,
  imports: [NIcon, NRippleDirective, CdkConnectedOverlay, CdkOverlayOrigin],
  providers: [provideHostDirection()],
  template: `
    <div class="nn-split-wrap" cdkOverlayOrigin #origin="cdkOverlayOrigin">
      <button
        type="button"
        nRipple
        [class]="btnClass + ' nn-split-main'"
        [disabled]="disabled()"
        (click)="onMainClick($event)"
      >
        @if (icon()) {
          <n-icon
            [name]="icon()!"
            size="sm"
            class="nn-split-icon"
            [strokeWidth]="2"
          />
        }
        <span>{{ label() }}</span>
      </button>

      <button
        type="button"
        nRipple
        [class]="btnClass + ' nn-split-caret'"
        [disabled]="disabled() || !hasActions()"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-haspopup]="'menu'"
        [attr.aria-label]="menuLabel()"
        #caret
        (click)="toggleMenu($event)"
        (keydown.arrowDown)="openFromKeyboard($event, 'first')"
        (keydown.arrowUp)="openFromKeyboard($event, 'last')"
      >
        <n-icon
          name="chevron-down"
          class="nn-split-caret-icon"
          [strokeWidth]="2.5"
        />
      </button>

      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="isOpen()"
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayHasBackdrop]="true"
        [cdkConnectedOverlayBackdropClass]="'n-overlay-transparent-backdrop'"
        [cdkConnectedOverlayPositions]="overlayPositions"
        [cdkConnectedOverlayPanelClass]="'n-split-button-overlay-panel'"
        (backdropClick)="closeMenu()"
        (detach)="closeMenu()"
        (overlayKeydown)="onOverlayKeydown($event)"
      >
        @if (model().length > 0) {
          <div
            #menu
            class="nn-split-menu"
            role="menu"
            [attr.aria-label]="menuLabel()"
            (keydown)="onMenuKeydown($event)"
          >
            @for (item of model(); track $index) {
              @if (item.separator) {
                <div class="nn-split-sep" role="separator"></div>
              } @else {
                <button
                  type="button"
                  class="nn-split-mi"
                  role="menuitem"
                  tabindex="-1"
                  [disabled]="item.disabled"
                  (click)="onItemClick(item, $event)"
                >
                  @if (item.icon) {
                    <n-icon
                      [name]="item.icon"
                      size="sm"
                      class="nn-split-mi-ico"
                      [strokeWidth]="2"
                      [style.color]="item.iconColor ?? null"
                    />
                  }
                  <span>{{ item.label }}</span>
                </button>
              }
            }
          </div>
        }
      </ng-template>
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        box-sizing: border-box;
      }

      .nn-split-wrap {
        position: relative;
        display: inline-flex;
        box-sizing: border-box;
      }

      .nn-btn {
        height: 40px;
        padding: 0 16px;
        font-family: var(--n-font-body);
        font-size: 13px;
        font-weight: 500;
        line-height: normal;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        border: none;
        transition: all 200ms;
        box-sizing: border-box;
        min-height: var(--n-touch-target, auto);
      }

      .nn-btn:focus-visible {
        position: relative;
        z-index: 1;
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .nn-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .nn-btn-f {
        background: var(--n-surface-3);
        border: 1px solid var(--n-border-2);
        color: var(--n-text-2);
      }

      @media (hover: hover) {
        .nn-btn-f:hover:not(:disabled) {
          background: var(--n-surface-4);
          color: var(--n-text-1);
        }
      }

      .nn-btn-gm {
        background: var(--n-gradient-primary-secondary, linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%));
        color: #fff;
        box-shadow: 0 4px 14px color-mix(in srgb, var(--n-color-primary) 40%, transparent);
      }

      @media (hover: hover) {
        .nn-btn-gm:hover:not(:disabled) {
          opacity: 0.95;
        }
      }

      .nn-split-main {
        border-radius: var(--n-radius-full) !important;
        border-start-end-radius: 0 !important;
        border-end-end-radius: 0 !important;
        border-inline-end: 1px solid rgb(var(--n-ink) / 0.18) !important;
      }

      .nn-split-caret {
        height: 40px;
        width: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--n-radius-full) !important;
        border-start-start-radius: 0 !important;
        border-end-start-radius: 0 !important;
        cursor: pointer;
        flex-shrink: 0;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .nn-split-icon,
      .nn-split-caret-icon,
      .nn-split-mi-ico {
        width: 14px !important;
        height: 14px !important;
        min-width: 14px;
        min-height: 14px;
        flex-shrink: 0;
      }

      .nn-split-caret-icon {
        opacity: 0.95;
      }

      .nn-split-menu {
        box-sizing: border-box;
        min-width: 200px;
        max-height: calc(100vh - 48px);
        overflow-y: auto;
        overscroll-behavior: contain;
        border-radius: var(--n-radius-md);
        padding: 4px;
        border: 1px solid transparent;
        background:
          linear-gradient(var(--n-surface-3), var(--n-surface-3)) padding-box,
          var(--n-gradient-border-subtle, var(--n-gradient-border)) border-box;
        box-shadow: var(--n-elevation-3, 0 8px 24px rgba(0, 0, 0, 0.62));
        display: flex;
        flex-direction: column;
      }

      .nn-split-mi {
        display: flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        padding: 8px 10px;
        border: 0;
        border-radius: 7px;
        background: transparent;
        font: inherit;
        font-size: 12.5px;
        color: var(--n-text-2);
        text-align: start;
        cursor: pointer;
        transition: background 120ms;
        min-height: var(--n-touch-target, auto);
      }

      .nn-split-mi:focus-visible {
        background: rgb(var(--n-ink) / 0.05);
        color: var(--n-text-1);
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: -2px;
      }

      .nn-split-mi:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      @media (hover: hover) {
        .nn-split-mi:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.05);
          color: var(--n-text-1);
        }
      }

      .nn-split-mi-ico {
        flex-shrink: 0;
      }

      .nn-split-sep {
        height: 1px;
        background: var(--n-border-0);
        margin: 3px 0;
      }
    `,
  ],
})
export class NSplitButton {
  protected readonly t = injectNeuralMessages();
  readonly overlayPositions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 6,
    },
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 6,
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -6,
    },
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'bottom',
      offsetY: -6,
    },
  ];

  /** Primary action button label. */
  readonly label = input.required<string>();
  /** Icon name of the main action. */
  readonly icon = input<string | undefined>(undefined);
  /** Actions of the menu. */
  readonly model = input<readonly NSplitButtonItem[]>([]);
  /** Emphasis of both buttons. */
  readonly variant = input<'primary' | 'neutral'>('neutral');
  /** Disables both buttons. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Accessible name of the button that opens the menu. */
  readonly menuLabel = input(this.t.moreActions);

  /** Emitted when the main action is pressed. */
  readonly click = output<Event>();
  /** Emitted with the menu item that the user activates. */
  readonly menuClick = output<NSplitButtonItem>();

  readonly isOpen = signal(false);
  protected readonly hasActions = computed(() =>
    this.model().some((item) => !item.separator),
  );

  private readonly injector = inject(Injector);
  private readonly caret =
    viewChild.required<ElementRef<HTMLElement>>('caret');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');

  get btnClass(): string {
    return this.variant() === 'primary' ? 'nn-btn nn-btn-gm' : 'nn-btn nn-btn-f';
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    if (this.isOpen()) {
      this.closeMenu();
    } else {
      this.open('first');
    }
  }

  protected openFromKeyboard(event: Event, position: 'first' | 'last'): void {
    event.preventDefault();
    this.open(position);
  }

  private open(position: 'first' | 'last'): void {
    this.isOpen.set(true);
    afterNextRender(() => focusMenuItem(this.menu()?.nativeElement, position), {
      injector: this.injector,
    });
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    if (!handleMenuKeydown(event, this.injector) && event.key === 'Escape') {
      // Close before CDK detaches the overlay, while focus can still be restored.
      event.preventDefault();
      event.stopPropagation();
      this.closeMenu();
    }
  }

  protected onOverlayKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      this.closeMenu();
    }
  }

  closeMenu(): void {
    const menu = this.menu()?.nativeElement;
    if (menu) {
      restoreMenuFocus(menu, this.caret().nativeElement);
    }
    this.isOpen.set(false);
  }

  onMainClick(event: Event): void {
    // The host would also receive the native click and run `(click)` twice.
    event.stopPropagation();
    this.closeMenu();
    this.click.emit(event);
  }

  onItemClick(item: NSplitButtonItem, event: Event): void {
    event.stopPropagation();
    this.closeMenu();
    item.command?.(event);
    this.menuClick.emit(item);
  }
}
