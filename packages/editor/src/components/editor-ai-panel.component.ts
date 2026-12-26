import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  untracked,
  viewChild,
} from '@angular/core';

import type { NEditorAiAction } from '../types.js';
import { NEditorRoot } from './editor-root.component.js';

/**
 * Panel that asks the AI and shows its answer before it goes into the document.
 * It works with any `NEditorAiProvider`.
 */
@Component({
  selector: 'n-editor-ai-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let text = root.messages;
    @let panel = root.aiPanelState();
    @if (panel.open) {
      <div
        class="n-ed-ai-panel"
        role="dialog"
        [attr.aria-label]="text.aiTitle"
        [style.top.px]="panel.top"
        [style.left.px]="panel.left"
        (keydown.escape)="$event.preventDefault(); root.closeAiPanel()"
      >
        <div class="n-ed-ai-head">
          <span class="n-ed-ai-title">✦ {{ text.aiTitle }}</span>
          <button type="button" class="n-ed-ai-close" (click)="root.closeAiPanel()" [attr.aria-label]="text.closeAi">✕</button>
        </div>

        <form class="n-ed-ai-form" (submit)="onSubmit($event)">
          <input
            #prompt
            type="text"
            class="n-ed-ai-input"
            [placeholder]="text.aiPrompt"
            [attr.aria-label]="text.aiPrompt"
            [value]="panel.prompt"
            (input)="root.setAiPrompt(prompt.value)"
          />
          @if (panel.streaming) {
            <button type="button" class="n-ed-ai-stop" (click)="root.stopAiStream(); prompt.focus()">{{ text.aiStop }}</button>
          } @else {
            <button type="submit" class="n-ed-ai-send">{{ text.aiRun }} ↵</button>
          }
        </form>

        <div class="n-ed-ai-presets">
          @for (preset of presets; track preset.action) {
            <button type="button" class="n-ed-ai-chip" (click)="run(preset.action)">{{ preset.label }}</button>
          }
        </div>

        <!-- The answer arrives word by word, so only its start and end are announced. -->
        <span class="n-ed-sr-only" role="status">{{ status() }}</span>

        @if (panel.error) {
          <div class="n-ed-ai-error" role="alert">{{ panel.error }}</div>
        }

        @if (panel.output || panel.streaming) {
          <div class="n-ed-ai-output" [attr.aria-busy]="panel.streaming" tabindex="0" role="group" [attr.aria-label]="text.aiReady">
            <pre>{{ panel.output }}@if (panel.streaming) {<span class="n-ed-ai-cursor" aria-hidden="true">▍</span>}</pre>
          </div>
          @if (root.usesSampleAi()) {
            <p class="n-ed-ai-note">{{ text.aiSample }}</p>
          }

          @if (!panel.streaming && panel.output) {
            <div class="n-ed-ai-actions">
              <button type="button" class="n-ed-ai-commit" (click)="root.commitAiOutput('insert')">{{ text.aiInsert }}</button>
              @if (panel.selectionText) {
                <button type="button" class="n-ed-ai-secondary" (click)="root.commitAiOutput('replace')">{{ text.aiReplace }}</button>
              }
              <button type="button" class="n-ed-ai-secondary" (click)="root.closeAiPanel()">{{ text.aiDiscard }}</button>
            </div>
          }
        }
      </div>
    }
  `,
})
export class NEditorAiPanel {
  protected readonly root = inject(NEditorRoot);
  private readonly prompt = viewChild<ElementRef<HTMLInputElement>>('prompt');

  protected readonly presets: readonly { action: NEditorAiAction; label: string }[] = [
    { action: 'improve', label: this.root.messages.aiImprove },
    { action: 'summarize', label: this.root.messages.aiSummarize },
    { action: 'continue', label: this.root.messages.aiContinue },
    { action: 'translate', label: this.root.messages.aiTranslate },
    { action: 'explain', label: this.root.messages.aiExplain },
  ];

  protected readonly status = computed(() => {
    const { streaming, output } = this.root.aiPanelState();
    if (streaming) return this.root.messages.aiWriting;
    return output ? this.root.messages.aiReady : '';
  });

  constructor() {
    effect(() => {
      const field = this.prompt()?.nativeElement;
      if (field) untracked(() => field.focus({ preventScroll: true }));
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const prompt = this.root.aiPanelState().prompt.trim();
    this.run('custom', prompt || this.root.messages.aiDefaultPrompt);
  }

  protected run(action: NEditorAiAction, prompt?: string): void {
    void this.root.runAiAction(action, prompt);
    // The button that was pressed can go away.
    this.prompt()?.nativeElement.focus();
  }
}
