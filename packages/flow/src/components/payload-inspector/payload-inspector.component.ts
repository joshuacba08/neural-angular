import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { focusCanvas } from '../../utils/focus.js';
import { injectNFlowFormat } from '../../utils/format.js';

function prettyJson(value: unknown): string {
  if (value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  // Objects from the root to the current one, to find those that repeat.
  const parents: unknown[] = [];
  try {
    const json = JSON.stringify(
      value,
      function (this: unknown, _key, item: unknown) {
        if (typeof item === 'bigint') {
          return String(item);
        }
        if (typeof item === 'object' && item !== null) {
          while (parents.length > 0 && parents[parents.length - 1] !== this) {
            parents.pop();
          }
          if (parents.includes(item)) {
            return '[Circular]';
          }
          parents.push(item);
        }
        return item;
      },
      2,
    );
    return json ?? String(value);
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
        [attr.aria-label]="t.inspector"
        (pointerdown)="$event.stopPropagation()"
        (keydown.escape)="onEscape($event)"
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
                {{ t.status[info.status] }}
              </span>
            }
            <button
              type="button"
              class="nf-inspector__close"
              (click)="close()"
              [attr.aria-label]="t.closeInspector"
            >
              &times;
            </button>
          </div>
        </header>

        <div class="nf-inspector__metrics">
          @if (info.latencyMs !== undefined) {
            <div class="nf-inspector__metric">
              <span>{{ t.latency }}</span>
              <strong>{{ format.duration(info.latencyMs) }}</strong>
            </div>
          }
          @if (info.tokens !== undefined) {
            <div class="nf-inspector__metric">
              <span>{{ t.tokens }}</span>
              <strong>{{ format.number(info.tokens) }}</strong>
            </div>
          }
          @if (info.bytes !== undefined) {
            <div class="nf-inspector__metric">
              <span>{{ t.payload }}</span>
              <strong>{{ format.bytes(info.bytes) }}</strong>
            </div>
          }
          @if (info.costUsd !== undefined) {
            <div class="nf-inspector__metric">
              <span>{{ t.cost }}</span>
              <strong>{{ format.cost(info.costUsd) }}</strong>
            </div>
          }
        </div>

        @if (info.error) {
          <div class="nf-inspector__error">
            <strong>{{ t.error }}</strong> {{ info.error }}
          </div>
        }

        @if (info.inputJson) {
          <section class="nf-inspector__section">
            <div class="nf-inspector__section-head">
              <span>{{ t.inputPayload }}</span>
              <button
                type="button"
                class="nf-inspector__copy"
                (click)="copyText(info.inputJson, 'input')"
              >
                {{ copyLabel('input') }}
              </button>
            </div>
            <pre
              class="nf-inspector__code"
              tabindex="0"
              role="region"
              [attr.aria-label]="t.inputPayload"
              >{{ info.inputJson }}</pre
            >
          </section>
        }

        @if (info.outputJson) {
          <section class="nf-inspector__section">
            <div class="nf-inspector__section-head">
              <span>{{ info.kind === 'edge' ? t.transferredPayload : t.outputPayload }}</span>
              <button
                type="button"
                class="nf-inspector__copy"
                (click)="copyText(info.outputJson, 'output')"
              >
                {{ copyLabel('output') }}
              </button>
            </div>
            <pre
              class="nf-inspector__code"
              tabindex="0"
              role="region"
              [attr.aria-label]="
                info.kind === 'edge' ? t.transferredPayload : t.outputPayload
              "
              >{{ info.outputJson }}</pre
            >
          </section>
        }

        @if (!info.inputJson && !info.outputJson && !info.error) {
          <p class="nf-inspector__empty">
            {{ info.kind === 'edge' ? t.noEdgePayload : t.noNodePayload }}
          </p>
        }
        <span class="nf-sr-only" role="status">{{ copyStatus() }}</span>
      </aside>
    }
  `,
})
export class NFlowPayloadInspectorComponent {
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  protected readonly format = injectNFlowFormat();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private opener: HTMLElement | null = null;
  private copyTimer: ReturnType<typeof setTimeout> | undefined;

  /** Anchor point for this panel within the viewport. */
  readonly position = input<NFlowPanelPosition>('top-right');
  private readonly copyResult = signal<{
    section: 'input' | 'output';
    copied: boolean;
  } | null>(null);
  protected readonly copyStatus = computed(() => {
    const result = this.copyResult();
    return !result ? '' : result.copied ? this.t.copied : this.t.copyFailed;
  });

  constructor() {
    effect(() => {
      const target = this.store.inspectedTarget();
      clearTimeout(this.copyTimer);
      this.copyResult.set(null);
      if (target) {
        const host = this.host.nativeElement;
        const active = host.ownerDocument.activeElement as HTMLElement | null;
        if (active && !host.contains(active)) {
          this.opener = active;
        }
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copyTimer));
  }

  protected copyLabel(section: 'input' | 'output'): string {
    return this.copyResult()?.section === section
      ? this.copyStatus()
      : this.t.copy;
  }

  protected readonly details = computed(() => {
    const target = this.store.inspectedTarget();
    if (!target) {
      return null;
    }

    const execState = this.store.executionState();

    if (target.kind === 'node') {
      const node = this.store.nodes().find((n) => n.id === target.id);
      const telemetry = execState.nodeTelemetry[target.id];
      const title = this.store.nodeLabel(target.id);

      return {
        kind: 'node' as const,
        kindLabel: this.t.nodeTelemetry,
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
      ? `${this.store.nodeLabel(edge.source)} → ${this.store.nodeLabel(edge.target)}`
      : target.id;

    return {
      kind: 'edge' as const,
      kindLabel: this.t.edgePayload,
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
    const host = this.host.nativeElement;
    if (host.contains(host.ownerDocument.activeElement)) {
      // The button with the focus goes away, so it goes back to where it was.
      if (this.opener?.isConnected) {
        this.opener.focus({ preventScroll: true });
      } else {
        focusCanvas(host);
      }
    }
    this.opener = null;
    this.store.clearInspection();
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.close();
  }

  protected async copyText(
    text: string,
    section: 'input' | 'output',
  ): Promise<void> {
    let copied = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // No permission, or a page without HTTPS.
      copied = false;
    }
    clearTimeout(this.copyTimer);
    this.copyResult.set({ section, copied });
    this.copyTimer = setTimeout(() => this.copyResult.set(null), 1800);
  }
}
