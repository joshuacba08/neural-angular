import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  CdkConnectedOverlay,
  type ConnectedPosition,
} from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  viewChild,
} from '@angular/core';
import {
  compareSpans,
  type NSchedulerEvent,
  type NSchedulerRange,
  type NSchedulerScope,
} from '@neuralangular/angular-scheduler/core';

import { NSchedulerCarry } from '../directives/carry.directive.js';
import type {
  NSchedulerCreateContext,
  NSchedulerDetailsContext,
} from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import {
  type NSchedulerItem,
  NSchedulerStore,
} from '../store/scheduler.store.js';
import { provideHostDirection } from '../utils/direction.js';
import { eventColor } from '../utils/event-color.js';
import { NSchedulerEventButton } from './event.component.js';
import { NSchedulerMenu } from './menu.component.js';
import { NSchedulerResourceFilter } from './resource-filter.component.js';
import { NSchedulerSearch } from './search.component.js';
import { NSchedulerUndo } from './undo.component.js';

const POSITIONS: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'top',
    offsetX: 0,
  },
  { originX: 'start', originY: 'top', overlayX: 'end', overlayY: 'top' },
  {
    originX: 'center',
    originY: 'bottom',
    overlayX: 'center',
    overlayY: 'top',
    offsetY: 6,
  },
  {
    originX: 'center',
    originY: 'top',
    overlayX: 'center',
    overlayY: 'bottom',
    offsetY: -6,
  },
];

/** Under the pointer, like the menus of the computer. */
const MENU_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
];

/** Under the button that opens it. */
const DROPDOWN_POSITIONS: ConnectedPosition[] = MENU_POSITIONS.map(
  (position) => ({
    ...position,
    offsetY: position.originY === 'bottom' ? 6 : -6,
  }),
);

/** A list that hangs from a button of the toolbar, and then around it. */
const FILTER_POSITIONS: ConnectedPosition[] = [
  DROPDOWN_POSITIONS[0]!,
  DROPDOWN_POSITIONS[2]!,
  ...POSITIONS,
];

/** Over the event. */
const RENAME_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'top' },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'top' },
];

const ICONS = {
  time: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 5v3.2l2 1.3',
  series:
    'M2.5 7.5V7a3 3 0 0 1 3-3h7.5M11 1.8 13.2 4 11 6.2M13.5 8.5V9a3 3 0 0 1-3 3H3M5 9.8 2.8 12 5 14.2',
  category: 'M2.5 3v4.6l6 6L13.3 8.8 7.3 2.5H3ZM5.2 5.2v.1',
  resource: 'M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 13.5a5 5 0 0 1 10 0',
  conflict: 'M8 2.5 14.5 13.5H1.5ZM8 6.5v3.2M8 11.6v.2',
};

/** The details of an event, the events without a place, and the announcements. */
@Component({
  selector: 'ns-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CdkConnectedOverlay,
    CdkTrapFocus,
    NgTemplateOutlet,
    NSchedulerCarry,
    NSchedulerEventButton,
    NSchedulerMenu,
    NSchedulerResourceFilter,
    NSchedulerSearch,
    NSchedulerUndo,
  ],
  providers: [provideHostDirection()],
  template: `
    <ng-template #lineTemplate let-line>
      <p class="ns-panel__line" [attr.data-icon]="line.icon">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path [attr.d]="icons[line.icon]" />
        </svg>
        <span>{{ line.text }}</span>
      </p>
    </ng-template>
    <div class="ns-sr-only" role="status">{{ store.announcement() }}</div>
    <ns-undo />
    @if (content(); as panel) {
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="true"
        [cdkConnectedOverlayOrigin]="panel.origin"
        [cdkConnectedOverlayPositions]="
          panel.kind === 'resources' || panel.kind === 'search'
            ? filterPositions
            : positions
        "
        [cdkConnectedOverlayPush]="true"
        [cdkConnectedOverlayViewportMargin]="8"
        (overlayOutsideClick)="closeOutside($event, panel.origin)"
        (detach)="store.closePanel()"
      >
        <!-- Another event starts with the focus in its own panel. -->
        @for (key of [panel.key]; track key) {
          <div
            class="ns-panel"
            role="dialog"
            aria-modal="true"
            [attr.data-carrying]="
              panel.kind === 'more' && store.edit() ? '' : null
            "
            cdkTrapFocus
            cdkTrapFocusAutoCapture
            [attr.data-slot]="'scheduler-' + panel.kind"
            [class]="panel.theme"
            [attr.aria-label]="panel.title"
            [style.--ns-event]="panel.color"
          >
            <header class="ns-panel__header">
              <div>
                <h3 class="ns-panel__title">{{ panel.title }}</h3>
                @for (line of panel.lines; track line.icon) {
                  <ng-container
                    [ngTemplateOutlet]="lineTemplate"
                    [ngTemplateOutletContext]="{ $implicit: line }"
                  />
                }
              </div>
              <button
                type="button"
                class="ns-button ns-button--icon"
                [attr.aria-label]="t.close"
                (click)="store.closePanel()"
              >
                <svg
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                  aria-hidden="true"
                >
                  <path d="m4 4 8 8m0-8-8 8" />
                </svg>
              </button>
            </header>
            @if (panel.details; as context) {
              @if (store.templates.details(); as custom) {
                <div class="ns-panel__body">
                  <ng-container
                    [ngTemplateOutlet]="custom.template"
                    [ngTemplateOutletContext]="context"
                  />
                </div>
              }
            }
            @if (panel.items.length > 0) {
              <div class="ns-panel__items">
                @for (item of panel.items; track item.id) {
                  <button
                    type="button"
                    class="ns-button ns-button--outline"
                    [attr.data-danger]="item.danger ? '' : null"
                    (click)="store.runItem(item, panel.origin)"
                  >
                    {{ item.title }}
                  </button>
                }
              </div>
            }
            @if (panel.range; as range) {
              @if (store.templates.create(); as custom) {
                <div class="ns-panel__body">
                  <ng-container
                    [ngTemplateOutlet]="custom.template"
                    [ngTemplateOutletContext]="createOf(range)"
                  />
                </div>
              } @else {
                <form
                  class="ns-create"
                  (submit)="
                    $event.preventDefault();
                    store.create(name.value, chosenCategory())
                  "
                >
                  <input
                    #name
                    cdkFocusInitial
                    class="ns-create__title"
                    autocomplete="off"
                    enterkeyhint="done"
                    [attr.aria-label]="t.titleField"
                    [placeholder]="t.addTitle"
                  />
                  @if (store.categories().length > 0) {
                    <div
                      class="ns-create__categories"
                      role="group"
                      [attr.aria-label]="t.categories"
                    >
                      @for (category of store.categories(); track category.id) {
                        <button
                          type="button"
                          class="ns-button ns-create__category"
                          [attr.aria-pressed]="chosenCategory() === category.id"
                          [style.--ns-event]="color(category.color)"
                          (click)="pickedCategory.set(category.id)"
                        >
                          {{ category.title }}
                        </button>
                      }
                    </div>
                  }
                  <div class="ns-create__end">
                    @for (
                      action of store.createActions(range);
                      track action.id
                    ) {
                      <button
                        type="button"
                        class="ns-button"
                        (click)="store.createWith(action.id, name.value)"
                      >
                        {{ action.title }}
                      </button>
                    }
                    <button type="submit" class="ns-button ns-button--primary">
                      {{ t.save }}
                    </button>
                  </div>
                </form>
              }
            }
            @if (panel.kind === 'scope') {
              <div class="ns-panel__actions">
                @for (scope of scopes; track scope) {
                  <button
                    type="button"
                    class="ns-button"
                    [attr.cdkFocusInitial]="$first ? '' : null"
                    (click)="store.chooseScope(scope)"
                  >
                    {{ t.scopes[scope] }}
                  </button>
                }
              </div>
            }
            @if (panel.kind === 'search') {
              <ns-search />
            }
            @if (panel.kind === 'resources') {
              <ns-resource-filter />
            }
            @if (panel.spans.length > 0) {
              <ul class="ns-list ns-panel__list" [nsCarry]="panel.cell">
                @for (span of panel.spans; track span.event.id) {
                  <li>
                    <button
                      nsEvent
                      variant="row"
                      [span]="span"
                      [view]="store.view()"
                      [carried]="panel.cell !== null"
                    ></button>
                  </li>
                }
              </ul>
            }
          </div>
        }
      </ng-template>
    }
    @if (menu(); as panel) {
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="true"
        [cdkConnectedOverlayOrigin]="panel.at ?? panel.origin"
        [cdkConnectedOverlayPositions]="
          panel.at ? menuPositions : dropdownPositions
        "
        [cdkConnectedOverlayPush]="true"
        [cdkConnectedOverlayViewportMargin]="8"
        (overlayOutsideClick)="closeOutside($event, panel.origin)"
        [cdkConnectedOverlayDisableClose]="true"
        (overlayKeydown)="closeWithEscape($event)"
      >
        @for (key of [panel]; track key) {
          <ns-menu
            cdkTrapFocus
            cdkTrapFocusAutoCapture
            [class]="panel.theme"
            [attr.aria-label]="panel.title"
            [items]="panel.items"
            (chosen)="store.runItem($event, panel.origin)"
            (closed)="store.closePanel()"
          />
        }
      </ng-template>
    }
    @if (rename(); as panel) {
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="true"
        [cdkConnectedOverlayOrigin]="panel.origin"
        [cdkConnectedOverlayPositions]="renamePositions"
        [cdkConnectedOverlayPush]="true"
        [cdkConnectedOverlayViewportMargin]="8"
        (overlayOutsideClick)="saveTitle()"
        [cdkConnectedOverlayDisableClose]="true"
        (overlayKeydown)="closeWithEscape($event)"
      >
        <form
          class="ns-panel ns-rename"
          data-slot="scheduler-rename"
          cdkTrapFocus
          cdkTrapFocusAutoCapture
          [class]="panel.theme"
          [style.--ns-event]="panel.color"
          [style.min-inline-size.px]="panel.width"
          (submit)="$event.preventDefault(); saveTitle()"
        >
          <input
            #title
            class="ns-rename__input"
            autocomplete="off"
            enterkeyhint="done"
            [attr.aria-label]="t.titleField"
            [value]="panel.title"
            (focus)="title.select()"
          />
        </form>
      </ng-template>
    }
    @if (hover(); as panel) {
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOpen]="true"
        [cdkConnectedOverlayOrigin]="panel.origin"
        [cdkConnectedOverlayPositions]="positions"
        [cdkConnectedOverlayPush]="true"
        [cdkConnectedOverlayViewportMargin]="8"
        (detach)="store.hideHover()"
      >
        <!-- Screen readers and the keyboard have the same in the details. -->
        <div
          class="ns-panel ns-hover"
          data-slot="scheduler-hover"
          aria-hidden="true"
          [class]="panel.theme"
          [style.--ns-event]="panel.color"
          (pointerenter)="store.keepHover()"
          (pointerleave)="store.leaveHover()"
        >
          <header class="ns-panel__header">
            <div>
              <p class="ns-panel__title">{{ panel.title }}</p>
              @for (line of panel.lines; track line.icon) {
                <ng-container
                  [ngTemplateOutlet]="lineTemplate"
                  [ngTemplateOutletContext]="{ $implicit: line }"
                />
              }
            </div>
          </header>
        </div>
      </ng-template>
    }
  `,
})
export class NSchedulerPanelLayer {
  protected readonly store = inject(NSchedulerStore);
  protected readonly t = injectNSchedulerMessages();
  protected readonly positions = POSITIONS;
  protected readonly menuPositions = MENU_POSITIONS;
  protected readonly dropdownPositions = DROPDOWN_POSITIONS;
  protected readonly filterPositions = FILTER_POSITIONS;
  protected readonly renamePositions = RENAME_POSITIONS;
  protected readonly scopes: readonly NSchedulerScope[] = [
    'one',
    'following',
    'all',
  ];
  protected readonly icons: Record<string, string> = ICONS;
  protected readonly color = eventColor;
  /** Category that the person chose for the new event. */
  protected readonly pickedCategory = linkedSignal<string | null>(() => {
    this.store.panel();
    return null;
  });
  protected readonly chosenCategory = computed(
    () => this.pickedCategory() ?? this.store.categories()[0]?.id ?? null,
  );
  private readonly close = () => this.store.closePanel();

  /**
   * The state closes the overlay. If the overlay closes itself, one that opens
   * in the same moment does not show.
   */
  protected closeWithEscape(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    this.store.closePanel();
  }

  /** The button that opened it closes it by itself. */
  protected closeOutside(event: MouseEvent, origin: HTMLElement): void {
    // In some systems, the menu opens before the right button goes up.
    if (event.type === 'auxclick' && event.button === 2) return;
    const pressed = origin.contains(event.target as Node);
    if (pressed && origin.hasAttribute('data-ns-dropdown')) return;
    this.store.closePanel();
  }

  private readonly titleField =
    viewChild<ElementRef<HTMLInputElement>>('title');

  protected saveTitle(): void {
    this.store.rename(this.titleField()?.nativeElement.value ?? '');
  }

  protected readonly menu = computed(() => {
    const panel = this.store.panel();
    return panel?.kind === 'menu'
      ? { ...panel, theme: themeOf(panel.origin) }
      : null;
  });

  protected readonly rename = computed(() => {
    const panel = this.store.panel();
    if (panel?.kind !== 'rename') return null;
    const { event, origin } = panel;
    return {
      origin,
      theme: themeOf(origin),
      title: event.title,
      color: eventColor(this.store.colorOf(event)),
      width: origin.offsetWidth,
    };
  });

  protected readonly hover = computed(() => {
    const hover = this.store.hover();
    if (!hover) return null;
    const { event, origin } = hover;
    const details = this.detailsOf(event);
    return {
      origin,
      theme: themeOf(origin),
      title: event.title,
      color: eventColor(this.store.colorOf(event)),
      lines: this.linesOf(event, details),
    };
  });

  protected createOf(range: NSchedulerRange): NSchedulerCreateContext {
    return {
      $implicit: range,
      when: this.store.format().range(range),
      categories: this.store.categories(),
      save: (title, categoryId) => this.store.create(title, categoryId ?? null),
      close: this.close,
    };
  }

  private linesOf(event: NSchedulerEvent, details: NSchedulerDetailsContext) {
    return [
      { icon: 'time', text: details.when },
      { icon: 'series', text: details.recurrence },
      { icon: 'category', text: details.categories },
      { icon: 'resource', text: details.resources },
      { icon: 'conflict', text: this.conflictText(event) },
    ].filter(({ text }) => text);
  }

  private detailsOf(event: NSchedulerEvent): NSchedulerDetailsContext {
    return {
      $implicit: event,
      when: this.store.format().event(event),
      resources: this.store.resourceNames(event),
      categories: this.store.categoryNames(event),
      recurrence: this.store.describeRecurrence(event),
      conflicts: this.store.conflictsOf(event),
      close: this.close,
    };
  }

  private conflictText(event: NSchedulerEvent): string {
    const titles = this.store.conflictsOf(event).map(({ title }) => title);
    return titles.length > 0 ? this.t.conflict(titles.join(', ')) : '';
  }

  protected readonly content = computed(() => {
    const panel = this.store.panel();
    if (!panel || panel.kind === 'menu' || panel.kind === 'rename') return null;
    const format = this.store.format();
    const { kind, origin } = panel;
    const theme = themeOf(origin);
    const items: NSchedulerItem[] = [];
    if (kind === 'details') {
      const { event } = panel;
      const details = this.detailsOf(event);
      return {
        kind,
        origin,
        theme,
        key: event.id,
        title: event.title,
        lines: this.linesOf(event, details),
        color: eventColor(this.store.colorOf(event)),
        range: null,
        details,
        items: this.store.itemsFor(event, {
          resource: origin.dataset['resourceId'] ?? null,
          withSelected: false,
        }),
        cell: null,
        spans: [],
      };
    }
    if (kind === 'resources' || kind === 'search') {
      return {
        kind,
        origin,
        theme,
        key: kind,
        title: kind === 'search' ? this.t.search : this.t.resources,
        lines: [],
        range: null,
        color: null,
        details: null,
        items,
        cell: null,
        spans: [],
      };
    }
    if (kind === 'create') {
      return {
        kind,
        origin,
        theme,
        key: format.range(panel.range),
        title: this.t.createEvent,
        lines: [{ icon: 'time', text: format.range(panel.range) }],
        range: panel.range,
        color: null,
        details: null,
        items,
        cell: null,
        spans: [],
      };
    }
    if (kind === 'scope') {
      const edit = this.store.edit();
      if (!edit) return null;
      const { event, next } = edit;
      return {
        kind,
        origin,
        theme,
        key: kind,
        title: this.t.scopeTitle(event.title),
        lines: [{ icon: 'time', text: format.event(next) }],
        range: null,
        color: null,
        details: null,
        items,
        cell: null,
        spans: [],
      };
    }
    const name = this.store.resourceTitle(panel.resource);
    const day = format.fullDate(panel.date);
    return {
      kind,
      origin,
      theme,
      key: `${panel.date} ${panel.resource}`,
      title: name ? `${name}, ${day}` : day,
      lines: [],
      range: null,
      color: null,
      details: null,
      items,
      // The year does not show where the event would go.
      cell:
        this.store.layout() === 'months'
          ? null
          : { date: panel.date, minutes: null, resource: panel.resource },
      spans: this.store.spansOn(panel.date, panel.resource).sort(compareSpans),
    };
  });
}

/** The panel is at the end of the page, out of the theme of the scheduler. */
function themeOf(origin: HTMLElement): string {
  const light = origin
    .closest('[data-n-theme], .n-theme-light, .n-theme-dark')
    ?.matches('[data-n-theme="light"], .n-theme-light');
  return light ? 'n-theme-light' : 'n-theme-dark';
}
