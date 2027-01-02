import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import {
  isOccurrence,
  type NSchedulerSpan,
  type NSchedulerView,
  openingsLeft,
} from '@neuralangular/angular-scheduler/core';

import type {
  NSchedulerEventContext,
  NSchedulerEventTemplate,
} from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerStore } from '../store/scheduler.store.js';
import { eventColor } from '../utils/event-color.js';

/** The button of an event, in every view. */
@Component({
  selector: 'button[nsEvent]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    type: 'button',
    class: 'ns-event',
    'data-slot': 'scheduler-event',
    '[attr.data-view]': 'view()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-event-id]': 'preview() ? null : span().event.id',
    '[attr.data-resource-id]': 'preview() ? null : resource()',
    '[attr.data-preview]': "preview() ? '' : null",
    '[attr.data-not-allowed]': "preview() === 'not-allowed' ? '' : null",
    '[attr.data-dragging]': "dragging() ? '' : null",
    '[attr.data-editable]': "movable() || resizable() ? '' : null",
    '[attr.aria-keyshortcuts]': 'shortcuts()',
    '[attr.data-past]': "past() ? '' : null",
    '[attr.data-opening]': "opening() ? '' : null",
    '[attr.data-conflict]': "conflict() ? '' : null",
    '[attr.aria-disabled]': 'full() ? true : null',
    '[attr.data-continues-before]': "continuesBefore() ? '' : null",
    '[attr.data-continues-after]': "continuesAfter() ? '' : null",
    '[style.--ns-event]': 'color()',
    '[attr.aria-label]': 'label()',
    '[attr.aria-haspopup]':
      "store.opensDetails() && !opening() ? 'dialog' : null",
    '[attr.data-selected]': "selected() ? '' : null",
    '(click)': 'activate($event)',
    '(contextmenu)': 'openMenu($event)',
    '(keydown)': 'onKeydown($event)',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointerleave)': 'store.leaveHover()',
  },
  template: `
    @if (!opening() && template(); as custom) {
      <ng-container
        [ngTemplateOutlet]="custom.template"
        [ngTemplateOutletContext]="context()"
      />
    } @else {
      @if (conflict()) {
        <svg class="ns-event__icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 2.5 14.5 13.5H1.5ZM8 6.5v3.2M8 11.6v.2" />
        </svg>
      }
      <span class="ns-event__title">{{ span().event.title }}</span>
      @if (shownTime(); as time) {
        <span class="ns-event__time">{{ time }}</span>
      }
      @if (places(); as text) {
        <span class="ns-event__time">{{ text }}</span>
      }
      @if (repeats() && variant() !== 'chip' && variant() !== 'bar') {
        <svg
          class="ns-event__icon ns-event__icon--series"
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <path
            d="M2.5 7.5V7a3 3 0 0 1 3-3h7.5M11 1.8 13.2 4 11 6.2M13.5 8.5V9a3 3 0 0 1-3 3H3M5 9.8 2.8 12 5 14.2"
          />
        </svg>
      }
      @if (variant() === 'row' && more()) {
        <span class="ns-event__resources">{{ more() }}</span>
      }
    }
    @if (resizable()) {
      @if (!continuesBefore()) {
        <span class="ns-event__edge" data-ns-edge="start"></span>
      }
      @if (!continuesAfter()) {
        <span class="ns-event__edge" data-ns-edge="end"></span>
      }
    }
  `,
})
export class NSchedulerEventButton {
  protected readonly store = inject(NSchedulerStore);
  private readonly t = injectNSchedulerMessages();
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  readonly span = input.required<NSchedulerSpan>();
  readonly view = input.required<NSchedulerView>();
  /** `bar` covers days, `chip` is one line, `block` takes its time, `row` is in a list. */
  readonly variant = input.required<'bar' | 'chip' | 'block' | 'row'>();
  /** Resource of the place where the event is, or `null`. */
  readonly resource = input<string | null>(null);
  readonly continuesBefore = input(false);
  readonly continuesAfter = input(false);
  /** Shows where the event would go, while a person moves or resizes it. */
  readonly preview = input<'allowed' | 'not-allowed' | undefined>();
  readonly template = input<NSchedulerEventTemplate | undefined>();
  /** Whether it can go from a list to the grid. */
  readonly carried = input(false);

  protected readonly color = computed(() =>
    eventColor(this.full() ? 'neutral' : this.store.colorOf(this.span().event)),
  );
  /** What people can book here, when it is not an event. */
  protected readonly opening = computed(() =>
    this.store.openingOf(this.span().event),
  );
  protected readonly full = computed(() => {
    const opening = this.opening();
    return opening !== undefined && openingsLeft(opening) === 0;
  });
  /** Places that are left. With only one, its title is enough. */
  protected readonly places = computed(() => {
    const opening = this.opening();
    if (!opening) return '';
    if (this.full()) return this.t.full;
    return (opening.capacity ?? 1) > 1
      ? this.t.openingsLeft(openingsLeft(opening))
      : '';
  });
  protected readonly repeats = computed(
    () => !this.opening() && isOccurrence(this.span().event),
  );
  private readonly conflicts = computed(() =>
    this.preview() || this.opening()
      ? []
      : this.store.conflictsOf(this.span().event),
  );
  protected readonly conflict = computed(() => this.conflicts().length > 0);
  protected readonly resources = computed(() =>
    this.store.resourceNames(this.span().event),
  );
  protected readonly categories = computed(() =>
    this.store.categoryNames(this.span().event),
  );
  /** What a list has space for. */
  protected readonly more = computed(() =>
    [this.categories(), this.resources()].filter(Boolean).join(' · '),
  );
  protected readonly selected = computed(
    () => !this.preview() && this.store.isEventSelected(this.span().event),
  );
  /** Only the grids change events. */
  private readonly inGrid = computed(
    () => this.variant() !== 'row' && !this.preview(),
  );
  protected readonly movable = computed(
    () =>
      (this.inGrid() || this.carried()) &&
      this.store.canEdit(this.span().event, 'move'),
  );
  protected readonly resizable = computed(
    () =>
      this.inGrid() &&
      this.variant() !== 'chip' &&
      this.store.canEdit(this.span().event, 'resize'),
  );
  /** The time of the server would be old when the page arrives. */
  protected readonly past = computed(() => {
    const { end, allDay } = this.span().event;
    if (!this.store.live() || this.opening()) return false;
    return allDay ? end <= this.store.today() : end <= this.store.now();
  });
  protected readonly dragging = computed(
    () => this.inGrid() && this.store.movingIds().has(this.span().event.id),
  );
  protected readonly shortcuts = computed(() => {
    if (this.preview() || this.opening()) return null;
    const { event } = this.span();
    const keys = [
      ...(this.movable() ? ['M'] : []),
      ...(this.inGrid() && this.store.canEdit(event, 'resize') ? ['R'] : []),
      ...this.store
        .itemsFor(event, { resource: null, withSelected: false })
        .flatMap(({ shortcut }) => shortcut || []),
    ];
    return keys.join(' ') || null;
  });
  private readonly time = computed(() => {
    const { event } = this.span();
    return event.allDay
      ? ''
      : this.store.format().timeRange(event.start, event.end);
  });
  /** In the list of a day, only the part of that day. */
  private readonly timeOfDay = computed(() => {
    const { event } = this.span();
    const before = this.continuesBefore();
    const after = this.continuesAfter();
    const format = this.store.format();
    if (event.allDay || (before && after)) return this.t.allDay;
    if (before) return `– ${format.shortTime(event.end)}`;
    if (after) return `${format.shortTime(event.start)} –`;
    return this.time();
  });
  protected readonly shownTime = computed(() => {
    const { event, wholeDays } = this.span();
    const variant = this.variant();
    // Its place says the time, and the places that are left matter more.
    if (this.opening() && (variant === 'bar' || variant === 'block')) return '';
    switch (variant) {
      case 'bar':
        return wholeDays || event.allDay
          ? ''
          : this.store.format().shortTime(event.start);
      case 'chip':
        return event.allDay ? '' : this.store.format().shortTime(event.start);
      case 'row':
        return this.timeOfDay();
      default:
        return this.time();
    }
  });
  protected readonly label = computed(() => {
    const { event } = this.span();
    return [
      event.title,
      ...(event.allDay ? [this.t.allDay] : []),
      this.store.format().event(event),
      ...(this.places() ? [this.places()] : []),
      ...(this.categories() ? [this.categories()] : []),
      ...(this.resources() ? [this.resources()] : []),
      ...(this.selected() ? [this.t.eventSelected] : []),
      ...(this.repeats() ? [this.t.repeats] : []),
      ...(this.conflict()
        ? [
            this.t.conflict(
              this.conflicts()
                .map(({ title }) => title)
                .join(', '),
            ),
          ]
        : []),
      ...(this.continuesBefore() ? [this.t.continuesBefore] : []),
      ...(this.continuesAfter() ? [this.t.continuesAfter] : []),
    ].join(', ');
  });
  protected readonly context = computed(
    (): NSchedulerEventContext => ({
      $implicit: this.span().event,
      view: this.view(),
      time: this.time(),
      continuesBefore: this.continuesBefore(),
      continuesAfter: this.continuesAfter(),
      repeats: this.repeats(),
      conflict: this.conflict(),
      selected: this.selected(),
      categories: this.categories(),
    }),
  );

  protected activate(click: MouseEvent): void {
    const opening = this.opening();
    const { event } = this.span();
    if (opening) {
      if (!this.full()) this.store.activateOpening(opening, this.element);
      return;
    }
    if (this.store.selectsEvents()) {
      // With a finger, the first event comes from the details.
      const touch =
        (click as PointerEvent).pointerType === 'touch' &&
        this.store.selectedEvents().length > 0;
      if (click.ctrlKey || click.metaKey || click.shiftKey || touch) {
        this.store.toggleEvent(event);
        return;
      }
      this.store.clearSelectedEvents();
    }
    this.store.activateEvent(event, this.element);
  }

  protected openMenu(menu: MouseEvent): void {
    const { pointerType } = menu as PointerEvent;
    if (this.preview() || this.opening()) return;
    // A long press moves the event.
    if (pointerType === 'touch' && this.movable()) return;
    const byPointer = menu.button === 2 || pointerType === 'touch';
    const opened = this.store.openEventMenu(this.span().event, {
      resource: this.resource(),
      origin: this.element,
      at: byPointer ? { x: menu.clientX, y: menu.clientY } : null,
    });
    if (opened) menu.preventDefault();
  }

  protected onKeydown(key: KeyboardEvent): void {
    if (key.altKey || key.ctrlKey || key.metaKey) return;
    if (this.preview() || this.opening() || this.store.edit()) return;
    const { event } = this.span();
    if (key.key === 'Escape') {
      if (this.store.clearSelectedEvents()) key.preventDefault();
      return;
    }
    const resource = this.resource();
    const item = this.store
      .itemsFor(event, { resource, withSelected: true })
      .find(
        ({ shortcut }) =>
          shortcut && shortcut.toLowerCase() === key.key.toLowerCase(),
      );
    if (!item || key.repeat) return;
    key.preventDefault();
    item.run(this.element);
  }

  protected onPointerEnter(pointer: PointerEvent): void {
    if (pointer.pointerType !== 'mouse' || pointer.buttons > 0) return;
    if (this.preview() || this.opening()) return;
    this.store.showHover(this.span().event, this.element);
  }
}
