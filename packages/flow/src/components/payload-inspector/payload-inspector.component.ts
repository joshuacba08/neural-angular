import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

import { NFlowStore } from '../../store/flow.store.js';

function prettyJson(value: unknown): string {
  if (value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/** Displays the execution data of the selected node or edge. */
@Component({
  selector: 'n-flow-payload-inspector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-panel nf-payload-inspector-host',
    '[class]': '"nf-panel--" + position()',
    'data-nf-nodrag': 'true',
  },
  template: `
    @if (details(); as info) {
      <aside
        class="nf-inspector"
        role="dialog"
        aria-label="Payload Inspector"
        (pointerdown)="$event.stopPropagation()"
      >
        <header class="nf-inspector__header">
          <div class="nf-inspector__title-group">
            <span class="nf-inspector__kind">{{ info.kindLabel }}</span>
            <strong class="nf-inspector__title">{{ info.title }}</strong>
          </div>
          <div class="nf-inspector__actions">
            @if (info.status) {
              <span
                class="nf-inspector__status"
                [attr.data-status]="info.status"
              >
                {{ info.status }}
              </span>
            }
            <button
              type="button"
              class="nf-inspector__close"
              (click)="close()"
              aria-label="Close payload inspector"
            >
              &times;
            </button>
          </div>
        </header>

        <div class="nf-inspector__metrics">
          @if (info.latencyMs !== undefined) {
            <div class="nf-inspector__metric">
              <span>Latency</span>
              <strong>{{ info.latencyMs }} ms</strong>
            </div>
          }
          @if (info.tokens !== undefined) {
            <div class="nf-inspector__metric">
              <span>Tokens</span>
              <strong>{{ info.tokens }}</strong>
            </div>
          }
          @if (info.bytes !== undefined) {
            <div class="nf-inspector__metric">
              <span>Payload</span>
              <strong>{{ info.bytes }} B</strong>
            </div>
          }
          @if (info.costUsd !== undefined) {
            <div class="nf-inspector__metric">
              <span>Cost</span>
              <strong>\${{ info.costUsd.toFixed(4) }}</strong>
            </div>
          }
        </div>

        @if (info.error) {
          <div class="nf-inspector__error">
            <strong>Error:</strong> {{ info.error }}
          </div>
        }

        @if (info.inputJson) {
          <section class="nf-inspector__section">
            <div class="nf-inspector__section-head">
              <span>Input Payload</span>
              <button
                type="button"
                class="nf-inspector__copy"
                (click)="copyText(info.inputJson, 'input')"
              >
                {{ copiedSection() === 'input' ? 'Copied' : 'Copy' }}
              </button>
            </div>
            <pre class="nf-inspector__code">{{ info.inputJson }}</pre>
          </section>
        }

        @if (info.outputJson) {
          <section class="nf-inspector__section">
            <div class="nf-inspector__section-head">
              <span>{{ info.kind === 'edge' ? 'Transferred Payload' : 'Output Payload' }}</span>
              <button
                type="button"
                class="nf-inspector__copy"
                (click)="copyText(info.outputJson, 'output')"
              >
                {{ copiedSection() === 'output' ? 'Copied' : 'Copy' }}
              </button>
            </div>
            <pre class="nf-inspector__code">{{ info.outputJson }}</pre>
          </section>
        }

        @if (!info.inputJson && !info.outputJson && !info.error) {
          <p class="nf-inspector__empty">
            No payload recorded yet for this {{ info.kind }} at the current step.
          </p>
        }
      </aside>
    }
  `,
})
export class NFlowPayloadInspectorComponent {
  protected readonly store = inject(NFlowStore);
  private readonly platformId = inject(PLATFORM_ID);

  /** Anchor point for this panel within the viewport. */
  readonly position = input<NFlowPanelPosition>('top-right');
  protected readonly copiedSection = signal<'input' | 'output' | null>(null);

  protected readonly details = computed(() => {
    const target = this.store.inspectedTarget();
    if (!target) {
      return null;
    }

    const execState = this.store.executionState();

    if (target.kind === 'node') {
      const node = this.store.nodes().find((n) => n.id === target.id);
      const telemetry = execState.nodeTelemetry[target.id];
      const title =
        (typeof node?.data?.['title'] === 'string' && node.data['title']) ||
        (typeof node?.data?.['label'] === 'string' && node.data['label']) ||
        target.id;

      return {
        kind: 'node' as const,
        kindLabel: 'NODE TELEMETRY',
        title,
        status: telemetry?.status ?? node?.status ?? null,
        latencyMs: telemetry?.latencyMs,
        tokens: telemetry?.tokens,
        bytes: undefined as number | undefined,
        costUsd: telemetry?.costUsd,
        error: telemetry?.error,
        inputJson: prettyJson(telemetry?.inputPayload),
        outputJson: prettyJson(telemetry?.outputPayload),
      };
    }

    const edge = this.store.edges().find((e) => e.id === target.id);
    const telemetry = execState.edgeTelemetry[target.id];
    const title = edge
      ? `${edge.source} → ${edge.target}`
      : target.id;

    return {
      kind: 'edge' as const,
      kindLabel: 'EDGE PAYLOAD',
      title,
      status: telemetry?.status ?? null,
      latencyMs: telemetry?.latencyMs,
      tokens: telemetry?.tokens,
      bytes: telemetry?.bytes,
      costUsd: undefined as number | undefined,
      error: undefined as string | undefined,
      inputJson: '',
      outputJson: prettyJson(telemetry?.payload),
    };
  });

  protected close(): void {
    this.store.clearInspection();
  }

  protected copyText(text: string, section: 'input' | 'output'): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      this.copiedSection.set(section);
      setTimeout(() => {
        if (this.copiedSection() === section) {
          this.copiedSection.set(null);
        }
      }, 1400);
    }
  }
}
