import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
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
  connectedPositions,
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_FAST_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import type { NOverlayPosition } from '../overlay/overlay.types.js';
import { focusPanelOnOpen, startFocusIn } from '../overlay/panel-focus.js';
import { NConfirmationService } from '../confirm-dialog/confirmation.service.js';
import type {
  NConfirmation,
  NConfirmationFocus,
  NConfirmationRejectReason,
  NConfirmationSeverity,
} from '../confirm-dialog/confirmation.types.js';
import { directionOf } from '../overlay/direction.js';

let nextConfirmPopupId = 0;

/** Small confirmation anchored to the button that asked for it. */
@Component({
  selector: 'n-confirm-popup',
  standalone: true,
  imports: [CdkTrapFocus, NButton, NIcon],
  template: `
    <ng-template #portalTemplate>
      <section
        #surface
        class="n-confirm-popup"
        [class.n-confirm-popup--info]="resolvedSeverity() === 'info'"
        [class.n-confirm-popup--warning]="resolvedSeverity() === 'warning'"
        [class.n-confirm-popup--danger]="resolvedSeverity() === 'danger'"
        [class.n-confirm-popup--success]="resolvedSeverity() === 'success'"
        role="alertdialog"
        tabindex="-1"
        [attr.aria-labelledby]="resolvedHeader() ? titleId : messageId"
        [attr.aria-describedby]="resolvedHeader() ? messageId : null"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
      >
        <div
          class="n-confirm-popup__content"
          [attr.cdkFocusInitial]="resolvedFocus() === 'none' ? '' : null"
          [attr.tabindex]="resolvedFocus() === 'none' ? -1 : null"
        >
          @if (resolvedIcon()) {
            <span class="n-confirm-popup__icon" aria-hidden="true">
              <n-icon [name]="resolvedIcon()" size="sm" />
            </span>
          }
          <div class="n-confirm-popup__copy">
            @if (resolvedHeader()) {
              <strong [id]="titleId" class="n-confirm-popup__header">{{ resolvedHeader() }}</strong>
            }
            <p [id]="messageId" class="n-confirm-popup__message">
              {{ resolvedMessage() }}
            </p>
          </div>
        </div>

        @if (resolvedRejectVisible() || resolvedAcceptVisible()) {
          <div class="n-confirm-popup__actions">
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
          </div>
        }
      </section>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .n-confirm-popup {
        display: grid;
        gap: var(--n-space-3);
        box-sizing: border-box;
        min-width: 240px;
        max-width: min(340px, calc(100vw - 24px));
        max-height: calc(100dvh - 24px);
        overflow: auto;
        overflow-wrap: anywhere;
        padding: var(--n-space-4);
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-xl);
        background: var(--n-overlay-panel-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
      }

      .n-confirm-popup:focus,
      .n-confirm-popup__content:focus {
        outline: none;
      }

      .n-confirm-popup__content {
        display: flex;
        align-items: flex-start;
        gap: var(--n-space-3);
      }

      .n-confirm-popup__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        flex: 0 0 auto;
        border-radius: var(--n-radius-full);
        background: var(--n-color-primary-alpha-10);
        color: var(--n-color-primary-bright);
      }

      .n-confirm-popup--warning .n-confirm-popup__icon {
        background: var(--n-color-warning-alpha-10);
        color: var(--n-color-warning);
      }

      .n-confirm-popup--danger .n-confirm-popup__icon {
        background: var(--n-color-danger-alpha-10);
        color: var(--n-color-danger);
      }

      .n-confirm-popup--success .n-confirm-popup__icon {
        background: var(--n-color-success-alpha-10);
        color: var(--n-color-success);
      }

      .n-confirm-popup__copy {
        display: grid;
        gap: 2px;
        min-width: 0;
      }

      .n-confirm-popup__header {
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
        color: var(--n-text-1);
        line-height: 1.35;
      }

      .n-confirm-popup__message {
        margin: 0;
        color: var(--n-text-2);
        font-size: var(--n-font-size-13);
        line-height: 1.5;
      }

      .n-confirm-popup__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: var(--n-space-2);
      }
    `,
  ],
})
export class NConfirmPopup implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Optional key to isolate multiple popup instances. */
  readonly key = input<string | undefined>(undefined);
  /** Preferred connected placement with automatic viewport flip. */
  readonly position = input<NOverlayPosition>('bottom');
  /** Severity icon and accept button styling. */
  readonly severity = input<NConfirmationSeverity>('warning');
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
   * Button that has the focus when the popup opens. With `none` the focus goes
   * to the text.
   */
  readonly defaultFocus = input<NConfirmationFocus>('reject');
  /** Closes popup when clicking outside. */
  readonly dismissable = input(true, { transform: booleanAttribute });
  /** Lets the Escape key reject the request. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted when the user confirms. */
  readonly accepted = output<void>();
  /** Emitted when the user rejects, with the way they did it. */
  readonly rejected = output<NConfirmationRejectReason>();
  /** Emitted when the popup opens. */
  readonly show = output<void>();
  /** Emitted when the popup closes. */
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

  readonly titleId = `n-confirm-popup-title-${++nextConfirmPopupId}`;
  readonly messageId = `n-confirm-popup-message-${nextConfirmPopupId}`;
  readonly isOpen = signal(false);

  /** Stays after an answer, so that the text does not change while closing. */
  private readonly activeConfirmation = signal<NConfirmation | null>(null);
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private overlaySubs = new Subscription();
  private exitSub = new Subscription();
  private readonly serviceSubs = new Subscription();

  readonly resolvedSeverity = computed<NConfirmationSeverity>(
    () => this.activeConfirmation()?.severity ?? this.severity(),
  );

  readonly resolvedHeader = computed(() => this.activeConfirmation()?.header ?? '');
  readonly resolvedMessage = computed(
    () => this.activeConfirmation()?.message ?? this.t.confirmQuestion,
  );

  readonly resolvedIcon = computed<NIconName>(() => {
    const explicit = this.activeConfirmation()?.icon;
    if (explicit) {
      return explicit;
    }

    switch (this.resolvedSeverity()) {
      case 'danger':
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
        if (!confirmation.target) {
          return;
        }
        if ((confirmation.key ?? undefined) !== (this.key() ?? undefined)) {
          return;
        }

        this.openForTarget(confirmation.target, confirmation);
      }),
    );

    this.serviceSubs.add(
      this.confirmationService.close$.subscribe((key) => {
        if (key === undefined || key === this.key()) {
          this.close();
        }
      }),
    );
  }

  /** Opens the popup next to the target element. */
  confirm(
    target: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement,
    confirmation: Omit<NConfirmation, 'target'>,
  ): void {
    this.openForTarget(target, confirmation);
  }

  accept(): void {
    if (!this.isOpen()) return;

    const confirmation = this.activeConfirmation();
    this.close();
    confirmation?.accept?.();
    this.accepted.emit();
  }

  reject(reason: NConfirmationRejectReason = 'reject'): void {
    if (!this.isOpen()) return;

    const confirmation = this.activeConfirmation();
    this.close();
    confirmation?.reject?.(reason);
    this.rejected.emit(reason);
  }

  close(animate = true): void {
    const wasOpen = this.isOpen();
    const activeRef = this.overlayRef;
    this.overlayRef = undefined;
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
    this.isOpen.set(false);

    if (activeRef) {
      if (animate) {
        this.flushExitingOverlay();
        this.exitingOverlayRef = activeRef;
        this.exitSub = disposeOverlayWithAnimation(
          activeRef,
          N_OVERLAY_EXIT_FAST_MS,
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

    if (wasOpen) {
      this.hide.emit();
    }
  }

  ngOnDestroy(): void {
    this.serviceSubs.unsubscribe();
    this.flushExitingOverlay();
    this.close(false);
  }

  private flushExitingOverlay(): void {
    this.exitSub.unsubscribe();
    this.exitSub = new Subscription();
    this.exitingOverlayRef?.dispose();
    this.exitingOverlayRef = undefined;
  }

  private openForTarget(
    rawTarget: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement,
    confirmation: NConfirmation,
  ): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const target = this.resolveTargetElement(rawTarget);
    const tpl = this.portalTemplate();
    if (!target || !tpl) {
      return;
    }

    // A new request takes the place of the open one.
    this.reject('dismiss');
    this.flushExitingOverlay();
    this.activeConfirmation.set(confirmation);

    const pos = confirmation.popupPosition ?? this.position();
    const allowDismiss = confirmation.dismissableMask ?? this.dismissable();
    const allowEscape = confirmation.closeOnEscape ?? this.closeOnEscape();

    const direction = directionOf(this.viewContainerRef.element.nativeElement);
    this.overlayRef = this.overlay.create({
      direction,
      hasBackdrop: allowDismiss,
      backdropClass: 'n-overlay-transparent-backdrop',
      panelClass: normalizePanelClass('n-confirm-popup-overlay-panel', this.panelClass()),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(target)
        .withPositions(connectedPositions(pos, direction))
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      disposeOnNavigation: true,
    });

    this.overlayRef.attach(new TemplatePortal(tpl, this.viewContainerRef));
    this.isOpen.set(true);
    this.show.emit();

    // The browser history can also remove the overlay.
    this.overlaySubs.add(
      this.overlayRef.detachments().subscribe(() => this.reject('dismiss')),
    );

    if (allowDismiss) {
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

  private resolveTargetElement(
    target: Event | EventTarget | ElementRef<HTMLElement> | HTMLElement | null | undefined,
  ): ElementRef<HTMLElement> | HTMLElement | null {
    if (!target) {
      return null;
    }
    if (target instanceof ElementRef) {
      return target;
    }
    if (typeof target === 'object' && 'currentTarget' in target && target.currentTarget) {
      return target.currentTarget as HTMLElement;
    }
    if (typeof target === 'object' && 'target' in target && target.target) {
      return target.target as HTMLElement;
    }
    if (typeof target === 'object' && 'nodeType' in target) {
      return target as HTMLElement;
    }
    return null;
  }
}
