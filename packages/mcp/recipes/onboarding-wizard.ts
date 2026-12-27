import {
  ChangeDetectionStrategy,
  Component,
  computed,
  output,
  signal,
} from '@angular/core';
import {
  NAlert,
  NButton,
  NCard,
  NCardContent,
  NCardFooter,
  NInput,
  NInputTags,
  NRadioGroup,
  NStep,
  NStepper,
  type NRadioOption,
} from '@neuralangular/angular-ui';

export interface OnboardingResult {
  workspaceName: string;
  useCase: 'ai-apps' | 'analytics' | 'internal-tools';
  topics: readonly string[];
}

@Component({
  selector: 'app-onboarding-wizard',
  imports: [
    NAlert,
    NButton,
    NCard,
    NCardContent,
    NCardFooter,
    NInput,
    NInputTags,
    NRadioGroup,
    NStep,
    NStepper,
  ],
  template: `
    <n-card>
      <n-card-content>
        <div class="wizard">
          <n-stepper [activeStep]="step()">
            <n-step label="Workspace" icon="building-2" />
            <n-step label="Workflow" icon="sparkles" />
            <n-step label="Review" icon="check" />
          </n-stepper>

          @if (step() === 0) {
            <div class="step-body">
              <n-input
                label="Workspace name"
                placeholder="e.g. Neural Labs"
                [value]="workspaceName()"
                (valueChange)="workspaceName.set($event)"
                [error]="stepError()"
              />
              <n-input-tags
                label="Team focus tags"
                placeholder="Add a tag and press Enter"
                [(value)]="topics"
              />
            </div>
          } @else if (step() === 1) {
            <div class="step-body">
              <n-radio-group
                label="Primary use case"
                [options]="useCaseOptions"
                [value]="useCase()"
                (valueChange)="setUseCase($event)"
              />
            </div>
          } @else {
            <div class="step-body">
              <dl class="summary">
                <div>
                  <dt>Workspace</dt>
                  <dd>{{ workspaceName() }}</dd>
                </div>
                <div>
                  <dt>Use case</dt>
                  <dd>{{ selectedUseCaseLabel() }}</dd>
                </div>
                <div>
                  <dt>Tags</dt>
                  <dd>
                    {{ topics().length > 0 ? topics().join(', ') : 'None' }}
                  </dd>
                </div>
              </dl>
              @if (error()) {
                <n-alert variant="danger" [title]="error()" />
              }
            </div>
          }
        </div>
      </n-card-content>

      <n-card-footer>
        <div class="actions">
          <n-button
            variant="ghost"
            [disabled]="step() === 0 || submitting()"
            (click)="back()"
          >
            Back
          </n-button>
          @if (step() < 2) {
            <n-button variant="primary" (click)="next()">Continue</n-button>
          } @else {
            <n-button
              variant="primary"
              [loading]="submitting()"
              (click)="finish()"
            >
              Create workspace
            </n-button>
          }
        </div>
      </n-card-footer>
    </n-card>
  `,
  styles: `
    :host {
      display: block;
      max-width: 640px;
    }
    .wizard {
      display: grid;
      gap: var(--n-space-6);
    }
    .step-body {
      display: grid;
      gap: var(--n-space-4);
    }
    .summary {
      display: grid;
      gap: var(--n-space-3);
      margin: 0;
      padding: var(--n-space-4);
      border-radius: var(--n-radius-md);
      background: var(--n-surface-2);
      border: 1px solid var(--n-border-1);
    }
    .summary dt {
      font-size: var(--n-font-size-12);
      color: var(--n-text-3);
    }
    .summary dd {
      margin: 0;
      color: var(--n-text-1);
      font-weight: var(--n-font-weight-medium);
    }
    .actions {
      display: flex;
      justify-content: space-between;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnboardingWizard {
  readonly completed = output<OnboardingResult>();

  protected readonly step = signal(0);
  protected readonly workspaceName = signal('');
  protected readonly topics = signal<string[]>(['angular', 'ai']);
  protected readonly useCase = signal<OnboardingResult['useCase']>('ai-apps');
  protected readonly stepError = signal<string | undefined>(undefined);
  protected readonly error = signal('');
  protected readonly submitting = signal(false);

  protected readonly useCaseOptions: readonly NRadioOption<
    OnboardingResult['useCase']
  >[] = [
    {
      value: 'ai-apps',
      label: 'AI assistants & workflows',
      description: 'Streaming chat, agent runs and node pipelines.',
    },
    {
      value: 'analytics',
      label: 'Analytics & telemetry',
      description: 'KPI sparklines, synced charts and reporting tables.',
    },
    {
      value: 'internal-tools',
      label: 'Admin & internal consoles',
      description: 'CRUD directories, forms and operational monitors.',
    },
  ];

  protected readonly selectedUseCaseLabel = computed(
    () =>
      this.useCaseOptions.find((option) => option.value === this.useCase())
        ?.label ?? this.useCase(),
  );

  protected setUseCase(value: OnboardingResult['useCase'] | null): void {
    if (value) this.useCase.set(value);
  }

  protected back(): void {
    this.stepError.set(undefined);
    this.step.update((current) => Math.max(0, current - 1));
  }

  protected next(): void {
    if (this.step() === 0 && this.workspaceName().trim().length === 0) {
      this.stepError.set('Enter a workspace name to continue.');
      return;
    }
    this.stepError.set(undefined);
    this.step.update((current) => Math.min(2, current + 1));
  }

  protected finish(): void {
    if (this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');
    this.completed.emit({
      workspaceName: this.workspaceName().trim(),
      useCase: this.useCase(),
      topics: this.topics(),
    });
    this.submitting.set(false);
  }
}
