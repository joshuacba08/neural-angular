import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';

import type { NSchedulerItem } from '../store/scheduler.store.js';

/** A menu with what people can do. The arrow keys go over its items. */
@Component({
  selector: 'ns-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'menu',
    class: 'ns-panel ns-menu',
    'data-slot': 'scheduler-menu',
    '(keydown)': 'onKeydown($event)',
    '(contextmenu)': '$event.preventDefault()',
  },
  template: `
    @for (item of items(); track item.id) {
      <button
        type="button"
        class="ns-menu__item"
        [attr.role]="item.checked === undefined ? 'menuitem' : 'menuitemradio'"
        [attr.aria-checked]="item.checked"
        [attr.tabindex]="$index === start() ? 0 : -1"
        [attr.data-danger]="item.danger ? '' : null"
        [attr.aria-keyshortcuts]="item.shortcut || null"
        (click)="chosen.emit(item)"
      >
        <span>{{ item.title }}</span>
        @if (item.checked) {
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        }
        @if (item.shortcut) {
          <kbd aria-hidden="true">{{ item.shortcut }}</kbd>
        }
      </button>
    }
  `,
})
export class NSchedulerMenu {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  readonly items = input.required<readonly NSchedulerItem[]>();
  readonly chosen = output<NSchedulerItem>();
  readonly closed = output<void>();

  /** The focus starts in the current one, or in the first one. */
  protected readonly start = computed(() =>
    Math.max(
      0,
      this.items().findIndex(({ checked }) => checked),
    ),
  );

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const buttons = [
      ...this.host.querySelectorAll<HTMLElement>('.ns-menu__item'),
    ];
    const index = buttons.indexOf(event.target as HTMLElement);
    let next: HTMLElement | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = buttons[(index + 1) % buttons.length];
        break;
      case 'ArrowUp':
        next = buttons.at(index <= 0 ? -1 : index - 1);
        break;
      case 'Home':
        next = buttons[0];
        break;
      case 'End':
        next = buttons.at(-1);
        break;
      case 'Tab':
        event.preventDefault();
        this.closed.emit();
        return;
      default: {
        // A letter goes to the next item that starts with it.
        if (event.key.length !== 1 || event.key === ' ') return;
        const letter = event.key.toLowerCase();
        next = [...buttons.slice(index + 1), ...buttons].find((button) =>
          button.textContent!.trim().toLowerCase().startsWith(letter),
        );
      }
    }
    if (!next) return;
    event.preventDefault();
    next.focus();
  }
}
