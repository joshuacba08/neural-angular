import { Component, inject, input, OnChanges, output } from '@angular/core';
import {
  NBadge,
  NCard,
  NEmptyState,
  NIcon,
  NSelectButton,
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
  imports: [NBadge, NCard, NEmptyState, NIcon, NSelectButton, NSwitch],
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
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .server-row {
      position: relative;
      display: flex;
      align-items: center;
      gap: 10px;
      padding-inline-end: 14px;
      border-radius: 12px;
      border: 1px solid var(--n-border-1);
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .server-row:hover {
      border-color: color-mix(in srgb, var(--n-color-primary) 45%, var(--n-border-1));
    }
    .server-row:has([aria-current]) {
      border-color: var(--n-color-primary);
      background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
    }
    .server-btn {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
      padding: 12px 0 12px 14px;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: start;
      overflow-wrap: anywhere;
      cursor: pointer;
      outline: none;
    }
    .server-btn::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 11px;
    }
    .server-btn:focus-visible::after {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .server-btn small {
      display: block;
    }
    .server-row n-switch {
      position: relative;
      z-index: 1;
    }
    .schema-panel {
      padding: 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 12px;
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
  readonly enabledChanged = output<{ id: string; enabled: boolean }>();
  readonly store = inject(McpRegistryStore);

  readonly permissions: readonly { id: McpPermission; label: string }[] = [
    { id: 'auto', label: 'Run' },
    { id: 'ask', label: 'Ask me' },
    { id: 'blocked', label: 'Block' },
  ];
  readonly labels: Record<McpPermission, string> = {
    auto: 'runs without asking',
    ask: 'asks first',
    blocked: 'blocked',
  };

  ngOnChanges() {
    this.store.load(this.servers());
  }

  permissionOf(server: McpToolServer) {
    return this.permissions.find((item) => item.id === server.permission);
  }

  toggle(id: string, enabled: boolean) {
    this.store.toggleEnabled(id);
    this.enabledChanged.emit({ id, enabled });
  }

  updatePolicy(id: string, permission: McpPermission) {
    this.store.setPermission(id, permission);
    this.policyChanged.emit({ id, permission });
  }
}
