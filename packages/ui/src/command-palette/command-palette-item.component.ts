import {
  APP_ID,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  input,
  output,
  signal,
} from '@angular/core';

import { NMatchText } from '../forms/match-text.component.js';
import { NIcon } from '../icon/icon.component.js';

const COMMAND_PALETTE_ITEM_IDS = new InjectionToken(
  'Neural command palette item IDs',
  { providedIn: 'root', factory: () => ({ next: 0 }) },
);

/** One command of an `n-command-palette`. */
@Component({
  selector: 'n-command-palette-item',
  standalone: true,
  imports: [NIcon, NMatchText],
  template: `
    @if (visible()) {
      <div
        class="cmd-item"
        role="option"
        [id]="id"
        [attr.aria-selected]="active()"
        [class.on]="active()"
        (click)="triggerAction()"
      >
        @if (icon()) {
          <n-icon [name]="icon()!" class="cmd-item__icon" size="sm" [style.color]="iconColor() ?? null" />
        }
        <div class="cmd-item__body">
          <div class="cmd-item__title"><n-match-text [text]="label()" [query]="query()" /></div>
          @if (description()) {
            <div class="cmd-item__desc"><n-match-text [text]="description()!" [query]="query()" /></div>
          }
        </div>
        @if (shortcut()) {
          <kbd class="cmd-kb"><bdi dir="ltr">{{ shortcut() }}</bdi></kbd>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .cmd-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 8px;
        cursor: pointer;
        transition: background 120ms;
        box-sizing: border-box;
        min-height: var(--n-touch-target, auto);
      }

      /* The pointer moves the same highlight as the arrow keys. */
      .cmd-item.on {
        background: linear-gradient(calc(90deg * var(--n-dir, 1)), color-mix(in srgb, var(--n-color-primary) 10%, transparent), color-mix(in srgb, var(--n-color-secondary) 6%, transparent), transparent);
      }

      .cmd-item__icon {
        flex-shrink: 0;
        width: 13px;
        height: 13px;
      }

      .cmd-item__body {
        flex: 1;
        min-width: 0;
      }

      .cmd-item__title {
        font-size: 13px;
        color: var(--n-text-1);
        line-height: 1.4;
      }

      .cmd-item__desc {
        font-size: 10.5px;
        color: var(--n-text-3);
        margin-top: 1px;
        line-height: 1.3;
      }

      .cmd-kb {
        font-family: var(--n-font-mono);
        font-size: 9.5px;
        padding: 2px 6px;
        border-radius: 5px;
        background: rgb(var(--n-ink) / 0.06);
        border: 1px solid var(--n-border-2);
        color: var(--n-text-3);
        white-space: nowrap;
        flex-shrink: 0;
        line-height: 1;
      }
    `,
  ],
})
export class NCommandPaletteItem {
  readonly id = `n-command-palette-item-${inject(APP_ID)}-${++inject(COMMAND_PALETTE_ITEM_IDS).next}`;

  /** Identifies the command in the emitted events. */
  readonly value = input.required<string>();
  /** Text of the command, also used by the search. */
  readonly label = input.required<string>();
  /** Secondary text of the command. */
  readonly description = input<string | undefined>(undefined);
  /** Icon name shown before the label. */
  readonly icon = input<string | undefined>(undefined);
  /** CSS color of the icon. */
  readonly iconColor = input<string | undefined>(undefined);
  /** Keyboard shortcut to display. It does not register the shortcut. */
  readonly shortcut = input<string | undefined>(undefined);

  /** Emitted when the user runs this command. */
  readonly trigger = output<{ value: string; label: string }>();

  readonly element =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly query = signal('');
  readonly visible = signal(true);
  readonly active = signal(false);

  triggerAction(): void {
    this.trigger.emit({ value: this.value(), label: this.label() });
  }
}
