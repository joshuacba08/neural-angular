import { Component, model, output } from '@angular/core';
import {
  NCard,
  NCardContent,
  NCardDescription,
  NCardHeader,
  NCardTitle,
  NStep,
  NStepper,
} from '@neural/angular-ui';

@Component({
  selector: 'app-stepper-demo',
  imports: [
    NCard,
    NCardContent,
    NCardDescription,
    NCardHeader,
    NCardTitle,
    NStep,
    NStepper,
  ],
  templateUrl: './stepper-demo.html',
})
export class StepperDemo {
  readonly currentStep = model(2);
  readonly finish = output<void>();

  nextStep(): void {
    if (this.currentStep() < 4) {
      this.currentStep.update((step) => step + 1);
    }
  }

  prevStep(): void {
    if (this.currentStep() > 0) {
      this.currentStep.update((step) => step - 1);
    }
  }
}
