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
import type { Direction } from '@angular/cdk/bidi';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal, type ComponentType } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import {
  disposeOverlayWithAnimation,
  N_OVERLAY_EXIT_DRAWER_MS,
  normalizePanelClass,
} from '../overlay/overlay-utils.js';
import type { NOverlayContentContext } from '../overlay/overlay.types.js';
import { focusPanelOnOpen } from '../overlay/panel-focus.js';
import { directionOf, physicalPosition } from '../overlay/direction.js';
import {
  drawerOverlayWidth,
  resolveDrawerPositionStrategy,
} from './drawer-position.js';
import { NDrawerRef } from './drawer-ref.js';
import { N_DRAWER_CONTAINER_DATA } from './drawer.tokens.js';
import type { NDrawerPosition, NDrawerSize } from './drawer.types.js';

let nextDrawerId = 0;

/**
 * Panel that slides in from an edge, used in a template with `[(visible)]`. To
 * open one from code use `NDrawerService`.
 */
@Component({
  selector: 'n-drawer',
  standalone: true,
  imports: [CdkTrapFocus, NgComponentOutlet, NgTemplateOutlet, NIcon],
  template: `
    @if (isServiceMode) {
      <ng-container [ngTemplateOutlet]="drawerSurface" />
    } @else {
      <ng-template #declarativePortal>
        <ng-container [ngTemplateOutlet]="drawerSurface" />
      </ng-template>
    }

    <ng-template #drawerSurface>
      <aside
        #surface
        class="n-drawer"
        [class.n-drawer--left]="resolvedPosition() === 'left'"
        [class.n-drawer--top]="resolvedPosition() === 'top'"
        [class.n-drawer--bottom]="resolvedPosition() === 'bottom'"
        [class.n-drawer--full]="resolvedPosition() === 'full'"
        [class.n-drawer--sm]="resolvedSize() === 'sm'"
        [class.n-drawer--lg]="resolvedSize() === 'lg'"
        [class.n-drawer--xl]="resolvedSize() === 'xl'"
        role="dialog"
        tabindex="-1"
        [attr.aria-modal]="resolvedModal() ? 'true' : null"
        [attr.aria-label]="resolvedHeader() ? null : resolvedAriaLabel()"
        [attr.aria-labelledby]="resolvedHeader() ? titleId : null"
        [attr.aria-describedby]="resolvedDescription() ? descriptionId : null"
        [cdkTrapFocus]="resolvedModal()"
        [cdkTrapFocusAutoCapture]="resolvedModal()"
      >
        @if (resolvedHeader() || resolvedDescription() || resolvedClosable()) {
          <header class="n-drawer__header">
            <div class="n-drawer__heading">
              <ng-content select="[nDrawerHeader]" />
              @if (resolvedHeader()) {
                <h2 [id]="titleId">{{ resolvedHeader() }}</h2>
              }
              @if (resolvedDescription()) {
                <p [id]="descriptionId">{{ resolvedDescription() }}</p>
              }
            </div>

            @if (resolvedClosable()) {
              <button
                type="button"
                class="n-drawer__close"
                [attr.aria-label]="t.closeDrawer"
                (click)="requestClose()"
              >
                <n-icon name="x" size="sm" />
              </button>
            }
          </header>
        }

        <div class="n-drawer__content">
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
          <div class="n-drawer__footer-slot">
            <ng-content select="[nDrawerFooter]" />
          </div>
        }
      </aside>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .n-drawer {
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto;
        box-sizing: border-box;
        width: min(calc(100vw - 24px), var(--n-drawer-width-md));
        height: 100dvh;
        padding: var(--n-safe-top) var(--n-safe-right) var(--n-safe-bottom) 0;
        overflow: hidden;
        border-left: 1px solid var(--n-overlay-panel-border);
        background: var(--n-overlay-panel-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
      }

      .n-drawer:focus {
        outline: none;
      }

      .n-drawer--left {
        padding: var(--n-safe-top) 0 var(--n-safe-bottom) var(--n-safe-left);
        border-right: 1px solid var(--n-overlay-panel-border);
        border-left: 0;
      }

      .n-drawer--top {
        width: 100%;
        height: min(72dvh, var(--n-drawer-width-lg));
        padding: var(--n-safe-top) var(--n-safe-right) 0 var(--n-safe-left);
        border-left: 0;
        border-bottom: 1px solid var(--n-overlay-panel-border);
      }

      .n-drawer--bottom {
        width: 100%;
        height: min(72dvh, var(--n-drawer-width-lg));
        padding: 0 var(--n-safe-right) var(--n-safe-bottom) var(--n-safe-left);
        border-left: 0;
        border-top: 1px solid var(--n-overlay-panel-border);
      }

      .n-drawer--full {
        width: 100%;
        height: 100dvh;
        padding: var(--n-safe-top) var(--n-safe-right) var(--n-safe-bottom)
          var(--n-safe-left);
        border: 0;
      }

      .n-drawer--sm:not(.n-drawer--top):not(.n-drawer--bottom):not(.n-drawer--full) {
        width: min(calc(100vw - 24px), var(--n-drawer-width-sm));
      }

      .n-drawer--lg:not(.n-drawer--top):not(.n-drawer--bottom):not(.n-drawer--full) {
        width: min(calc(100vw - 24px), var(--n-drawer-width-lg));
      }

      .n-drawer--xl:not(.n-drawer--top):not(.n-drawer--bottom):not(.n-drawer--full) {
        width: min(calc(100vw - 24px), var(--n-drawer-width-xl));
      }

      .n-drawer__header {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: var(--n-space-4);
        align-items: start;
        padding: var(--n-space-5);
        border-bottom: 1px solid var(--n-border-1);
      }

      .n-drawer__heading {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .n-drawer__header h2,
      .n-drawer__header p {
        margin: 0;
      }

      .n-drawer__header h2 {
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-20);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.35;
      }

      .n-drawer__header p {
        margin-top: var(--n-space-1);
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        line-height: 1.6;
      }

      .n-drawer__close {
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

      .n-drawer__close:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-drawer__close:hover {
          border-color: var(--n-border-2);
          color: var(--n-text-1);
        }
      }

      .n-drawer__content {
        min-width: 0;
        overflow: auto;
        padding: var(--n-space-5);
      }

      .n-drawer__footer-slot:empty {
        display: none;
      }

      .n-drawer__footer-slot {
        display: flex;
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
export class NDrawerComponent implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Two-way bound open state for declarative drawers. */
  readonly visible = model(false);
  /** Title of the drawer. */
  readonly header = input<string | undefined>(undefined);
  /** Title of the drawer when `header` is not set. */
  readonly title = input<string | undefined>(undefined);
  /** Accessible name of a drawer without `header`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Text below the title. */
  readonly description = input<string | undefined>(undefined);
  /**
   * Edge that the drawer comes from, or `full` to cover the screen. `end` is
   * the right, or the left where the text reads from right to left.
   */
  readonly position = input<NDrawerPosition>('end');
  /** Width of a drawer at the left or right edge. */
  readonly size = input<NDrawerSize>('md');
  /** Blocks the page behind the drawer with a backdrop. */
  readonly modal = input(true, { transform: booleanAttribute });
  /** Shows the close button. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Closes a modal drawer when the backdrop is clicked. */
  readonly dismissableMask = input(true, { transform: booleanAttribute });
  /** Closes the panel with the Escape key. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** Extra CSS classes for the floating panel. */
  readonly panelClass = input<string | string[] | undefined>(undefined);

  /** Emitted when the drawer opens. */
  readonly show = output<void>();
  /** Emitted when the drawer closes. */
  readonly hide = output<void>();

  readonly data = inject(N_DRAWER_CONTAINER_DATA, { optional: true });
  readonly drawerRef = inject(NDrawerRef, { optional: true });
  readonly isServiceMode = Boolean(this.data);

  readonly titleId = `n-drawer-title-${++nextDrawerId}`;
  readonly descriptionId = `n-drawer-description-${++nextDrawerId}`;
  readonly templateContent =
    this.data && this.data.content instanceof TemplateRef ? this.data.content : null;
  readonly componentContent =
    this.data && !(this.data.content instanceof TemplateRef)
      ? (this.data.content as ComponentType<unknown>)
      : null;
  readonly contentContext: NOverlayContentContext<unknown, NDrawerRef> | null =
    this.data && this.drawerRef
      ? {
          $implicit: this.data.config.data,
          data: this.data.config.data,
          ref: this.drawerRef,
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
  private readonly openDirection = signal<Direction>('ltr');
  readonly resolvedPosition = computed(() =>
    physicalPosition(
      this.data?.config.position ?? this.position(),
      this.openDirection(),
    ),
  );
  readonly resolvedSize = computed<NDrawerSize>(
    () => this.data?.config.size ?? this.size(),
  );
  readonly resolvedModal = computed(() => this.data?.config.modal ?? this.modal());
  readonly resolvedClosable = computed(
    () => this.data?.config.showCloseButton ?? this.closable(),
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

  requestClose(): void {
    if (this.isServiceMode) {
      this.drawerRef?.close();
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

    const isModal = this.modal();
    const direction = directionOf(this.viewContainerRef.element.nativeElement);
    this.openDirection.set(direction);
    const position = this.resolvedPosition();
    this.overlayRef = this.overlay.create({
      direction,
      hasBackdrop: isModal,
      backdropClass: 'n-overlay-backdrop',
      panelClass: normalizePanelClass('n-drawer-overlay-panel', this.panelClass()),
      width: drawerOverlayWidth(position),
      positionStrategy: resolveDrawerPositionStrategy(this.overlay, position),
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
          N_OVERLAY_EXIT_DRAWER_MS,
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
