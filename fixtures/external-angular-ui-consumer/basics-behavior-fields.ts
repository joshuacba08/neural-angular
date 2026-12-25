import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NAppBar,
  NBindDirective,
  type NBindValue,
  NBottomNav,
  NBottomNavItem,
  NClassNamesDirective,
  NPaginator,
  NRadioGroup,
  type NRadioOption,
} from '@neuralangular/angular-ui';

/** Bars, paginator, radio group and binding directives in detail. */
@Component({
  selector: 'app-basics-behavior-fields',
  imports: [
    NAppBar,
    NBindDirective,
    NBottomNav,
    NBottomNavItem,
    NClassNamesDirective,
    NPaginator,
    NRadioGroup,
    ReactiveFormsModule,
  ],
  template: `
    <section aria-label="Basics behavior">
      <div style="width: 240px">
        <n-app-bar
          title="Production deployments of the team"
          subtitle="Updated two minutes ago by the pipeline"
          align="center"
          [headingLevel]="3"
          showBack
        />
      </div>

      <n-bottom-nav ariaLabel="Sections">
        <n-bottom-nav-item
          icon="home"
          label="Start"
          [badge]="120"
          [badgeMax]="99"
          badgeLabel="120 unread messages"
        />
        <n-bottom-nav-item
          icon="search"
          label="Find"
          [badge]="true"
          badgeLabel="New results"
        />
        <n-bottom-nav-item icon="user" label="Me" [badge]="false" />
      </n-bottom-nav>

      <n-paginator
        ariaLabel="Many pages"
        currentPageReportTemplate="{currentPage}/{totalPages} · page {currentPage} · {totalRecords} rows · {other}"
        [totalRecords]="12000"
        [rowsPerPageOptions]="[10, 20]"
        [disabled]="loading()"
        showJumpToPage
        [(first)]="first"
      />
      <output aria-label="First record">{{ first() }}</output>
      <button type="button" (click)="loading.set(!loading())">
        Toggle loading
      </button>

      <n-radio-group
        label="Plan"
        orientation="horizontal"
        [options]="plans"
        [formControl]="plan"
      />

      <div
        data-testid="classes"
        class="kept other"
        [nClassNames]="{ kept: on(), added: on() }"
      ></div>

      <button
        type="button"
        data-testid="bound"
        class="kept"
        title="From the template"
        style="color: rgb(1, 2, 3)"
        [nBind]="bound()"
      >
        Bound
      </button>
      <a data-testid="bound-link" [nBind]="link">Bound link</a>
      <output aria-label="Bound presses">{{ presses() }}</output>
      <button type="button" (click)="on.set(!on())">Toggle bindings</button>
      <button type="button" (click)="bound.set(null)">Clear bindings</button>
    </section>
  `,
})
export class BasicsBehaviorFields {
  protected readonly first = signal(0);
  protected readonly loading = signal(false);
  protected readonly on = signal(true);
  protected readonly presses = signal(0);
  protected readonly plan = new FormControl('free');
  protected readonly plans: readonly NRadioOption<string>[] = [
    { value: 'free', label: 'Free', description: 'For one project' },
    { value: 'team', label: 'Team', description: 'For up to 10 people' },
    { value: 'custom', label: 'Custom' },
  ];
  protected readonly bound = signal<NBindValue>({
    title: 'From the object',
    class: ['kept', { extra: true, skipped: false }],
    style: {
      color: 'rgb(9, 9, 9)',
      borderTopWidth: '7px',
      '--app-gap': '12px',
    },
    'aria-pressed': false,
    'aria-busy': true,
    hidden: false,
    onClick: () => this.presses.update((presses) => presses + 1),
  });
  protected readonly link: NBindValue = {
    href: ' java\nscript:document.title="hacked"',
    onclick: 'document.title = "hacked"',
    'data-env': 'test',
  };
}
