import { Component, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NInput,
  NSelectButton,
  type NBadgeVariant,
} from '@neuralangular/angular-ui';
import {
  ServiceTableModel,
  type ServiceRow,
  type ServiceSortKey,
  type ServiceStatus,
} from './data-table.model';
export * from './data-table.model';

@Component({
  selector: 'n-service-table',
  imports: [
    DecimalPipe,
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NIcon,
    NInput,
    NSelectButton,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    n-input {
      margin-bottom: 14px;
    }
    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--n-border-1);
      border-radius: 12px;
    }
    .table-wrap:focus-visible,
    th button:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: -2px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th,
    td {
      text-align: start;
      padding: 10px 12px;
      border-bottom: 1px solid var(--n-border-1);
      white-space: nowrap;
    }
    thead th {
      padding: 0;
      color: var(--n-text-2);
      font-size: 12px;
    }
    tbody th {
      color: var(--n-text-1);
      font-weight: 620;
    }
    th button {
      display: flex;
      align-items: center;
      gap: 4px;
      width: 100%;
      min-height: var(--n-touch-target, 40px);
      padding: 8px 12px;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    th button:hover,
    th[aria-sort] {
      color: var(--n-text-1);
    }
    th button .idle {
      opacity: 0;
    }
    th button:hover .idle {
      opacity: 0.5;
    }
    .number {
      text-align: end;
      font-variant-numeric: tabular-nums;
    }
    .number button {
      justify-content: flex-end;
    }
    .check {
      width: 44px;
      padding: 0;
    }
    .check label {
      display: grid;
      place-items: center;
      min-width: 44px;
      min-height: 40px;
      cursor: pointer;
    }
    .check input {
      width: 17px;
      height: 17px;
      margin: 0;
      accent-color: var(--n-color-primary);
      cursor: inherit;
    }
    tr:last-child th,
    tr:last-child td {
      border-bottom: 0;
    }
    tr:last-child th[scope='col'] {
      border-bottom: 1px solid var(--n-border-1);
    }
    tr.is-selected {
      background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
    }
    .bulk-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 14px;
      margin-top: 12px;
      border-radius: 10px;
      border: 1px solid var(--n-color-primary);
    }
  `,
  templateUrl: './data-table.html',
})
export class ServiceTable {
  readonly rows = input.required<readonly ServiceRow[]>();
  readonly title = input('Services');
  readonly bulkAction = output<{ action: 'restart' | 'export'; rows: readonly ServiceRow[] }>();
  readonly model = new ServiceTableModel(this.rows);

  readonly columns: readonly {
    key: ServiceSortKey;
    label: string;
    numeric?: boolean;
  }[] = [
    { key: 'name', label: 'Service' },
    { key: 'region', label: 'Region' },
    { key: 'status', label: 'Status' },
    { key: 'latencyMs', label: 'p95 latency', numeric: true },
    { key: 'requestsPerMin', label: 'Requests/min', numeric: true },
  ];
  readonly tones: Record<ServiceStatus, NBadgeVariant> = {
    Active: 'success',
    Degraded: 'warning',
    Paused: 'neutral',
  };

  runBulk(action: 'restart' | 'export') {
    this.bulkAction.emit({ action, rows: this.model.selectedRows() });
  }
}
