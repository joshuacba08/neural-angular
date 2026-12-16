import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal,
} from '@angular/core';
import {
  NBadge,
  NTable,
  NTemplate,
  type NTableColumn,
} from '@neuralangular/angular-ui';

export interface Model {
  id: string;
  name: string;
  requests: number;
  status: 'active' | 'paused';
}

@Component({
  selector: 'app-model-table',
  imports: [NBadge, NTable, NTemplate],
  template: `
    <n-table
      ariaLabel="Models"
      dataKey="id"
      selectionMode="multiple"
      paginatorLabel="models"
      emptyTitle="No models"
      emptyDescription="Models appear here once you add one."
      [columns]="columns"
      [data]="models()"
      [paginator]="true"
      [globalFilter]="true"
      [(selection)]="selected"
    >
      <ng-template nTemplate="status" let-value>
        <n-badge [variant]="value === 'active' ? 'success' : 'neutral'">
          {{ value }}
        </n-badge>
      </ng-template>
    </n-table>
    <p aria-live="polite">Selected: {{ selected().length }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModelTable {
  readonly models = input.required<readonly Model[]>();

  protected readonly selected = signal<Model[]>([]);
  protected readonly columns: readonly NTableColumn<Model>[] = [
    { key: 'name', label: 'Name', sortable: true },
    {
      key: 'requests',
      label: 'Requests',
      align: 'end',
      sortable: true,
      format: (value) => Number(value).toLocaleString('en'),
    },
    { key: 'status', label: 'Status' },
  ];
}
