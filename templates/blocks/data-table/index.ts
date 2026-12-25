import { Component, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NInput,
} from '@neuralangular/angular-ui';
import { ServiceTableModel, type ServiceRow } from './data-table.model';
export * from './data-table.model';

@Component({
  selector: 'n-service-table',
  imports: [DecimalPipe, NBadge, NButton, NCard, NEmptyState, NInput],
  styleUrl: '../shared/workspace.css',
  styles: `
    .controls {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .controls n-input {
      flex: 1;
      min-width: 190px;
      margin-bottom: 0;
    }
    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--n-border-1);
      border-radius: 12px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th,
    td {
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid var(--n-border-1);
      white-space: nowrap;
    }
    th {
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--n-text-2);
    }
    tr:last-child td {
      border-bottom: 0;
    }
    tr.is-selected {
      background: color-mix(in srgb, var(--n-color-primary) 10%, transparent);
    }
    .bulk-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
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
  readonly bulkAction = output<{ action: 'restart' | 'export'; rows: readonly ServiceRow[] }>();
  readonly model = new ServiceTableModel(this.rows);

  runBulk(action: 'restart' | 'export') {
    this.bulkAction.emit({ action, rows: this.model.selectedRows() });
  }
}
