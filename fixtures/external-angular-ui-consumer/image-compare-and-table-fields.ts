import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  NButton,
  NImageCompare,
  NTable,
  type NTableColumn,
} from '@neuralangular/angular-ui';

interface AssetRow {
  id: string;
  name: string;
}

@Component({
  selector: 'app-image-compare-and-table-fields',
  imports: [NButton, NImageCompare, NTable, ReactiveFormsModule],
  template: `
    <section aria-label="Image comparison field">
      <n-image-compare
        style="max-width: 420px"
        [afterSrc]="image"
        [formControl]="comparison"
        [disabled]="comparisonLocked()"
        (valueChange)="comparisonEdits.set(comparisonEdits() + 1)"
      />
      <output aria-label="Comparison form value">{{ comparison.value ?? 'empty' }}</output>
      <output aria-label="Comparison touched">{{ comparison.touched }}</output>
      <output aria-label="Comparison edits">{{ comparisonEdits() }}</output>
      <n-button (click)="comparison.setValue(72)">Set comparison</n-button>
      <n-button (click)="comparison.reset()">Reset comparison</n-button>
      <n-button (click)="comparison.disable()">Disable comparison</n-button>
      <n-button (click)="comparison.enable()">Enable comparison</n-button>
      <n-button (click)="comparisonLocked.set(!comparisonLocked())">Toggle comparison lock</n-button>
    </section>
    <section aria-label="Standalone comparison field">
      <n-image-compare style="max-width: 420px" [afterSrc]="image" [(value)]="standaloneComparison" />
      <output aria-label="Standalone comparison value">{{ standaloneComparison() }}</output>
    </section>
    <form [formGroup]="assets" (ngSubmit)="submits.set(submits() + 1)" aria-label="Asset selection form">
      <n-table
        [columns]="columns"
        [data]="rows"
        [sortable]="true"
        [paginator]="true"
        [rows]="2"
        selectionMode="multiple"
        formControlName="selected"
        (selectionChange)="selectedRows.set(rowIds($event))"
      />
      <output aria-label="Asset form value">{{ rowIds(selected.value) }}</output>
      <output aria-label="Asset selection event">{{ selectedRows() }}</output>
      <output aria-label="Asset selection touched">{{ selected.touched }}</output>
      <output aria-label="Asset form submits">{{ submits() }}</output>
      <n-button (click)="selected.setValue([rows[1]])">Set assets</n-button>
      <n-button (click)="selected.reset()">Reset assets</n-button>
      <n-button (click)="selected.disable()">Disable asset selection</n-button>
      <n-button (click)="selected.enable()">Enable asset selection</n-button>
    </form>
    <section aria-label="Single asset field">
      <n-table [columns]="columns" [data]="rows" selectionMode="single" [formControl]="single" />
      <output aria-label="Single asset value">{{ single.value?.id ?? 'empty' }}</output>
    </section>
    <section aria-label="Standalone asset selection">
      <n-table [columns]="columns" [data]="rows" selectionMode="multiple" [(selection)]="standaloneRows" />
      <output aria-label="Standalone assets">{{ rowIds(standaloneRows()) }}</output>
    </section>
  `,
})
export class ImageCompareAndTableFields {
  protected readonly image = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%229%22/%3E';
  protected readonly comparison = new FormControl(26, { updateOn: 'blur' });
  protected readonly comparisonLocked = signal(false);
  protected readonly comparisonEdits = signal(0);
  protected readonly standaloneComparison = signal(30);

  protected readonly rows: AssetRow[] = [
    { id: 'a', name: 'Alpha' },
    { id: 'b', name: 'Bravo' },
    { id: 'c', name: 'Charlie' },
  ];
  protected readonly columns: NTableColumn[] = [{ key: 'name', label: 'Name' }];
  protected readonly selected = new FormControl<AssetRow[] | null>([{ ...this.rows[0] }], { updateOn: 'blur' });
  protected readonly assets = new FormGroup({ selected: this.selected });
  protected readonly single = new FormControl<AssetRow | null>({ ...this.rows[1] }, { updateOn: 'blur' });
  protected readonly standaloneRows = signal<AssetRow[]>([]);
  protected readonly selectedRows = signal('');
  protected readonly submits = signal(0);

  protected rowIds(rows: AssetRow[] | null): string {
    return rows?.map(({ id }) => id).join(', ') ?? 'empty';
  }
}
