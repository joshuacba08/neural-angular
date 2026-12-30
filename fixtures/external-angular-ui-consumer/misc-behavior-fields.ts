import { Component, computed, inject, signal } from '@angular/core';
import {
  NAIPipelineStep,
  NAlert,
  NAnimateOnScrollDirective,
  NAvatar,
  NAvatarGroup,
  NBadgeDirective,
  NBlockUI,
  NButton,
  NChip,
  NFilterService,
  NFluid,
  NFocusTrapDirective,
  NIcon,
  NInplace,
  NMeterGroup,
  NProgress,
  NScrollTop,
  NSkeleton,
  NStyleClassDirective,
  NTag,
  NTerminal,
} from '@neuralangular/angular-ui';

/** Small components and directives in the cases that are easy to miss. */
@Component({
  selector: 'app-misc-behavior-fields',
  imports: [
    NAIPipelineStep,
    NAlert,
    NAnimateOnScrollDirective,
    NAvatar,
    NAvatarGroup,
    NBadgeDirective,
    NBlockUI,
    NButton,
    NChip,
    NFluid,
    NFocusTrapDirective,
    NIcon,
    NInplace,
    NMeterGroup,
    NProgress,
    NScrollTop,
    NSkeleton,
    NStyleClassDirective,
    NTag,
    NTerminal,
  ],
  template: `
    <section aria-label="Misc behavior">
      <p data-testid="icons">
        <n-icon name="chevron-down" size="lg" strokeWidth="3" />
        <n-icon name="trash-2" [decorative]="false" label="Delete" />
        <n-icon name="rocket" [decorative]="false" />
        <n-icon name="neural-hex" [decorative]="false" />
      </p>
      <n-avatar name="Éva Núñez" status="away" src="data:image/png;base64,bm90" />
      <n-avatar-group ariaLabel="Team" [max]="2">
        <n-avatar name="Ana Gil" />
        <n-avatar name="Bo Li" />
        <n-avatar name="Cid Paz" />
        <n-avatar name="Dora Sanz" />
      </n-avatar-group>

      <n-chip [(selected)]="fast">Fast</n-chip>
      @if (!removed()) {
        <n-chip removable (removed)="removed.set(true)">Cheap</n-chip>
        <n-chip mode="tag" removable (removed)="removed.set(true)">Beta</n-chip>
      }
      <output aria-label="Fast models">{{ fast() }}</output>

      <button type="button" [nBadge]="128" [nBadgeMax]="99" nBadgeLabel="128 unread">
        Inbox
      </button>
      <div data-testid="corner" style="position: absolute" [nBadge]="true"></div>
      <div style="width: 90px" data-testid="tag-frame">
        <n-tag value="A category with a very long name" />
      </div>

      <n-block-ui [blocked]="saving()">
        <button type="button" (click)="save()">Save draft</button>
      </n-block-ui>

      <n-inplace closable>
        <span nInplaceDisplay>Project name</span>
        <input nInplaceContent aria-label="New project name" />
      </n-inplace>

      <n-meter-group
        ariaLabel="Disk"
        [value]="[
          { label: 'Files', value: 60 },
          { label: 'Files', value: 70 },
          { label: 'Free', value: 0 },
        ]"
      />
      <n-progress ariaLabel="Setup" showValue hint="Almost there" [step]="2" [totalSteps]="5" />
      <n-skeleton shape="text" [lines]="3" data-testid="paragraph" />

      <div data-testid="scroll-frame" style="height: 160px; overflow: auto">
        <div style="height: 900px"></div>
        <n-scroll-top
          target="parent"
          behavior="instant"
          showProgress
          ariaLabel="Back to the start"
          [threshold]="50"
        />
      </div>

      <n-terminal
        ariaLabel="Misc console"
        [initialEntries]="[{ command: 'status', response: 'All good' }]"
      />

      <n-alert title="Copy saved" variant="success" />
      <n-alert title="Copy failed" variant="danger" />

      <div data-testid="tall-frame" style="height: 120px; overflow: auto">
        <div style="height: 200px"></div>
        <div
          nAnimateOnScroll
          scrollRoot="@closest-scroll"
          style="height: 4000px"
          [delay]="80"
          (entered)="revealed.set(true)"
        ></div>
      </div>
      <output aria-label="Tall block">{{ revealed() ? 'revealed' : 'hidden' }}</output>

      <button type="button" (click)="trapped.set(true)">Open trap</button>
      @if (trapped()) {
        <div nFocusTrap>
          <button type="button" (click)="trapped.set(false)">Close trap</button>
        </div>
      }

      <button type="button" nStyleClass="@next" hideOnEscape hideOnOutsideClick>
        More options
      </button>
      <div class="n-hidden" data-testid="options">
        <button type="button">First option</button>
      </div>

      <n-fluid><n-button data-testid="wide">Wide</n-button></n-fluid>

      <n-ai-pipeline-step title="Index files" status="success" />
      <output aria-label="Found city">{{ found() }}</output>
    </section>
  `,
})
export class MiscBehaviorFields {
  private readonly filters = inject(NFilterService);

  readonly fast = signal(false);
  readonly removed = signal(false);
  readonly saving = signal(false);
  readonly revealed = signal(false);
  readonly trapped = signal(false);
  readonly found = computed(() => {
    const cities = [{ name: 'Málaga' }, { name: 'Lugo' }];
    return [
      ...this.filters.filter(cities, ['name'], 'malaga', 'contains'),
      ...this.filters.filter([...cities, ...cities], ['name'], /g/g, 'regex'),
    ].length;
  });

  save(): void {
    this.saving.set(true);
    setTimeout(() => this.saving.set(false), 400);
  }
}
