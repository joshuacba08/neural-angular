import { Component, inject, input, OnChanges, output } from '@angular/core';
import { NBadge, NButton, NCard, NIcon, NMessage } from '@neuralangular/angular-ui';
import {
  OnboardingStore,
  type ChecklistStep,
} from './onboarding-checklist.store';
export * from './onboarding-checklist.store';

@Component({
  selector: 'n-onboarding-checklist',
  imports: [NBadge, NButton, NCard, NIcon, NMessage],
  providers: [OnboardingStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .progress-bar {
      height: 8px;
      border-radius: 99px;
      background: var(--n-border-1);
      overflow: hidden;
      margin-bottom: 14px;
    }
    .progress-fill {
      height: 100%;
      background: var(--n-color-primary);
      border-radius: 99px;
      transition: width 0.2s ease;
    }
    .done-title {
      text-decoration: line-through;
      opacity: 0.65;
    }
  `,
  templateUrl: './onboarding-checklist.html',
})
export class OnboardingChecklist implements OnChanges {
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
