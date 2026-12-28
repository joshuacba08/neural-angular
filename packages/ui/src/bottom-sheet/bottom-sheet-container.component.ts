import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  inject,
  InjectionToken,
  type Signal,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';

import { keepTouch } from '../drag/keep-touch.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NOverlayContentContext } from '../overlay/overlay.types.js';
import { focusPanelOnOpen } from '../overlay/panel-focus.js';
import { NBottomSheetRef } from './bottom-sheet-ref.js';
import type {
  NBottomSheetConfig,
  NBottomSheetContent,
} from './bottom-sheet.types.js';

export interface NBottomSheetContainerData {
  config: Signal<NBottomSheetConfig>;
  content: NBottomSheetContent;
  footer?: TemplateRef<unknown>;
}

export const N_BOTTOM_SHEET_CONTAINER_DATA =
  new InjectionToken<NBottomSheetContainerData>(
    'N_BOTTOM_SHEET_CONTAINER_DATA',
  );

/** Share of the sheet that has to be dragged down to close it. */
const CLOSE_RATIO = 1 / 3;
/** Speed of a downward flick that closes it earlier, in pixels per ms. */
const FLICK_SPEED = 0.5;
/** Only the last part of the drag, in ms, counts for its speed. */
const FLICK_WINDOW = 100;

let nextSheetId = 0;

/** Surface of an open bottom sheet. Rendered by the library, never by an app. */
@Component({
  selector: 'n-bottom-sheet-container',
  standalone: true,
  imports: [CdkTrapFocus, NgComponentOutlet, NgTemplateOutlet, NIcon],
  template: `
    <div
      #sheet
      class="n-bottom-sheet"
      [class.n-bottom-sheet--dragging]="dragging()"
      [style.translate]="dragOffset() ? '0 ' + dragOffset() + 'px' : null"
      role="dialog"
      tabindex="-1"
      aria-modal="true"
      [attr.aria-label]="config().header ? null : config().ariaLabel"
      [attr.aria-labelledby]="config().header ? titleId : null"
      [attr.aria-describedby]="config().description ? descriptionId : null"
      cdkTrapFocus
      cdkTrapFocusAutoCapture
    >
      <div
        class="n-bottom-sheet__top"
        [class.n-bottom-sheet__top--draggable]="draggable()"
        (pointerdown)="startDrag($event)"
        (pointermove)="drag($event)"
        (pointerup)="endDrag($event)"
        (pointercancel)="cancelDrag($event)"
        (touchmove)="onTouchMove($event)"
      >
        @if (draggable()) {
          <div class="n-bottom-sheet__handle" aria-hidden="true"></div>
        }
        @if (config().header || config().description || closable()) {
          <header class="n-bottom-sheet__header">
            <div class="n-bottom-sheet__heading">
              @if (config().header) {
                <h2 [id]="titleId">{{ config().header }}</h2>
              }
              @if (config().description) {
                <p [id]="descriptionId">{{ config().description }}</p>
              }
            </div>
            @if (closable()) {
              <button
                type="button"
                class="n-bottom-sheet__close"
                [attr.aria-label]="t.closeSheet"
                (click)="ref.close()"
              >
                <n-icon name="x" size="sm" />
              </button>
            }
          </header>
        }
      </div>

      <div class="n-bottom-sheet__content">
        @if (template) {
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletContext]="context"
          />
        } @else {
          <ng-container [ngComponentOutlet]="component" />
        }
      </div>

      @if (data.footer) {
        <div class="n-bottom-sheet__footer">
          <ng-container [ngTemplateOutlet]="data.footer" />
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-bottom-sheet {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        max-height: calc(100dvh - var(--n-safe-top) - var(--n-space-6));
        padding-bottom: var(--n-safe-bottom);
        overflow: hidden;
        border: 1px solid var(--n-overlay-panel-border);
        border-bottom: 0;
        border-radius: var(--n-radius-2xl) var(--n-radius-2xl) 0 0;
        background: var(--n-overlay-panel-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-overlay-panel-shadow);
        transition: translate var(--n-transition-base);
      }

      .n-bottom-sheet:focus {
        outline: none;
      }

      .n-bottom-sheet--dragging {
        transition: none;
      }

      .n-bottom-sheet__top {
        flex: none;
      }

      .n-bottom-sheet__top--draggable {
        cursor: grab;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }

      .n-bottom-sheet--dragging .n-bottom-sheet__top {
        cursor: grabbing;
      }

      .n-bottom-sheet__handle {
        width: 36px;
        height: 4px;
        margin: 10px auto;
        border-radius: var(--n-radius-full);
        background: var(--n-border-3);
      }

      .n-bottom-sheet__header {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: var(--n-space-4);
        align-items: start;
        padding: var(--n-space-5) var(--n-space-5) var(--n-space-3);
      }

      .n-bottom-sheet__handle + .n-bottom-sheet__header {
        padding-top: 0;
      }

      .n-bottom-sheet__heading {
        align-self: center;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .n-bottom-sheet__heading h2,
      .n-bottom-sheet__heading p {
        margin: 0;
      }

      .n-bottom-sheet__heading h2 {
        font-family: var(--n-font-display);
        font-size: var(--n-font-size-18);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.4;
      }

      .n-bottom-sheet__heading p {
        margin-top: var(--n-space-1);
        color: var(--n-text-2);
        font-size: var(--n-font-size-14);
        line-height: 1.6;
      }

      .n-bottom-sheet__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
        padding: 0;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-full);
        background: transparent;
        color: var(--n-text-2);
        cursor: pointer;
        transition:
          border-color var(--n-transition-fast),
          color var(--n-transition-fast);
      }

      .n-bottom-sheet__close:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      @media (hover: hover) {
        .n-bottom-sheet__close:hover {
          border-color: var(--n-border-2);
          color: var(--n-text-1);
        }
      }

      .n-bottom-sheet__content {
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        padding: var(--n-space-2) var(--n-space-5) var(--n-space-5);
      }

      .n-bottom-sheet__footer {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: flex-end;
        gap: var(--n-space-2);
        padding: var(--n-space-4) var(--n-space-5);
        border-top: 1px solid var(--n-border-1);
      }

      .n-bottom-sheet__footer:empty {
        display: none;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-bottom-sheet {
          transition: none;
        }
      }

      @media (forced-colors: active) {
        .n-bottom-sheet__handle {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NBottomSheetContainer {
  protected readonly t = injectNeuralMessages();
  protected readonly data = inject(N_BOTTOM_SHEET_CONTAINER_DATA);
  protected readonly ref = inject(NBottomSheetRef);
  protected readonly config = this.data.config;

  protected readonly titleId = `n-bottom-sheet-title-${++nextSheetId}`;
  protected readonly descriptionId = `n-bottom-sheet-description-${nextSheetId}`;
  protected readonly template =
    this.data.content instanceof TemplateRef ? this.data.content : null;
  protected readonly component =
    this.data.content instanceof TemplateRef ? null : this.data.content;
  protected readonly context: NOverlayContentContext<unknown, NBottomSheetRef> =
    {
      $implicit: this.config().data,
      data: this.config().data,
      ref: this.ref,
    };

  protected readonly dragging = signal(false);
  protected readonly dragOffset = signal(0);
  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly trapFocus = viewChild(CdkTrapFocus);
  private activePointer: number | null = null;
  private startY = 0;
  private samples: { y: number; time: number }[] = [];

  constructor() {
    focusPanelOnOpen(this.trapFocus, this.sheet);
  }

  protected closable(): boolean {
    return this.config().closable ?? true;
  }

  protected draggable(): boolean {
    return this.config().dragToClose ?? true;
  }

  protected startDrag(event: PointerEvent): void {
    if (
      !this.draggable() ||
      this.activePointer !== null ||
      event.button !== 0 ||
      (event.target as Element).closest('button')
    ) {
      return;
    }
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.activePointer = event.pointerId;
    this.startY = event.clientY;
    this.samples = [{ y: event.clientY, time: event.timeStamp }];
    this.dragging.set(true);
  }

  protected drag(event: PointerEvent): void {
    if (event.pointerId !== this.activePointer) return;
    this.dragOffset.set(Math.max(0, event.clientY - this.startY));
    this.samples.push({ y: event.clientY, time: event.timeStamp });
  }

  protected endDrag(event: PointerEvent): void {
    if (event.pointerId !== this.activePointer) return;
    this.drag(event);
    this.stopDragging();

    const height = this.sheet().nativeElement.offsetHeight;
    const flicked = this.dragOffset() > 0 && this.speed() > FLICK_SPEED;
    if (flicked || this.dragOffset() > height * CLOSE_RATIO) {
      // The exit animation continues from where the finger left the sheet.
      this.ref.close();
    } else {
      this.dragOffset.set(0);
    }
  }

  protected cancelDrag(event: PointerEvent): void {
    if (event.pointerId !== this.activePointer) return;
    this.stopDragging();
    this.dragOffset.set(0);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.dragging()) keepTouch(event);
  }

  private stopDragging(): void {
    this.activePointer = null;
    this.dragging.set(false);
  }

  /** Downward speed at the end of the drag. A pause before it gives 0. */
  private speed(): number {
    const end = this.samples[this.samples.length - 1];
    const recent = this.samples.find(
      ({ time }) => end.time - time <= FLICK_WINDOW,
    );
    const elapsed = recent ? end.time - recent.time : 0;
    return recent && elapsed > 0 ? (end.y - recent.y) / elapsed : 0;
  }
}
