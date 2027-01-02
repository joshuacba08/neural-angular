import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';

import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { eventColor } from '../utils/event-color.js';

/** How many events the list shows. */
const LIMIT = 50;

/** The field to find events, and the ones that it found. */
@Component({
  selector: 'ns-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ns-search', '(keydown)': 'onKeydown($event)' },
  template: `
    <input
      #field
      cdkFocusInitial
      type="search"
      class="ns-search__field"
      autocomplete="off"
      enterkeyhint="search"
      [attr.aria-label]="t.search"
      [placeholder]="t.searchHint"
      (input)="text.set(field.value)"
      (keydown.enter)="open(0)"
    />
    <p class="ns-search__count" role="status">
      @if (text().trim()) {
        {{ found().length === 0 ? t.noResults : t.eventCount(found().length) }}
      }
    </p>
    @if (shown().length > 0) {
      <ul class="ns-list ns-search__list">
        @for (item of shown(); track item.event.id) {
          <li>
            <button
              type="button"
              class="ns-search__result"
              [style.--ns-event]="color(item.color)"
              (click)="open($index)"
            >
              <span class="ns-search__title">{{ item.event.title }}</span>
              <span class="ns-search__when">{{ item.when }}</span>
            </button>
          </li>
        }
      </ul>
    }
  `,
})
export class NSchedulerSearch {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly color = eventColor;
  protected readonly text = signal('');
  protected readonly found = computed(() => this.store.search(this.text()));
  protected readonly shown = computed(() => this.found().slice(0, LIMIT));

  protected open(index: number): void {
    const item = this.shown()[index];
    if (item) this.store.showEvent(item.event);
  }

  protected onKeydown(key: KeyboardEvent): void {
    if (key.key !== 'ArrowDown' && key.key !== 'ArrowUp') return;
    const stops = [
      ...this.host.querySelectorAll<HTMLElement>('input, .ns-search__result'),
    ];
    const index = stops.indexOf(key.target as HTMLElement);
    const next = stops[index + (key.key === 'ArrowDown' ? 1 : -1)];
    key.preventDefault();
    next?.focus();
  }
}
