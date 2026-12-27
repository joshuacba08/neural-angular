import { isPlatformBrowser, NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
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
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal, type ComponentType } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import {
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_BASE_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import type { NOverlayContentContext } from '../overlay/overlay.types.js';
import { focusPanelOnOpen } from '../overlay/panel-focus.js';
import { directionOf } from '../overlay/direction.js';
import { resolveDialogPositionStrategy } from './dialog-position.js';
import { N_DIALOG_CONTAINER_DATA } from './dialog.tokens.js';
import { NDialogRef } from './dialog-ref.js';
import type { NDialogPosition, NDialogSize } from './dialog.types.js';

let nextDialogId = 0;

/**
 * Modal window, used in a template with `[(visible)]`. To open one from code
 * use `NDialogService`.
 */
@Component({
  selector: 'n-dialog',
  standalone: true,
  imports: [CdkTrapFocus, NgComponentOutlet, NgTemplateOutlet, NIcon],
  template: `
    @if (isServiceMode) {
      <ng-container [ngTemplateOutlet]="dialogSurface" />
    } @else {
      <ng-template #declarativePortal>
        <ng-container [ngTemplateOutlet]="dialogSurface" />
      </ng-template>
    }

    <ng-template #dialogSurface>
      <section
        #surface
        class="n-dialog"
        [class.n-dialog--sm]="resolvedSize() === 'sm' && !maximized()"
        [class.n-dialog--lg]="resolvedSize() === 'lg' && !maximized()"
        [class.n-dialog--xl]="resolvedSize() === 'xl' && !maximized()"
        [class.n-dialog--fullscreen]="resolvedSize() === 'fullscreen' || maximized()"
        role="dialog"
        tabindex="-1"
        [attr.aria-modal]="resolvedModal() ? 'true' : null"
        [attr.aria-label]="resolvedHeader() ? null : resolvedAriaLabel()"
        [attr.aria-labelledby]="resolvedHeader() ? titleId : null"
        [attr.aria-describedby]="resolvedDescription() ? descriptionId : null"
        [cdkTrapFocus]="resolvedModal()"
        [cdkTrapFocusAutoCapture]="resolvedModal()"
      >
        @if (resolvedHeader() || resolvedDescription() || resolvedClosable() || resolvedMaximizable()) {
          <header class="n-dialog__header">
            <div class="n-dialog__heading">
              <ng-content select="[nDialogHeader]" />
              @if (resolvedHeader()) {
                <h2 [id]="titleId">{{ resolvedHeader() }}</h2>
              }
              @if (resolvedDescription()) {
                <p [id]="descriptionId">{{ resolvedDescription() }}</p>
              }
            </div>

            <div class="n-dialog__header-actions">
              @if (resolvedMaximizable()) {
                <button
                  type="button"
                  class="n-dialog__action"
                  [attr.aria-label]="maximized() ? t.restoreDialog : t.maximizeDialog"
                  (click)="toggleMaximize()"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    @if (maximized()) {
                      <path d="M6 2v4H2M10 14v-4h4M14 6h-4V2M2 10h4v4" />
                    } @else {
                      <path d="M2 6V2h4M14 10v4h-4M10 2h4v4M6 14H2v-4" />
                    }
                  </svg>
                </button>
              }

              @if (resolvedClosable()) {
                <button
                  type="button"
                  class="n-dialog__close"
                  [attr.aria-label]="t.closeDialog"
                  (click)="requestClose()"
                >
                  <n-icon name="x" size="sm" />
                </button>
              }
            </div>
          </header>
        }

        <div class="n-dialog__content">
          @if (isServiceMode) {
            @if (templateContent) {
              <ng-container
                [ngTemplateOutlet]="templateContent"
                [ngTemplateOutletContext]="contentContext"
              />
            } @else if (componentContent) {
              <ng-container [ngComponentOutlet]="componentContent" />
            }
          } @else {
            <ng-content />
          }
        </div>

        @if (!isServiceMode) {
          <div class="n-dialog__footer-slot">
            <ng-content select="[nDialogFooter]" />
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

      .n-dialog {
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto;
        box-sizing: border-box;
        width: min(calc(100vw - 32px), var(--n-dialog-width-md));
        max-height: calc(
          100dvh - 32px - var(--n-safe-top) - var(--n-safe-bottom)
        );
        overflow: hidden;
        border: 1px solid var(--n-overlay-panel-border);
        border-radius: var(--n-radius-2xl);
        background: var(--n-overlay-panel-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
        transition:
          width var(--n-transition-base),
          height var(--n-transition-base),
          border-radius var(--n-transition-base);
      }

      .n-dialog:focus {
        outline: none;
      }

      .n-dialog--sm {
        width: min(calc(100vw - 32px), var(--n-dialog-width-sm));
      }

      .n-dialog--lg {
        width: min(calc(100vw - 32px), var(--n-dialog-width-lg));
      }

      .n-dialog--xl {
        width: min(calc(100vw - 32px), var(--n-dialog-width-xl));
      }

      .n-dialog--fullscreen {
        width: calc(100vw - 32px - var(--n-safe-left) - var(--n-safe-right));
        height: calc(100dvh - 32px - var(--n-safe-top) - var(--n-safe-bottom));
      }

      .n-dialog__header {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: var(--n-space-4);
        align-items: start;
        padding: var(--n-space-5);
        border-bottom: 1px solid var(--n-border-1);
      }

      .n-dialog__heading {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .n-dialog__header h2,
      .n-dialog__header p {
        margin: 0;
      }

      .n-dialog__header h2 {
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-20);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.35;
      }

      .n-dialog__header p {
        margin-top: var(--n-space-1);
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        line-height: 1.6;
      }

      .n-dialog__header-actions {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
      }

      .n-dialog__close,
      .n-dialog__action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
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

      .n-dialog__close:focus-visible,
      .n-dialog__action:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-dialog__close:hover,
        .n-dialog__action:hover {
          border-color: var(--n-border-2);
          color: var(--n-text-1);
        }
      }

      .n-dialog__content {
        min-width: 0;
        overflow: auto;
        padding: var(--n-space-5);
      }

      .n-dialog__footer-slot:empty {
        display: none;
      }

      .n-dialog__footer-slot {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--n-space-2);
        padding: var(--n-space-4) var(--n-space-5);
        border-top: 1px solid var(--n-border-1);
        background: color-mix(in srgb, var(--n-surface-1) 60%, transparent);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-dialog {
          transition: none;
        }
      }
    `,
  ],
})
export class NDialogComponent implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Two-way bound open state for declarative usage. */
  readonly visible = model(false);
  /** Title of the dialog. */
  readonly header = input<string | undefined>(undefined);
  /** Title of the dialog when `header` is not set. */
  readonly title = input<string | undefined>(undefined);
  /** Accessible name of a dialog without `header`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Text below the title. */
  readonly description = input<string | undefined>(undefined);
  /** Width of the dialog. */
  readonly size = input<NDialogSize>('md');
  /** Where the dialog appears in the viewport. */
  readonly position = input<NDialogPosition>('center');
  /** Blocks the page behind the dialog with a backdrop. */
  readonly modal = input(true, { transform: booleanAttribute });
  /** Shows the close button. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Shows a button that toggles full screen. */
  readonly maximizable = input(false, { transform: booleanAttribute });
  /** Closes a modal dialog when the backdrop is clicked. */
  readonly dismissableMask = input(true, { transform: booleanAttribute });
  /** Closes the panel with the Escape key. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted when the dialog opens. */
  readonly show = output<void>();
  /** Emitted when the dialog closes. */
  readonly hide = output<void>();
  /**
   * Emitted with `true` when the dialog is maximized and `false` when it is
   * restored.
   */
  readonly maximizeChange = output<boolean>();

  readonly data = inject(N_DIALOG_CONTAINER_DATA, { optional: true });
  readonly dialogRef = inject(NDialogRef, { optional: true });
  readonly isServiceMode = Boolean(this.data);

  readonly titleId = `n-dialog-title-${++nextDialogId}`;
  readonly descriptionId = `n-dialog-description-${nextDialogId}`;
  readonly maximized = signal(false);

  readonly templateContent =
    this.data && this.data.content instanceof TemplateRef ? this.data.content : null;
  readonly componentContent =
    this.data && !(this.data.content instanceof TemplateRef)
      ? (this.data.content as ComponentType<unknown>)
      : null;
  readonly contentContext: NOverlayContentContext<unknown, NDialogRef> | null =
    this.data && this.dialogRef
      ? {
          $implicit: this.data.config.data,
          data: this.data.config.data,
          ref: this.dialogRef,
        }
      : null;

  readonly resolvedHeader = computed(
    () => this.data?.config.header ?? this.data?.config.title ?? this.header() ?? this.title(),
  );
  readonly resolvedAriaLabel = computed(
    () => this.data?.config.ariaLabel ?? this.ariaLabel(),
  );
  readonly resolvedDescription = computed(
    () => this.data?.config.description ?? this.description(),
  );
  readonly resolvedSize = computed<NDialogSize>(
    () => this.data?.config.size ?? this.size(),
  );
  readonly resolvedModal = computed(() => this.data?.config.modal ?? this.modal());
  readonly resolvedClosable = computed(
    () => this.data?.config.showCloseButton ?? this.closable(),
  );
  readonly resolvedMaximizable = computed(
    () => this.data?.config.maximizable ?? this.maximizable(),
  );

  private readonly declarativePortal = viewChild<TemplateRef<unknown>>('declarativePortal');
  private readonly trapFocus = viewChild(CdkTrapFocus);
  private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly platformId = inject(PLATFORM_ID);
  private overlayRef: OverlayRef | undefined;
  private exitingOverlayRef: OverlayRef | undefined;
  private overlaySubs = new Subscription();
  private exitSub = new Subscription();

  constructor() {
    focusPanelOnOpen(this.trapFocus, this.surface, this.resolvedModal);

    effect(() => {
      if (this.isServiceMode) {
        return;
      }

      const isVisible = this.visible();
      const tpl = this.declarativePortal();
      if (!isPlatformBrowser(this.platformId) || !tpl) {
        return;
      }

      if (isVisible) {
        this.attachDeclarativeOverlay(tpl);
      } else {
        this.detachDeclarativeOverlay();
      }
    });
  }

  toggleMaximize(): void {
    const next = !this.maximized();
    this.maximized.set(next);
    this.maximizeChange.emit(next);
  }

  requestClose(): void {
    if (this.isServiceMode) {
      this.dialogRef?.close();
      return;
    }

    this.visible.set(false);
  }

  ngOnDestroy(): void {
    this.flushExitingOverlay();
    this.detachDeclarativeOverlay(false, false);
  }

  private attachDeclarativeOverlay(template: TemplateRef<unknown>): void {
    if (this.overlayRef?.hasAttached()) {
      return;
    }

    this.flushExitingOverlay();
    this.overlaySubs.unsubscribe();
    this.overlaySubs = new Subscription();
    this.maximized.set(false);

    const isModal = this.modal();
    const direction = directionOf(this.viewContainerRef.element.nativeElement);
    this.overlayRef = this.overlay.create({
      direction,
      hasBackdrop: isModal,
      backdropClass: 'n-overlay-backdrop',
      panelClass: normalizePanelClass('n-dialog-overlay-panel', this.panelClass()),
      positionStrategy: resolveDialogPositionStrategy(
        this.overlay,
        this.position(),
        direction,
      ),
      scrollStrategy: isModal
        ? this.overlay.scrollStrategies.block()
        : this.overlay.scrollStrategies.noop(),
      disposeOnNavigation: true,
    });

    this.overlayRef.attach(new TemplatePortal(template, this.viewContainerRef));
    this.show.emit();

    // The browser history can also remove the overlay.
    this.overlaySubs.add(
      this.overlayRef.detachments().subscribe(() => this.requestClose()),
    );

    if (isModal && this.dismissableMask()) {
      this.overlaySubs.add(
        this.overlayRef.backdropClick().subscribe(() => this.requestClose()),
      );
    }

    if (this.closeOnEscape()) {
      this.overlaySubs.add(
        this.overlayRef.keydownEvents().subscribe((event) => {
          if (event.key === 'Escape') {
            this.requestClose();
          }
        }),
      );
    }
  }

  private detachDeclarativeOverlay(emitHide = true, animate = true): void {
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
      if (emitHide) {
        this.hide.emit();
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
