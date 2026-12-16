import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  NFlowHandleComponent,
  NFlowNodeResizerComponent,
  NFlowNodeToolbarComponent,
  injectNFlow,
  injectNFlowNode,
} from '@neural/angular-flow';
import { NBadge, NIcon, NStatusDot, type NStatusDotStatus } from '@neural/angular-ui';

export interface WorkflowNodeData extends Record<string, unknown> {
  title: string;
  subtitle: string;
  kind: 'trigger' | 'router' | 'agent' | 'tool' | 'output';
  icon: string;
  badge: string;
  status: NStatusDotStatus;
  latency?: string;
  portType?: string;
  outputs?: readonly { id: string; label: string; portType?: string }[];
}

@Component({
  selector: 'app-workflow-node',
  standalone: true,
  imports: [
    NFlowHandleComponent,
    NFlowNodeResizerComponent,
    NFlowNodeToolbarComponent,
    NBadge,
    NIcon,
    NStatusDot,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <n-flow-node-toolbar position="top" [offset]="10">
      <button
        type="button"
        class="wf-toolbar-btn"
        title="Duplicate node (Ctrl+D)"
        (click)="onDuplicate()"
      >
        <n-icon name="copy" size="xs" />
        <span>Duplicate</span>
      </button>
      <button
        type="button"
        class="wf-toolbar-btn"
        title="Cycle execution status"
        (click)="onCycleStatus()"
      >
        <n-icon name="play" size="xs" />
        <span>Test</span>
      </button>
      <button
        type="button"
        class="wf-toolbar-btn wf-toolbar-btn--danger"
        title="Delete node"
        (click)="onDelete()"
      >
        <n-icon name="trash-2" size="xs" />
      </button>
    </n-flow-node-toolbar>

    <n-flow-node-resizer [minWidth]="220" [minHeight]="96" />

    <div
      class="wf-node"
      [class]="'wf-node wf-node--' + ctx.data().kind + (ctx.selected() ? ' wf-node--selected' : '') + (execStatus() ? ' wf-node--exec-' + execStatus() : '')"
    >
      @if (ctx.data().kind !== 'trigger') {
        <n-flow-handle
          type="target"
          position="left"
          id="in"
          [portType]="ctx.data().portType ?? 'any'"
          label="Input"
        />
      }

      <div class="wf-node__header">
        <span class="wf-node__icon">
          <n-icon [name]="ctx.data().icon" size="sm" />
        </span>
        <div class="wf-node__heading">
          <strong class="wf-node__title">{{ ctx.data().title }}</strong>
          <span class="wf-node__subtitle">{{ ctx.data().subtitle }}</span>
        </div>
        <n-status-dot [status]="effectiveDotStatus()" />
      </div>

      <div class="wf-node__footer">
        <n-badge [variant]="badgeVariant()">
          {{ execStatus() && execStatus() !== 'idle' ? execStatus() : ctx.data().badge }}
        </n-badge>
        @if (ctx.data().latency) {
          <span class="wf-node__metric">{{ ctx.data().latency }}</span>
        }
      </div>

      @if (ctx.data().outputs?.length) {
        <div class="wf-node__ports">
          @for (port of ctx.data().outputs; track port.id) {
            <div class="wf-node__port-row">
              <span>{{ port.label }}</span>
              <n-flow-handle
                type="source"
                position="right"
                [id]="port.id"
                [portType]="port.portType ?? 'any'"
                [label]="port.label"
              />
            </div>
          }
        </div>
      } @else if (ctx.data().kind !== 'output') {
        <n-flow-handle
          type="source"
          position="right"
          id="out"
          [portType]="ctx.data().portType ?? 'any'"
          label="Output"
        />
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
        min-width: 248px;
      }

      .wf-toolbar-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 7px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--n-text-1, #fff);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
      }

      .wf-toolbar-btn:hover {
        background: rgba(255, 255, 255, 0.1);
      }

      .wf-toolbar-btn--danger:hover {
        color: #f87171;
        background: rgba(234, 67, 53, 0.16);
      }

      .wf-node {
        position: relative;
        width: 100%;
        height: 100%;
        padding: 12px 14px;
        border-radius: var(--n-radius-md, 12px);
        border: 1px solid var(--n-border-2, rgba(255, 255, 255, 0.12));
        background: color-mix(in srgb, var(--n-surface-2, #141426) 94%, #000);
        color: var(--n-text-1, #fff);
        box-shadow: var(--n-elevation-2, 0 8px 24px rgba(0, 0, 0, 0.45));
        transition: border-color 140ms ease, box-shadow 140ms ease;
      }

      .wf-node--trigger {
        border-top: 2px solid var(--n-color-primary, #4285f4);
      }

      .wf-node--router {
        border-top: 2px solid var(--n-color-secondary, #7b5cf6);
      }

      .wf-node--agent {
        border-top: 2px solid var(--n-color-tertiary, #d946ef);
      }

      .wf-node--tool {
        border-top: 2px solid var(--n-color-warning, #fbbc05);
      }

      .wf-node--output {
        border-top: 2px solid var(--n-color-success, #34a853);
      }

      .wf-node--exec-running {
        border-color: var(--n-color-primary-bright, #669df6);
      }

      .wf-node--exec-success {
        border-color: var(--n-color-success, #34a853);
      }

      .wf-node--exec-error {
        border-color: var(--n-color-danger, #ea4335);
      }

      .wf-node--selected {
        border-color: var(--n-color-primary-bright, #669df6);
        box-shadow:
          0 0 0 2px rgba(66, 133, 244, 0.28),
          var(--n-glow-primary-sm, 0 0 18px rgba(66, 133, 244, 0.32));
      }

      .wf-node__header {
        display: flex;
        align-items: flex-start;
        gap: 10px;
      }

      .wf-node__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        flex-shrink: 0;
        border-radius: 8px;
        background: rgba(66, 133, 244, 0.14);
        color: var(--n-color-primary-bright, #669df6);
      }

      .wf-node__heading {
        display: flex;
        flex-direction: column;
        min-width: 0;
        flex: 1;
      }

      .wf-node__title {
        font-size: 13px;
        font-weight: 600;
        line-height: 1.3;
      }

      .wf-node__subtitle {
        font-size: 11px;
        color: var(--n-text-2, rgba(255, 255, 255, 0.58));
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .wf-node__footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid var(--n-border-1, rgba(255, 255, 255, 0.07));
      }

      .wf-node__metric {
        font-family: var(--n-font-mono, monospace);
        font-size: 11px;
        color: var(--n-text-2, rgba(255, 255, 255, 0.58));
      }

      .wf-node__ports {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid var(--n-border-1, rgba(255, 255, 255, 0.07));
      }

      .wf-node__port-row {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        padding-right: 4px;
        font-size: 11px;
        color: var(--n-text-2, rgba(255, 255, 255, 0.65));
      }

      .wf-node__port-row .nf-handle--right {
        right: -14px;
      }
    `,
  ],
})
export class WorkflowNodeComponent {
  protected readonly ctx = injectNFlowNode<WorkflowNodeData>();
  private readonly flow = injectNFlow();

  protected readonly execStatus = computed(() => this.ctx.node().status);

  protected readonly effectiveDotStatus = computed<NStatusDotStatus>(() => {
    const exec = this.execStatus();
    if (exec === 'running') {
      return 'busy';
    }
    if (exec === 'success') {
      return 'online';
    }
    if (exec === 'error') {
      return 'offline';
    }
    return this.ctx.data().status;
  });

  protected readonly badgeVariant = computed(() => {
    const exec = this.execStatus();
    if (exec === 'running') {
      return 'warning' as const;
    }
    if (exec === 'success') {
      return 'success' as const;
    }
    if (exec === 'error') {
      return 'danger' as const;
    }
    switch (this.ctx.data().kind) {
      case 'trigger':
        return 'info' as const;
      case 'router':
        return 'secondary' as const;
      case 'agent':
        return 'primary' as const;
      case 'tool':
        return 'warning' as const;
      case 'output':
        return 'success' as const;
      default:
        return 'info' as const;
    }
  });

  protected onDuplicate(): void {
    this.flow.duplicateNode(this.ctx.id);
  }

  protected onCycleStatus(): void {
    const order = [
      'idle',
      'queued',
      'running',
      'success',
      'error',
      'skipped',
    ] as const;
    const current = this.ctx.node().status ?? 'idle';
    const next = order[(order.indexOf(current) + 1) % order.length];
    this.flow.setNodeStatus(this.ctx.id, next);
  }

  protected onDelete(): void {
    this.flow.deleteNode(this.ctx.id);
  }
}
