import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import type { NEditorAiAction } from '../types.js';
import { NEditorRoot } from './editor-root.component.js';

/**
 * Floating AI-native command & streaming preview panel triggered via `/ai` or the Bubble Menu's `✦ Ask AI`.
 * Works with any `NEditorAiProvider` (`AsyncIterable<string>`), including Gemini, OpenAI, or custom SSE routes.
 */
@Component({
  selector: 'n-editor-ai-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.aiPanelState().open) {
      <div
        class="n-ed-ai-panel"
        role="dialog"
        aria-label="Neural AI writing assistant"
        [style.top.px]="root.aiPanelState().top"
        [style.left.px]="root.aiPanelState().left"
      >
        <div class="n-ed-ai-head">
          <span class="n-ed-ai-title">✦ NEURAL AI · STREAMING</span>
          <button
            type="button"
            class="n-ed-ai-close"
            (click)="root.closeAiPanel()"
            aria-label="Close AI panel"
          >
            ✕
          </button>
        </div>

        <form class="n-ed-ai-form" (submit)="onSubmit($event)">
          <input
            type="text"
            class="n-ed-ai-input"
            placeholder="Ask AI to write, refine, translate, or explain…"
            [value]="root.aiPanelState().prompt"
            (input)="onPromptInput($event)"
          />
          @if (root.aiPanelState().streaming) {
            <button type="button" class="n-ed-ai-stop" (click)="root.stopAiStream()">Stop</button>
          } @else {
            <button type="submit" class="n-ed-ai-send">Run ↵</button>
          }
        </form>

        <div class="n-ed-ai-presets">
          <button type="button" class="n-ed-ai-chip" (click)="trigger('improve')">Improve writing</button>
          <button type="button" class="n-ed-ai-chip" (click)="trigger('summarize')">Summarize</button>
          <button type="button" class="n-ed-ai-chip" (click)="trigger('continue')">Continue</button>
          <button type="button" class="n-ed-ai-chip" (click)="trigger('translate')">Translate ES</button>
          <button type="button" class="n-ed-ai-chip" (click)="trigger('explain')">Explain</button>
        </div>

        @if (root.aiPanelState().error) {
          <div class="n-ed-ai-error">{{ root.aiPanelState().error }}</div>
        }

        @if (root.aiPanelState().output || root.aiPanelState().streaming) {
          <div class="n-ed-ai-output" aria-live="polite">
            <pre>{{ root.aiPanelState().output }}@if (root.aiPanelState().streaming) {<span class="n-ed-ai-cursor">▍</span>}</pre>
          </div>

          @if (!root.aiPanelState().streaming && root.aiPanelState().output) {
            <div class="n-ed-ai-actions">
              <button type="button" class="n-ed-ai-commit" (click)="root.commitAiOutput('insert')">
                Insert below
              </button>
              @if (root.aiPanelState().selectionText) {
                <button type="button" class="n-ed-ai-secondary" (click)="root.commitAiOutput('replace')">
                  Replace selection
                </button>
              }
              <button type="button" class="n-ed-ai-secondary" (click)="root.closeAiPanel()">
                Discard
              </button>
            </div>
          }
        }
      </div>
    }
  `,
})
export class NEditorAiPanel {
  protected readonly root = inject(NEditorRoot);

  protected onPromptInput(event: Event): void {
    const val = (event.target as HTMLInputElement | null)?.value ?? '';
    this.root.setAiPrompt(val);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const prompt = this.root.aiPanelState().prompt.trim();
    void this.root.runAiAction('custom', prompt || 'Continue writing clearly');
  }

  protected trigger(action: NEditorAiAction): void {
    void this.root.runAiAction(action);
  }
}
