import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
} from '@angular/core';
import {
  groupByDay,
  type NCalendarDate,
} from '@neuralangular/angular-scheduler/core';

import type {
  NSchedulerDayContext,
  NSchedulerEmptyContext,
} from '../directives/scheduler-templates.directive.js';
import { injectNSchedulerMessages } from '../i18n/scheduler-messages.provider.js';
import { NSchedulerEventButton } from './event.component.js';
import {
  NSchedulerViewBase,
  provideSchedulerView,
} from './scheduler-view.directive.js';

/** Agenda view: a list of the days that have events, or of every day. */
@Component({
  selector: 'n-scheduler-agenda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NSchedulerEventButton],
  providers: [provideSchedulerView(forwardRef(() => NSchedulerAgenda))],
  template: `
    <ng-template #nothing let-date>
      @if (templates.empty(); as custom) {
        <ng-container
          [ngTemplateOutlet]="custom.template"
          [ngTemplateOutletContext]="emptyOf(date)"
        />
      } @else {
        {{ emptyOf(date).label }}
      }
    </ng-template>
    @if (store.view() === name) {
      <div
        class="ns-agenda"
        data-slot="scheduler-agenda"
        role="group"
        tabindex="0"
        [attr.aria-label]="store.title()"
      >
        @for (day of days(); track day.date) {
          <section
            class="ns-agenda__day"
            [attr.data-today]="day.header.today ? '' : null"
          >
            <h3 class="ns-agenda__date" data-slot="scheduler-header-cell">
              @if (templates.dayHeader(); as custom) {
                <ng-container
                  [ngTemplateOutlet]="custom.template"
                  [ngTemplateOutletContext]="day.header"
                />
              } @else {
                {{ store.format().fullDate(day.date) }}
              }
            </h3>
            <ul class="ns-list">
              @for (span of day.spans; track span.event.id) {
                <li>
                  <button
                    nsEvent
                    variant="row"
                    [span]="span"
                    [view]="name"
                    [continuesBefore]="span.startDate < day.date"
                    [continuesAfter]="span.lastDate > day.date"
                    [template]="templates.event()"
                  ></button>
                </li>
              } @empty {
                <li class="ns-agenda__free">
                  @if (store.createsOn(day.date)) {
                    <button
                      #free
                      type="button"
                      class="ns-agenda__add"
                      data-slot="scheduler-add"
                      aria-haspopup="dialog"
                      [attr.aria-label]="
                        t.createOn(store.format().fullDate(day.date))
                      "
                      (click)="store.createOn(day.date, free)"
                    >
                      <ng-container
                        [ngTemplateOutlet]="nothing"
                        [ngTemplateOutletContext]="{ $implicit: day.date }"
                      />
                    </button>
                  } @else {
                    <ng-container
                      [ngTemplateOutlet]="nothing"
                      [ngTemplateOutletContext]="{ $implicit: day.date }"
                    />
                  }
                </li>
              }
            </ul>
          </section>
        } @empty {
          <div class="ns-agenda__empty">
            <ng-container
              [ngTemplateOutlet]="nothing"
              [ngTemplateOutletContext]="{ $implicit: null }"
            />
          </div>
        }
      </div>
    }
  `,
})
export class NSchedulerAgenda extends NSchedulerViewBase {
  /** Name of the view. */
  override readonly name = 'agenda';
  protected readonly t = injectNSchedulerMessages();

  protected readonly days = computed(() =>
    groupByDay(this.store.visibleSpans(), this.store.range().days, {
      emptyDays: this.store.showsEmptyDays(),
    }).map(({ date, spans }) => ({
      date,
      spans,
      header: {
        $implicit: date,
        view: this.name,
        label: this.store.format().dayNumber(date),
        today: date === this.store.today(),
        outside: false,
        eventCount: this.store.countEvents(spans),
      } satisfies NSchedulerDayContext,
    })),
  );

  protected emptyOf(date: NCalendarDate | null): NSchedulerEmptyContext {
    return {
      $implicit: date,
      view: this.name,
      label: date === null ? this.t.noEvents : this.t.noEventsOfDay,
    };
  }
}
