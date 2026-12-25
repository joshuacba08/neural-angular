import { Component, inject, input, OnChanges, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NSwitch,
} from '@neuralangular/angular-ui';
import {
  McpRegistryStore,
  type McpPermission,
  type McpToolServer,
} from './mcp-tools.store';
export * from './mcp-tools.store';

@Component({
  selector: 'n-mcp-tools',
  imports: [NBadge, NButton, NCard, NIcon, NSwitch],
  providers: [McpRegistryStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .mcp-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
      gap: 16px;
      align-items: start;
    }
    .server-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .server-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--n-border-1);
      cursor: pointer;
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .server-row.is-selected {
      border-color: var(--n-color-primary);
      background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
    }
    .schema-panel {
      padding: 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    pre {
      margin: 0;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-border-1) 24%, transparent);
      font-family: monospace;
      font-size: 12px;
      white-space: pre-wrap;
      overflow-x: auto;
      color: var(--n-text-1);
    }
    @container (max-width: 600px) {
      .mcp-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './mcp-tools.html',
})
export class McpToolRegistry implements OnChanges {
  readonly servers = input.required<readonly McpToolServer[]>();
  readonly policyChanged = output<{ id: string; permission: McpPermission }>();
  readonly store = inject(McpRegistryStore);

  readonly permissions: readonly { id: McpPermission; label: string }[] = [
    { id: 'auto', label: 'Auto' },
    { id: 'ask', label: 'Ask' },
    { id: 'blocked', label: 'Blocked' },
  ];

  ngOnChanges() {
    this.store.load(this.servers());
  }

  updatePolicy(id: string, permission: McpPermission) {
    this.store.setPermission(id, permission);
    this.policyChanged.emit({ id, permission });
  }
}
