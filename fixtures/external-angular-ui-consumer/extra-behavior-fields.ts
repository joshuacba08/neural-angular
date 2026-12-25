import { Component, signal } from '@angular/core';
import {
  type NAIMessage,
  NBarChart,
  NChat,
  NChatMessage,
  NCommandBar,
  NDataCard,
  NDonutChart,
  NEmptyState,
  NFileCard,
  NJobCard,
  NMetricCard,
  NMultiSelect,
  NPageHeader,
  NPromptInput,
  NShell,
  NSparkline,
  NStatusDot,
  NStreamingText,
  NVoiceOrb,
} from '@neuralangular/angular-ui';

/** App, card and AI components in the cases that are easy to miss. */
@Component({
  selector: 'app-extra-behavior-fields',
  imports: [
    NBarChart,
    NChat,
    NChatMessage,
    NCommandBar,
    NDataCard,
    NDonutChart,
    NEmptyState,
    NFileCard,
    NJobCard,
    NMetricCard,
    NMultiSelect,
    NPageHeader,
    NPromptInput,
    NShell,
    NSparkline,
    NStatusDot,
    NStreamingText,
    NVoiceOrb,
  ],
  template: `
    <section aria-label="Extra behavior">
      <n-shell skipLink data-testid="shell">
        <nav><a href="#side">Side link</a></nav>
        <div nShellContent>
          <n-page-header title="Wide title" description="Text of the header" />
          <a href="#main">Main link</a>
        </div>
      </n-shell>

      <n-command-bar ariaLabel="Row actions"><button type="button">Move rows</button></n-command-bar>
      <n-empty-state title="Nothing yet" [headingLevel]="2" />
      <n-status-dot status="success" label="Build passed" />

      <n-data-card
        title="Checks"
        [items]="[
          { label: 'API', value: 'Up', status: 'success' },
          { label: 'API', value: 'Slow', status: 'warning' }
        ]"
      />
      <n-metric-card title="Quota" [value]="90" [progress]="40" />
      <n-metric-card title="No bar" [value]="90" [progress]="undefined" />
      <n-job-card title="Export video" [progress]="140" />
      <n-file-card name="report.pdf" status="error" error="Upload failed" />

      <n-bar-chart ariaLabel="Sales by day" [data]="[50, 400]" />
      <n-sparkline ariaLabel="Trend of sales" [points]="[1, 4, 2]" />
      <n-sparkline [points]="[1, 4, 2]" />
      <n-donut-chart
        centerValue="70%"
        centerLabel="used"
        [segments]="[
          { label: 'Used', value: 70, color: 'rgb(255, 0, 0)' },
          { label: 'Free', value: 30, color: 'neutral' }
        ]"
      />

      <n-streaming-text text="Part of the answer" state="streaming" />
      <n-voice-orb state="speaking" label="Helper" [level]="4" />
      <n-chat-message role="user" content="Hello from me" />
      <n-chat-message content="Working on it" status="thinking" />

      <n-chat maxHeight="160px" ariaLabel="Support chat" [messages]="messages()" />
      <button type="button" (click)="add('assistant')">Add answer</button>
      <button type="button" (click)="add('user')">Add question</button>

      <n-prompt-input
        label="Chat prompt"
        submitOnEnter
        clearOnSubmit
        stoppable
        [loading]="busy()"
        [value]="draft()"
        (valueChange)="draft.set($event)"
        (submitted)="sent.set($event); busy.set(true)"
        (stopped)="busy.set(false)"
      />
      <output aria-label="Sent prompt">{{ sent() }}</output>

      <div data-testid="clip" style="overflow: hidden; width: 260px; height: 90px">
        <n-multi-select
          label="Fruits"
          [maxSelected]="2"
          [options]="['Apple', 'Pear', 'Plum']"
          [(value)]="fruits"
        />
      </div>
    </section>
  `,
})
export class ExtraBehaviorFields {
  protected readonly draft = signal('');
  protected readonly sent = signal('');
  protected readonly busy = signal(false);
  protected readonly fruits = signal<string[]>([]);
  protected readonly messages = signal<NAIMessage[]>(
    Array.from({ length: 8 }, (_, index) => ({
      id: String(index),
      role: 'assistant',
      content: `Message ${index + 1}`,
    })),
  );

  protected add(role: 'assistant' | 'user'): void {
    this.messages.update((messages) => [
      ...messages,
      {
        id: String(messages.length),
        role,
        content: `Message ${messages.length + 1}`,
      },
    ]);
  }
}
