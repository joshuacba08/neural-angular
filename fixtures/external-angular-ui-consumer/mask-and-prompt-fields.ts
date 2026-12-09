import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  NButton,
  NInputMaskDirective,
  NPromptInput,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-mask-and-prompt-fields',
  imports: [NButton, NInputMaskDirective, NPromptInput, ReactiveFormsModule],
  template: `
    <form [formGroup]="invite" aria-label="Masked entry">
      <input
        nInputMask="999-999"
        formControlName="code"
        inputmode="numeric"
        aria-label="Invite code"
      />
      <output aria-label="Mask value">{{ code.value ?? '(null)' }}</output>
      <output aria-label="Mask touched">{{ code.touched }}</output>
      <n-button (click)="code.setValue('654321')">Write invite code</n-button>
      <n-button (click)="code.reset()">Reset invite code</n-button>
      <n-button (click)="code.disable()">Disable invite code</n-button>
      <n-button (click)="code.enable()">Enable invite code</n-button>
    </form>
    <input nInputMask="" [formControl]="unmasked" aria-label="Empty mask" />
    <output aria-label="Empty mask value">{{ unmasked.value }}</output>
    <input nInputMask="aa-99" aria-label="Standalone mask" />

    <section aria-label="Prompt settings">
      <n-prompt-input
        label="Test prompt"
        [formControl]="prompt"
        [showCounter]="true"
        [maxLength]="40"
        (valueChange)="promptEdits.set(promptEdits() + 1)"
        (submitted)="
          submittedPrompt.set($event); submissions.set(submissions() + 1)
        "
        (cleared)="clears.set(clears() + 1)"
      />
      <output aria-label="Prompt value">{{ prompt.value ?? '(null)' }}</output>
      <output aria-label="Prompt touched">{{ prompt.touched }}</output>
      <output aria-label="Prompt edits">{{ promptEdits() }}</output>
      <output aria-label="Submitted prompt">{{ submittedPrompt() }}</output>
      <output aria-label="Prompt submissions">{{ submissions() }}</output>
      <output aria-label="Prompt clears">{{ clears() }}</output>
      <n-button (click)="prompt.setValue('From form')">Write prompt</n-button>
      <n-button (click)="prompt.reset()">Reset prompt</n-button>
      <n-button (click)="prompt.disable()">Disable prompt</n-button>
      <n-button (click)="prompt.enable()">Enable prompt</n-button>
    </section>
    <section aria-label="Standalone composer">
      <n-prompt-input
        label="Standalone prompt"
        [value]="standalonePrompt()"
        (valueChange)="standalonePrompt.set($event)"
        (submitted)="standaloneSubmitted.set($event)"
      />
      <output aria-label="Standalone prompt value">{{
        standalonePrompt()
      }}</output>
      <output aria-label="Standalone submitted prompt">{{
        standaloneSubmitted()
      }}</output>
    </section>
  `,
})
export class MaskAndPromptFields {
  protected readonly code = new FormControl('123456', { updateOn: 'blur' });
  protected readonly invite = new FormGroup({ code: this.code });
  protected readonly unmasked = new FormControl('');

  protected readonly prompt = new FormControl('Initial', { updateOn: 'blur' });
  protected readonly promptEdits = signal(0);
  protected readonly submittedPrompt = signal('');
  protected readonly submissions = signal(0);
  protected readonly clears = signal(0);
  protected readonly standalonePrompt = signal('Standalone');
  protected readonly standaloneSubmitted = signal('');
}
