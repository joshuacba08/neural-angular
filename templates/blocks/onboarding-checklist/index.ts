import { Component, inject, input, OnChanges, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NMessage,
  NProgress,
} from '@neuralangular/angular-ui';
import {
  OnboardingStore,
  type ChecklistStep,
} from './onboarding-checklist.store';
export * from './onboarding-checklist.store';

@Component({
  selector: 'n-onboarding-checklist',
  imports: [NBadge, NButton, NCard, NIcon, NMessage, NProgress],
  providers: [OnboardingStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    n-progress {
      display: block;
      margin-bottom: 14px;
    }
    n-message {
      display: block;
      margin-bottom: 8px;
    }
    .done-title {
      color: var(--n-text-2);
      text-decoration: line-through;
    }
  `,
  templateUrl: './onboarding-checklist.html',
})
export class OnboardingChecklist implements OnChanges {
  readonly title = input('Workspace setup');
  readonly description = input(
    'Complete these steps to ship your first SSR-enabled deployment.',
  );
  readonly steps = input.required<readonly ChecklistStep[]>();
  readonly stepTriggered = output<ChecklistStep>();
  readonly store = inject(OnboardingStore);

  ngOnChanges() {
    this.store.load(this.steps());
  }

  toggle(step: ChecklistStep) {
    this.store.toggle(step.id);
    this.stepTriggered.emit({ ...step, done: !step.done });
  }
}
