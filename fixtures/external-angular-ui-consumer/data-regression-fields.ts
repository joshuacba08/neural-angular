import { Component, signal } from '@angular/core';
import {
  NPickList,
  NTable,
  NTimeline,
  NTimelineItem,
  NTree,
  NTreeTable,
  type NPickListItem,
  type NTreeNode,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-data-regression-fields',
  imports: [NPickList, NTable, NTimeline, NTimelineItem, NTree, NTreeTable],
  template: `
    <section aria-label="Filtered queue">
      <n-pick-list
        [filter]="true"
        [source]="source()"
        [target]="target()"
        (sourceChange)="source.set($event)"
        (targetChange)="target.set($event)"
      />
      <output aria-label="Filtered source">{{ labels(source()) }}</output>
      <output aria-label="Filtered target">{{ labels(target()) }}</output>
    </section>
    <section aria-label="CSV export">
      <n-table #table [columns]="tableColumns" [data]="tableRows" />
      <n-tree-table #treeTable [columns]="treeColumns" [value]="treeRows" />
      <pre data-testid="table-csv">{{ json(table.exportCsv()) }}</pre>
      <pre data-testid="tree-csv">{{ json(treeTable.exportCsv()) }}</pre>
    </section>
    <section aria-label="Sortable tables">
      <n-table [columns]="sortColumns" [data]="sortRows" [sortable]="true" />
      <n-tree-table [columns]="sortTreeColumns" [value]="sortTreeRows" />
    </section>
    <section aria-label="Selectable tree">
      <n-tree [data]="nodes" [filter]="true" (nodeSelect)="recordNode($event)" />
      <output aria-label="Selected nodes">{{ selected().join(' | ') }}</output>
    </section>
    <section aria-label="Alternate timeline" style="width: 600px">
      <n-timeline align="alternate">
        <n-timeline-item title="First event" />
        <n-timeline-item title="Second event" />
        <n-timeline-item title="Third event" />
      </n-timeline>
    </section>
  `,
})
export class DataRegressionFields {
  readonly source = signal<NPickListItem[]>(
    ['Apple', 'Match one', 'Banana', 'Match two', 'Match three'].map(
      (label) => ({ label }),
    ),
  );
  readonly target = signal<NPickListItem[]>(
    ['Kept one', 'Other', 'Kept two'].map((label) => ({ label })),
  );
  readonly tableColumns = [
    { key: 'name', label: 'Name' },
    { key: 'note', label: 'Note "x"' },
  ];
  readonly tableRows = [{ id: 1, name: 'Monitor 27" 4K', note: 'a,b\nc\\d' }];
  readonly treeColumns = [{ field: 'name', header: 'Name' }];
  readonly treeRows = [
    {
      key: 'root',
      expanded: true,
      data: { name: 'Root "1"' },
      children: [{ key: 'child', data: { name: 'Child' } }],
    },
  ];
  readonly sortColumns = [{ key: 'name', label: 'Name' }];
  readonly sortRows = ['b', 'c', 'a'].map((name, id) => ({ id, name }));
  readonly sortTreeColumns = [{ field: 'name', header: 'Name', sortable: true }];
  readonly sortTreeRows = this.sortRows.map(({ name }) => ({
    key: name,
    data: { name },
  }));
  readonly leaf: NTreeNode = { label: 'Leaf node' };
  readonly nodes: NTreeNode[] = [
    { label: 'Branch node', expanded: true, children: [this.leaf] },
  ];
  readonly selected = signal<string[]>([]);

  labels(items: NPickListItem[]): string {
    return items.map((item) => item.label).join(', ');
  }

  json(value: string): string {
    return JSON.stringify(value);
  }

  recordNode(node: NTreeNode): void {
    // Filtering renders copies, so check that the original node is emitted.
    const original = node === this.leaf || node === this.nodes[0];
    this.selected.update((all) => [...all, `${node.label}:${original}`]);
  }
}
