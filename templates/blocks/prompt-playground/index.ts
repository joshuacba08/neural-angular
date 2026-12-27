import { DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
  NMessage,
  NSelectButton,
  NSlider,
  NTextarea,
} from '@neuralangular/angular-ui';
import {
  PromptPlaygroundStore,
  type PromptPreset,
  type PromptRequest,
  type PromptResult,
  type PromptRunner,
} from './prompt-playground.store';
export * from './prompt-playground.store';

@Component({
  selector: 'n-prompt-playground',
  imports: [
    DecimalPipe,
    NBadge,
    NButton,
    NCard,
    NIcon,
    NInput,
    NMessage,
    NSelectButton,
    NSlider,
    NTextarea,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    .pg-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
      gap: 16px;
      align-items: start;
    }
    .col {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .vars-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 8px;
    }
    .output-box {
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .run-row {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      justify-content: space-between;
      gap: 14px;
    }
    .run-row n-slider {
      flex: 1 1 160px;
      max-width: 260px;
    }
    @container (max-width: 600px) {
      .pg-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './prompt-playground.html',
})
export class PromptPlayground {
  readonly models = input.required<readonly string[]>();
  /** Runs the prompt in your backend. Reject to show an error. */
  readonly run = input.required<PromptRunner>();
  readonly preset = input<PromptPreset>({
    system: '',
    template: '',
    variables: {},
  });
  readonly completed = output<PromptRequest & PromptResult>();
  readonly store = new PromptPlaygroundStore(this.models, this.preset);
  readonly variableHint = 'Write a variable as {{name}}.';

  async execute() {
    const done = await this.store.run(this.run());
    if (done) this.completed.emit({ ...done.request, ...done.result });
  }
}
