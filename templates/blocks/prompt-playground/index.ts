import { Component, inject, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import { PromptPlaygroundStore } from './prompt-playground.store';
export * from './prompt-playground.store';

@Component({
  selector: 'n-prompt-playground',
  imports: [NBadge, NButton, NCard, NIcon, NInput],
  providers: [PromptPlaygroundStore],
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
    pre {
      margin: 0;
      font-family: monospace;
      font-size: 12.5px;
      line-height: 1.6;
      white-space: pre-wrap;
      color: var(--n-text-1);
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
  readonly completed = output<{ model: string; prompt: string; output: string }>();
  readonly store = inject(PromptPlaygroundStore);

  readonly temps = [0, 0.3, 0.7] as const;

  async execute() {
    const out = await this.store.run();
    this.completed.emit({
      model: this.store.model(),
      prompt: this.store.renderedPrompt(),
      output: out,
    });
  }
}
