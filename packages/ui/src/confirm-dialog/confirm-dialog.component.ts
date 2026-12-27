import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NButton } from '../button/button.component.js';
import type { NButtonVariant } from '../button/button.types.js';
import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';
import {
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_BASE_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import { focusPanelOnOpen, startFocusIn } from '../overlay/panel-focus.js';
import { resolveDialogPositionStrategy } from '../dialog/dialog-position.js';
import { directionOf } from '../overlay/direction.js';
import { NConfirmationService } from './confirmation.service.js';
import type {
  NConfirmation,
  NConfirmationFocus,
  NConfirmationRejectReason,
  NConfirmationSeverity,
  NConfirmDialogPosition,
} from './confirmation.types.js';

let nextConfirmDialogId = 0;

/**
 * Modal that asks the user to confirm an action, opened with
 * `NConfirmationService` or `[(visible)]`.
 */
@Component({
  selector: 'n-confirm-dialog',
  standalone: true,
  imports: [CdkTrapFocus, NButton, NIcon],
  template: `
    <ng-template #portalTemplate>
      <section
        #surface
        class="n-confirm-dialog"
        [class.n-confirm-dialog--info]="resolvedSeverity() === 'info'"
        [class.n-confirm-dialog--warning]="resolvedSeverity() === 'warning'"
        [class.n-confirm-dialog--danger]="resolvedSeverity() === 'danger'"
        [class.n-confirm-dialog--success]="resolvedSeverity() === 'success'"
        role="alertdialog"
        tabindex="-1"
        aria-modal="true"
        [attr.aria-labelledby]="resolvedHeader() ? titleId : null"
        [attr.aria-describedby]="resolvedMessage() ? messageId : null"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
      >
        <header class="n-confirm-dialog__header">
          <div class="n-confirm-dialog__title-row">
            @if (resolvedIcon()) {
              <span class="n-confirm-dialog__badge" aria-hidden="true">
                <n-icon [name]="resolvedIcon()" size="sm" />
              </span>
            }
            @if (resolvedHeader()) {
              <h2 [id]="titleId" class="n-confirm-dialog__title">
                {{ resolvedHeader() }}
              </h2>
            }
          </div>

          @if (closable()) {
            <button
              type="button"
              class="n-confirm-dialog__close"
              [attr.aria-label]="t.closeConfirmation"
              (click)="reject('dismiss')"
            >
              <n-icon name="x" size="sm" />
            </button>
          }
        </header>

        <div
          class="n-confirm-dialog__body"
          [attr.cdkFocusInitial]="resolvedFocus() === 'none' ? '' : null"
          [attr.tabindex]="resolvedFocus() === 'none' ? -1 : null"
        >
          @if (resolvedMessage()) {
            <p [id]="messageId" class="n-confirm-dialog__message">
              {{ resolvedMessage() }}
            </p>
          }
          <ng-content />
        </div>

        @if (resolvedRejectVisible() || resolvedAcceptVisible()) {
          <footer class="n-confirm-dialog__footer">
            @if (resolvedRejectVisible()) {
              <n-button
                #rejectButton
                [variant]="resolvedRejectVariant()"
                size="sm"
                (click)="reject('reject')"
              >
                {{ resolvedRejectLabel() }}
              </n-button>
            }
            @if (resolvedAcceptVisible()) {
              <n-button
                #acceptButton
                [variant]="resolvedAcceptVariant()"
                size="sm"
                (click)="accept()"
              >
                {{ resolvedAcceptLabel() }}
              </n-button>
            }
          </footer>
        }
      </section>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .n-confirm-dialog {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: min(calc(100vw - 32px), 440px);
        max-height: calc(
          100dvh - 32px - var(--n-safe-top) - var(--n-safe-bottom)
        );
        overflow: hidden;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-2xl);
        background: var(--n-overlay-panel-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
      }

      .n-confirm-dialog:focus,
      .n-confirm-dialog__body:focus {
        outline: none;
      }

      .n-confirm-dialog__header {
        display: grid;
        flex: none;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: var(--n-space-3);
        padding: var(--n-space-5) var(--n-space-5) var(--n-space-3);
      }

      .n-confirm-dialog__title-row {
        display: flex;
        align-items: center;
        gap: var(--n-space-3);
        min-width: 0;
      }

      .n-confirm-dialog__badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        flex: 0 0 auto;
        border-radius: var(--n-radius-full);
        border: 1px solid var(--n-border-1);
        background: var(--n-color-primary-alpha-10);
        color: var(--n-color-primary-bright);
      }

      .n-confirm-dialog--warning .n-confirm-dialog__badge {
        background: var(--n-color-warning-alpha-10);
        border-color: color-mix(in srgb, var(--n-color-warning) 35%, transparent);
        color: var(--n-color-warning);
      }

      .n-confirm-dialog--danger .n-confirm-dialog__badge {
        background: var(--n-color-danger-alpha-10);
        border-color: color-mix(in srgb, var(--n-color-danger) 35%, transparent);
        color: var(--n-color-danger);
      }

      .n-confirm-dialog--success .n-confirm-dialog__badge {
        background: var(--n-color-success-alpha-10);
        border-color: color-mix(in srgb, var(--n-color-success) 35%, transparent);
        color: var(--n-color-success);
      }

      .n-confirm-dialog__title {
        margin: 0;
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-18);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.3;
        overflow-wrap: anywhere;
      }

      .n-confirm-dialog__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
        transition:
          border-color var(--n-transition-fast),
          color var(--n-transition-fast);
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-confirm-dialog__close:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-confirm-dialog__close:hover {
          border-color: var(--n-border-2);
          color: var(--n-text-1);
        }
      }

      .n-confirm-dialog__body {
        min-height: 0;
        overflow: auto;
        overflow-wrap: anywhere;
        padding: 0 var(--n-space-5) var(--n-space-5);
      }

      .n-confirm-dialog__message {
        margin: 0;
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        line-height: 1.6;
      }

      .n-confirm-dialog__footer {
        display: flex;
        flex: none;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: var(--n-space-2);
        padding: var(--n-space-4) var(--n-space-5);
        border-top: 1px solid var(--n-border-1);
        background: color-mix(in srgb, var(--n-surface-1) 60%, transparent);
      }
    `,
  ],
})
export class NConfirmDialog implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Optional two-way declarative open state. */
  readonly visible = model(false);
  /** Matches targeted confirmation requests from NConfirmationService. */
  readonly key = input<string | undefined>(undefined);
  /** Title of the dialog, unless the confirmation request sets one. */
  readonly header = input(this.t.confirmAction);
  /** Question or warning, unless the confirmation request sets one. */
  readonly message = input<string | undefined>(undefined);
  /** Icon name. Defaults to the icon of the severity. */
  readonly icon = input<NIconName | undefined>(undefined);
  /** Controls badge icon tone and default accept button variant. */
  readonly severity = input<NConfirmationSeverity>('info');
  /** CDK global viewport anchor position. */
  readonly position = input<NConfirmDialogPosition>('center');
  /** Text of the confirm button. */
  readonly acceptLabel = input(this.t.confirm);
  /** Text of the reject button. */
  readonly rejectLabel = input(this.t.cancel);
  /** Shows the confirm button. */
  readonly acceptVisible = input(true, { transform: booleanAttribute });
  /** Shows the reject button. */
  readonly rejectVisible = input(true, { transform: booleanAttribute });
  /** Style of the confirm button. Depends on the severity when not set. */
  readonly acceptButtonVariant = input<NButtonVariant | undefined>(undefined);
  /** Style of the reject button. */
  readonly rejectButtonVariant = input<NButtonVariant>('secondary');
  /**
   * Button that has the focus when the dialog opens. With `none` the focus
   * goes to the text.
   */
  readonly defaultFocus = input<NConfirmationFocus>('reject');
  /** Shows a close button, which rejects the request. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Lets a click outside the dialog reject the request. */
  readonly dismissableMask = input(true, { transform: booleanAttribute });
  /** Lets the Escape key reject the request. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted when the user confirms. */
  readonly accepted = output<void>();
  /** Emitted when the user rejects, with the way they did it. */
  readonly rejected = output<NConfirmationRejectReason>();
  /** Emitted after the dialog closes. */
  readonly hide = output<void>();

  private readonly portalTemplate = viewChild<TemplateRef<unknown>>('portalTemplate');
  private readonly trapFocus = viewChild(CdkTrapFocus);
  private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
  private readonly rejectButton = viewChild('rejectButton', {
    read: ElementRef<HTMLElement>,
  });
  private readonly acceptButton = viewChild('acceptButton', {
    read: ElementRef<HTMLElement>,
  });
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly confirmationService = inject(NConfirmationService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly titleId = `n-confirm-dialog-title-${++nextConfirmDialogId}`;
  readonly messageId = `n-confirm-dialog-message-${++nextConfirmDialogId}`;

  /** Stays after an answer, so that the text does not change while closing. */
  private readonly activeConfirmation = signal<NConfirmation | null>(null);
  private answered = true;
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private overlaySubs = new Subscription();
  private exitSub = new Subscription();
  private readonly serviceSubs = new Subscription();

  readonly resolvedSeverity = computed<NConfirmationSeverity>(
    () => this.activeConfirmation()?.severity ?? this.severity(),
  );

  readonly resolvedHeader = computed(
    () => this.activeConfirmation()?.header ?? this.header(),
  );

  readonly resolvedMessage = computed(
    () => this.activeConfirmation()?.message ?? this.message() ?? '',
  );

  readonly resolvedIcon = computed<NIconName>(() => {
    const explicit = this.activeConfirmation()?.icon ?? this.icon();
    if (explicit) {
      return explicit;
    }

    switch (this.resolvedSeverity()) {
      case 'danger':
        return 'alert-circle';
      case 'warning':
        return 'alert-circle';
      case 'success':
        return 'circle-check';
      default:
        return 'info';
    }
  });

  readonly resolvedAcceptLabel = computed(
    () => this.activeConfirmation()?.acceptLabel ?? this.acceptLabel(),
  );

  readonly resolvedRejectLabel = computed(
    () => this.activeConfirmation()?.rejectLabel ?? this.rejectLabel(),
  );

  readonly resolvedAcceptVisible = computed(
    () => this.activeConfirmation()?.acceptVisible ?? this.acceptVisible(),
  );

  readonly resolvedRejectVisible = computed(
    () => this.activeConfirmation()?.rejectVisible ?? this.rejectVisible(),
  );

  readonly resolvedAcceptVariant = computed<NButtonVariant>(() => {
    const explicit =
      this.activeConfirmation()?.acceptButtonVariant ?? this.acceptButtonVariant();
    if (explicit) {
      return explicit;
    }

    return this.resolvedSeverity() === 'danger' ? 'danger' : 'primary';
  });

  readonly resolvedRejectVariant = computed<NButtonVariant>(
    () => this.activeConfirmation()?.rejectButtonVariant ?? this.rejectButtonVariant(),
  );

  readonly resolvedFocus = computed<NConfirmationFocus>(
    () => this.activeConfirmation()?.defaultFocus ?? this.defaultFocus(),
  );

  constructor() {
    startFocusIn(
      computed(() => {
        switch (this.resolvedFocus()) {
          case 'accept':
            return this.acceptButton() ?? this.rejectButton();
          case 'reject':
            return this.rejectButton() ?? this.acceptButton();
          default:
            return undefined;
        }
      }),
    );
    focusPanelOnOpen(this.trapFocus, this.surface);

    this.serviceSubs.add(
      this.confirmationService.requireConfirmation$.subscribe((confirmation) => {
        if (confirmation.target) {
          return;
        }
        if ((confirmation.key ?? undefined) !== (this.key() ?? undefined)) {
          return;
        }

        // A new request takes the place of the open one.
        this.reject('dismiss');
        this.activeConfirmation.set(confirmation);
        this.answered = false;
        this.visible.set(true);
      }),
    );

    this.serviceSubs.add(
      this.confirmationService.close$.subscribe((key) => {
        if (key === undefined || key === this.key()) {
          this.closeInternal();
        }
      }),
    );

    effect(() => {
      const isVisible = this.visible();
      const tpl = this.portalTemplate();
      if (!isPlatformBrowser(this.platformId) || !tpl) {
        return;
      }

      untracked(() => {
        if (isVisible) {
          this.attachOverlay(tpl);
        } else if (this.overlayRef) {
          this.closeInternal();
        }
      });
    });
  }

  accept(): void {
    const confirmation = this.activeConfirmation();
    if (!this.closeInternal()) return;
    confirmation?.accept?.();
    this.accepted.emit();
  }

  reject(reason: NConfirmationRejectReason = 'reject'): void {
    const confirmation = this.activeConfirmation();
    if (!this.closeInternal()) return;
    confirmation?.reject?.(reason);
    this.rejected.emit(reason);
  }

  ngOnDestroy(): void {
    this.serviceSubs.unsubscribe();
    this.flushExitingOverlay();
    this.detachOverlay(false);
  }

  /** Returns `false` when the dialog was not open. */
  private closeInternal(): boolean {
    if (!this.visible() && !this.overlayRef) return false;

    this.visible.set(false);
    this.detachOverlay();
    this.answered = true;
    this.hide.emit();
    return true;
  }

  private attachOverlay(template: TemplateRef<unknown>): void {
    if (this.overlayRef?.hasAttached()) {
      return;
    }

    this.flushExitingOverlay();
    // Opened through `visible`: the last request has nothing to do with it.
    if (this.answered) this.activeConfirmation.set(null);

    const confirmation = this.activeConfirmation();
    const pos = confirmation?.position ?? this.position();
    const allowMask = confirmation?.dismissableMask ?? this.dismissableMask();
    const allowEscape = confirmation?.closeOnEscape ?? this.closeOnEscape();

    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();

    const direction = directionOf(this.viewContainerRef.element.nativeElement);
    this.overlayRef = this.overlay.create({
      direction,
      hasBackdrop: true,
      backdropClass: 'n-overlay-backdrop',
      panelClass: normalizePanelClass('n-confirm-dialog-overlay-panel', this.panelClass()),
      positionStrategy: resolveDialogPositionStrategy(
        this.overlay,
        pos,
        direction,
      ),
      scrollStrategy: this.overlay.scrollStrategies.block(),
      disposeOnNavigation: true,
    });

    this.overlayRef.attach(new TemplatePortal(template, this.viewContainerRef));

    // The browser history can also remove the overlay.
    this.overlaySubs.add(
      this.overlayRef.detachments().subscribe(() => this.reject('dismiss')),
    );

    if (allowMask) {
      this.overlaySubs.add(
        this.overlayRef.backdropClick().subscribe(() => this.reject('dismiss')),
      );
    }

    if (allowEscape) {
      this.overlaySubs.add(
        this.overlayRef.keydownEvents().subscribe((event) => {
          if (event.key === 'Escape') {
            this.reject('dismiss');
          }
        }),
      );
    }
  }

  private detachOverlay(animate = true): void {
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();

    if (activeRef) {
      if (animate) {
        this.flushExitingOverlay();
        this.exitingOverlayRef = activeRef;
        this.exitSub = disposeOverlayWithAnimation(
          activeRef,
          N_OVERLAY_EXIT_BASE_MS,
          () => {
            if (this.exitingOverlayRef === activeRef) {
              this.exitingOverlayRef = undefined;
            }
          },
        );
      } else {
        activeRef.dispose();
      }
    }
  }

  private flushExitingOverlay(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }
}
