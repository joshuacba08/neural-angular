import {
  Component,
  AfterContentInit,
  booleanAttribute,
  contentChildren,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  viewChild,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import { NSpeedDialItem } from './speed-dial-item.component.js';

/** Side to which the actions of `n-speed-dial` open. */
export type NSpeedDialDirection =
  | 'up'
  | 'down'
  | 'start'
  | 'end'
  | 'left'
  | 'right';

/**
 * Floating button that reveals a few actions. Add each one as a
 * `button[n-speed-dial-item]`.
 */
@Component({
  selector: 'n-speed-dial',
  standalone: true,
  imports: [NIcon],
  host: { '(document:pointerdown)': 'closeOutside($event)' },
  template: `
    <div
      class="n-speed-dial"
      [class.n-speed-dial--open]="open()"
      (keydown.escape)="closeFromKeyboard($event)"
    >
      <div
        class="n-speed-dial__actions"
        [class.n-speed-dial__actions--linear]="type() === 'linear'"
        [class.n-speed-dial__actions--semi]="type() === 'semi'"
        [class.n-speed-dial__actions--radial]="type() === 'radial'"
        [class.n-speed-dial__actions--up]="direction() === 'up'"
        [class.n-speed-dial__actions--down]="direction() === 'down'"
        [class.n-speed-dial__actions--left]="direction() === 'left'"
        [class.n-speed-dial__actions--right]="direction() === 'right'"
        [class.n-speed-dial__actions--start]="direction() === 'start'"
        [class.n-speed-dial__actions--end]="direction() === 'end'"
      >
        <ng-content />
      </div>

      <button
        #trigger
        type="button"
        class="n-speed-dial__btn"
        [attr.aria-label]="ariaLabel()"
        [class.n-speed-dial__btn--primary]="buttonVariant() === 'primary'"
        [class.n-speed-dial__btn--gemini]="buttonVariant() === 'gemini'"
        [class.n-speed-dial__btn--secondary]="buttonVariant() === 'secondary'"
        (click)="toggle()"
        [attr.aria-expanded]="open()"
      >
        <n-icon [name]="open() ? activeIcon() : icon()" size="md" />
      </button>
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        position: relative;
      }

      .n-speed-dial {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        position: relative;
      }

      .n-speed-dial__btn {
        width: 52px;
        height: 52px;
        border-radius: 50%;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          transform 250ms cubic-bezier(0.34, 1.56, 0.64, 1),
          background-color 200ms;
        position: relative;
        z-index: 2;
        flex-shrink: 0;
        color: #fff;
        box-sizing: border-box;
      }

      .n-speed-dial__btn:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 3px;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-speed-dial__btn {
          transition: none;
        }
      }

      @media (hover: hover) {
        .n-speed-dial__btn:hover {
          transform: scale(1.08);
        }
      }

      .n-speed-dial__btn--primary {
        background: var(--n-progress-fill-primary);
        box-shadow: 0 4px 14px color-mix(in srgb, var(--n-color-primary) 40%, transparent);
      }

      .n-speed-dial__btn--gemini {
        background: var(
          --n-gradient-gemini,
          linear-gradient(135deg, #4f8eff, #7b5cf6, #d946ef, #f43f5e)
        );
        box-shadow: 0 4px 16px rgba(123, 92, 246, 0.45);
      }

      .n-speed-dial__btn--secondary {
        background: rgb(var(--n-ink) / 0.08);
        border: 1px solid rgb(var(--n-ink) / 0.1);
        box-shadow: var(--n-elevation-2);
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-speed-dial__btn--secondary:hover {
          background: rgb(var(--n-ink) / 0.12);
        }
      }

      /* Actions container - Linear layout */
      .n-speed-dial__actions--linear {
        display: flex;
        gap: 8px;
        align-items: center;
        position: absolute;
        pointer-events: none;
        z-index: 1;
      }

      .n-speed-dial__actions--linear.n-speed-dial__actions--up {
        flex-direction: column-reverse;
        bottom: 100%;
        padding-bottom: 8px;
      }

      .n-speed-dial__actions--linear.n-speed-dial__actions--down {
        flex-direction: column;
        top: 100%;
        padding-top: 8px;
      }

      .n-speed-dial__actions--linear.n-speed-dial__actions--left {
        /* The side is of the screen, so the order does not follow the text. */
        direction: ltr;
        flex-direction: row-reverse;
        right: 100%;
        padding-right: 8px;
      }

      .n-speed-dial__actions--linear.n-speed-dial__actions--right {
        direction: ltr;
        flex-direction: row;
        left: 100%;
        padding-left: 8px;
      }

      .n-speed-dial__actions--linear.n-speed-dial__actions--start {
        flex-direction: row-reverse;
        inset-inline-end: 100%;
        padding-inline-end: 8px;
      }

      .n-speed-dial__actions--linear.n-speed-dial__actions--end {
        flex-direction: row;
        inset-inline-start: 100%;
        padding-inline-start: 8px;
      }

      .n-speed-dial__actions--semi {
        position: absolute;
        bottom: calc(100% + 6px);
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 8px;
        width: 192px;
        justify-content: center;
        pointer-events: none;
        z-index: 1;
      }

      /* Actions container - Radial layout */
      .n-speed-dial__actions--radial {
        position: absolute;
        width: 0;
        height: 0;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 1;
      }

      .n-speed-dial__actions--radial ::ng-deep .n-speed-dial-item {
        position: absolute;
        left: 50%;
        top: 50%;
        margin: 0;
      }
    `,
  ],
})
export class NSpeedDial implements AfterContentInit {
  protected readonly t = injectNeuralMessages();
  /** Main button icon name when closed. */
  readonly icon = input<string>('plus');
  /** Main button icon name when open. */
  readonly activeIcon = input<string>('x');
  /** FAB visual style theme. */
  readonly buttonVariant = input<'primary' | 'gemini' | 'secondary'>('primary');
  /** Item positioning layout type. */
  readonly type = input<'linear' | 'semi' | 'radial'>('linear');
  /**
   * Side to which the actions open. `start` and `end` follow the reading
   * direction; `left` and `right` are sides of the screen.
   */
  readonly direction = input<NSpeedDialDirection>('up');
  /** Radius in px for radial layout. */
  readonly radius = input(80, { transform: numberAttribute });
  /** Stagger transition delay step in milliseconds. */
  readonly stagger = input(80, { transform: numberAttribute });

  /** Closes the actions when the user presses outside of them. */
  readonly dismissable = input(true, { transform: booleanAttribute });

  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.quickActions);

  /** Whether the speed dial action list is open. */
  readonly open = model(false);

  readonly items = contentChildren(NSpeedDialItem);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');

  constructor() {
    effect(() => {
      this.open();
      this.type();
      this.direction();
      this.radius();
      this.stagger();
      this.items();
      this.updateChildren();
    });
  }

  ngAfterContentInit(): void {
    this.updateChildren();
  }

  toggle(): void {
    this.open.set(!this.open());
  }

  protected closeFromKeyboard(event: Event): void {
    if (this.open()) {
      event.stopPropagation();
      this.close();
    }
  }

  protected closeOutside(event: Event): void {
    if (
      this.dismissable() &&
      this.open() &&
      !this.host.nativeElement.contains(event.target as Node | null)
    ) {
      this.open.set(false);
    }
  }

  /** Closes the actions. The focused one hides, so its focus must move. */
  private close(): void {
    this.open.set(false);
    this.trigger()?.nativeElement.focus();
  }

  private updateChildren(): void {
    const list = this.items();
    if (!list.length) {
      return;
    }
    const isOpen = this.open();
    const layout = this.type();
    const isRadial = layout === 'radial';
    const dir = this.direction();
    // The angles are for text from left to right, and the rest mirrors them.
    const toLeft = dir === 'left' || dir === 'start';
    const toRight = dir === 'right' || dir === 'end';
    const mirror =
      dir === 'left' || dir === 'right' ? '' : ' * var(--n-dir, 1)';
    const radVal = this.radius();
    const delayStep = this.stagger();

    list.forEach((item, index) => {
      item.radial.set(isRadial);
      item.pressed = () => this.close();

      // Set visibility state
      item.visible.set(isOpen);

      const delayMs = isOpen
        ? index * delayStep
        : (list.length - 1 - index) * delayStep;
      item.delay.set(`${delayMs}ms`);

      // 2. Calculate Radial Positions if type is radial
      if (isRadial) {
        const count = list.length;
        if (count === 1) {
          const angle =
            dir === 'up' ? 90 : dir === 'down' ? 270 : toLeft ? 180 : 0;
          const rad = (angle * Math.PI) / 180;
          const x = Math.round(radVal * Math.cos(rad));
          const y = Math.round(radVal * Math.sin(rad));
          item.transformStyle.set(
            isOpen
              ? `translate(calc(-50% + ${x}px${mirror}), calc(-50% - ${y}px)) scale(1)`
              : `translate(-50%, -50%) scale(0.8)`,
          );
        } else {
          // Map directions to start and end angles
          let startAngle = 180;
          let endAngle = 0;
          if (dir === 'down') {
            startAngle = 180;
            endAngle = 360;
          } else if (toLeft) {
            startAngle = 90;
            endAngle = 270;
          } else if (toRight) {
            startAngle = 90;
            endAngle = -90;
          }

          const delta = (endAngle - startAngle) / (count - 1);
          const angle = startAngle + index * delta;
          const rad = (angle * Math.PI) / 180;
          const x = Math.round(radVal * Math.cos(rad));
          const y = Math.round(radVal * Math.sin(rad));

          item.transformStyle.set(
            isOpen
              ? `translate(calc(-50% + ${x}px${mirror}), calc(-50% - ${y}px)) scale(1)`
              : `translate(-50%, -50%) scale(0.8)`,
          );
        }
      } else {
        // Clear transformStyle so linear CSS overrides can take place
        item.transformStyle.set(null);
      }
    });
  }
}
