import { Component, signal } from '@angular/core';
import {
  NButton,
  NDataView,
  NListItem,
  NOrderList,
  NOrgChart,
  type NOrgChartNode,
  NPickList,
  type NPickListItem,
  NTable,
  NTemplate,
  NTree,
  type NTreeNode,
  NTreeTable,
  NVirtualItemTemplate,
  NVirtualScroller,
} from '@neuralangular/angular-ui';

interface City {
  id: number;
  name: string;
  people: number;
}

/** Data components in the cases that are easy to miss. */
@Component({
  selector: 'app-data-behavior-fields',
  imports: [
    NButton,
    NDataView,
    NListItem,
    NOrderList,
    NOrgChart,
    NPickList,
    NTable,
    NTemplate,
    NTree,
    NTreeTable,
    NVirtualItemTemplate,
    NVirtualScroller,
  ],
  template: `
    <section aria-label="Data behavior">
      <n-table
        ariaLabel="Cities"
        globalFilter
        paginator
        selectionMode="multiple"
        [columns]="cityColumns"
        [data]="cities()"
        [rows]="2"
        [rowsPerPageOptions]="[2, 4]"
        [(first)]="cityFirst"
        [(selection)]="chosenCities"
      >
        <ng-template nTemplate="actions" let-row="row">
          <n-button size="sm" (click)="opened.set(row.name)">
            Open {{ row.name }}
          </n-button>
        </ng-template>
      </n-table>
      <output aria-label="Chosen cities">{{ names(chosenCities()) }}</output>
      <output aria-label="Opened city">{{ opened() }}</output>
      <button type="button" (click)="keepTwoCities()">Keep two cities</button>

      <n-table
        ariaLabel="Server rows"
        paginator
        [columns]="serverColumns"
        [data]="serverRows()"
        [rows]="2"
        [totalRecords]="6"
        [first]="serverFirst()"
        (firstChange)="loadServerRows($event)"
      />

      <n-table
        ariaLabel="Rows without id"
        selectionMode="multiple"
        [columns]="serverColumns"
        [data]="rowsWithoutId"
      />

      <n-table
        ariaLabel="Slow rows"
        [columns]="serverColumns"
        [data]="slowRows()"
        [loading]="slow()"
      />
      <button type="button" (click)="slowRows.set(rowsWithoutId)">
        Receive rows
      </button>
      <button type="button" (click)="slow.set(false)">Stop loading</button>

      <n-tree
        ariaLabel="Long tree"
        filter
        [data]="longTree"
        [(selection)]="chosenNode"
      />
      <output aria-label="Chosen node">{{ chosenNode()?.label }}</output>

      <n-tree-table
        title="Regions"
        filter
        selectionMode="multiple"
        [columns]="regionColumns"
        [value]="regions"
        [(selection)]="chosenRegions"
      />

      <n-data-view
        layout="list"
        showToolbar
        filter
        paginator
        [data]="files()"
        [rows]="2"
        [first]="2"
        [sortOptions]="[{ label: 'Name', field: 'name' }]"
      >
        <ng-template nListItem let-item>
          <p class="file">{{ item.name }}</p>
        </ng-template>
      </n-data-view>
      <button type="button" (click)="files.set(files().slice(0, 2))">
        Keep two files
      </button>

      <n-order-list header="Steps" [(value)]="steps" />

      <n-pick-list
        filter
        sourceHeader="Free seats"
        targetHeader="Taken seats"
        [source]="seats"
      />

      <n-virtual-scroller
        ariaLabel="Actions list"
        [items]="numbers"
        [itemSize]="40"
        [scrollHeight]="200"
      >
        <ng-template nVirtualItem let-item>
          <button type="button">Action {{ item }}</button>
        </ng-template>
      </n-virtual-scroller>

      <div data-testid="org-frame" style="width: 320px">
        <n-org-chart zoomable [data]="wideChart" />
      </div>
    </section>
  `,
})
export class DataBehaviorFields {
  readonly slow = signal(true);
  readonly slowRows = signal<object[]>([]);
  readonly chosenNode = signal<NTreeNode | null>(null);
  readonly cityColumns = [
    { key: 'name', label: 'Name' },
    {
      key: 'people',
      label: 'People',
      format: (value: unknown) => `${value} thousand`,
    },
    { key: 'actions', label: '' },
  ];
  readonly cities = signal<City[]>([
    { id: 1, name: 'Málaga', people: 580 },
    { id: 2, name: 'Bilbao', people: 345 },
    { id: 3, name: 'Málaga Este', people: 60 },
    { id: 4, name: 'Vigo', people: 293 },
    { id: 5, name: 'Lugo', people: 98 },
  ]);
  readonly cityFirst = signal(0);
  readonly chosenCities = signal<City[]>([]);
  readonly opened = signal('');

  readonly serverColumns = [{ key: 'name', label: 'Name' }];
  readonly serverFirst = signal(0);
  readonly serverRows = signal(this.serverPage(0));
  readonly rowsWithoutId = [{ name: 'North' }, { name: 'South' }];

  readonly longTree: NTreeNode[] = [
    {
      label: 'Archive',
      expanded: true,
      children: Array.from({ length: 40 }, (_, index) => ({
        label: `Informe año ${index + 1}`,
      })),
    },
  ];

  readonly regionColumns = [{ field: 'name', header: 'Name' }];
  readonly chosenRegions = signal<string[]>([]);
  readonly regions = [
    {
      key: 'galicia',
      data: { name: 'Galicia' },
      children: [
        { key: 'lugo', data: { name: 'Lugo' } },
        { key: 'vigo', data: { name: 'Vigo' } },
      ],
    },
    { key: 'asturias', data: { name: 'Asturias' } },
  ];

  readonly files = signal([
    { id: 1, name: 'Página 10', meta: { author: 'Zoë' } },
    { id: 2, name: 'Página 2', meta: { author: 'Ana' } },
    { id: 3, name: 'Página 1', meta: { author: 'Ana' } },
  ]);

  readonly steps = signal([
    { id: 'a', label: 'Plan' },
    { id: 'b', label: 'Build' },
    { id: 'c', label: 'Ship' },
  ]);

  readonly seats: NPickListItem[] = [
    { label: 'Aisle 1' },
    { label: 'Aisle 2' },
    { label: 'Window 1' },
  ];

  readonly numbers = Array.from({ length: 500 }, (_, index) => index + 1);

  readonly wideChart: NOrgChartNode[] = [
    {
      label: 'Board',
      children: ['Sales', 'Sales', 'Legal', 'Design', 'Support'].map(
        (label) => ({ label }),
      ),
    },
  ];

  names(cities: City[]): string {
    return cities.map((city) => city.name).join(', ');
  }

  keepTwoCities(): void {
    this.cities.set(this.cities().slice(0, 2));
  }

  loadServerRows(first: number): void {
    this.serverFirst.set(first);
    this.serverRows.set(this.serverPage(first));
  }

  private serverPage(first: number) {
    return [1, 2].map((offset) => ({
      id: first + offset,
      name: `Row ${first + offset}`,
    }));
  }
}
