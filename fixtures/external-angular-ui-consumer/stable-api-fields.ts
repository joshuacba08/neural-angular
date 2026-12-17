import { Component, signal } from '@angular/core';
import {
  NCarousel,
  NContextMenu,
  NDock,
  NMegaMenu,
  type NMegaMenuItem,
  NMenubar,
  type NMenuItem,
  NOrderList,
  NPaginator,
  NPopoverComponent,
  NTable,
  type NTableColumn,
  NTieredMenu,
  NTreeTable,
  type NTreeTableNode,
} from '@neuralangular/angular-ui';

type TableRow = { name: string; date: string };
type FileRow = { name: string; date: Date };

@Component({
  selector: 'app-stable-api-fields',
  imports: [
    NCarousel,
    NContextMenu,
    NDock,
    NMegaMenu,
    NMenubar,
    NOrderList,
    NPaginator,
    NPopoverComponent,
    NTable,
    NTieredMenu,
    NTreeTable,
  ],
  template: `
    <section aria-label="Menu links">
      <n-menubar [model]="links" (itemSelect)="record($event.label)" />
      <n-mega-menu [model]="mega" (itemSelect)="record($event.label)" />
      <n-dock [model]="dock" (itemSelect)="record($event.label)" />
      <button type="button" (click)="context.showAt(100, 100)">
        Open link menu
      </button>
      <n-context-menu #context ariaLabel="Link menu" [model]="links" />
      <button type="button" (click)="tiered.toggle($event)">
        Open tiered links
      </button>
      <n-tiered-menu
        #tiered
        popup
        ariaLabel="Tiered links"
        [model]="links"
        (opened)="record('opened')"
        (closed)="record('closed')"
      />
      <output aria-label="Menu log">{{ log().join(' | ') }}</output>
      <p>Empty space</p>
    </section>

    <section aria-label="Paged results">
      <n-paginator
        compact
        showJumpToPage
        ariaLabel="Short list"
        [totalRecords]="total()"
        [rows]="15"
        [(first)]="first"
        [rowsPerPageOptions]="[10, 20]"
        (pageChange)="changes.set(changes() + 1)"
      />
      <output aria-label="Page changes">{{ changes() }}</output>
      <button type="button" (click)="total.set(20)">Shorten list</button>
    </section>

    <section aria-label="Late rows">
      <n-tree-table
        filter
        selectionMode="multiple"
        [columns]="columns"
        [value]="rows()"
        [(selection)]="selection"
      />
      <output aria-label="Selected rows">{{ selection().join(',') }}</output>
      <button type="button" (click)="loadRows()">Load rows</button>
    </section>

    <section aria-label="Order selection">
      <n-order-list
        header="Steps"
        [value]="steps"
        [(selection)]="selectedSteps"
      />
      <output aria-label="Selected steps">{{
        selectedSteps().join(',')
      }}</output>
    </section>

    <section aria-label="Attribute options">
      <n-table
        paginator
        globalFilter
        stickyHeader
        [columns]="tableColumns"
        [data]="tableRows"
        [rows]="15"
      />
      <button type="button" (click)="info.toggle($event)">Open info</button>
      <n-popover
        #info
        (opened)="popoverLog.set('opened')"
        (closed)="popoverLog.set('closed')"
      >
        Info text
      </n-popover>
      <output aria-label="Popover log">{{ popoverLog() }}</output>
    </section>

    <section aria-label="Responsive media">
      <n-carousel
        ariaLabel="Responsive slides"
        showProgress
        [value]="[1, 2, 3, 4, 5, 6]"
        [numVisible]="3"
        [responsiveOptions]="[
          { breakpoint: '600px', numVisible: 1 },
          { breakpoint: '900px', numVisible: 2, numScroll: 1 },
        ]"
      />
    </section>
  `,
})
export class StableApiFields {
  protected readonly links: NMenuItem[] = [
    {
      label: 'More',
      items: [
        { label: 'Guide', url: '#guide', target: '_blank', badge: 'New' },
        { separator: true },
        { label: 'Local', url: '#local', shortcut: 'L' },
        { label: 'Closed', url: '#closed', disabled: true },
      ],
    },
    { separator: true },
    { label: 'Home', url: '#home' },
  ];
  protected readonly mega: NMegaMenuItem[] = [
    {
      label: 'Products',
      columns: [
        {
          items: [
            { label: 'Hosting', url: '#hosting', target: '_blank' },
            { separator: true },
            { label: 'Agents' },
          ],
        },
      ],
    },
    { label: 'Pricing', url: '#pricing' },
    { label: 'Contact' },
  ];
  protected readonly dock: NMenuItem[] = [
    { label: 'Mail', icon: 'mail', url: '#mail', badge: '3' },
    { separator: true },
    { label: 'Music' },
  ];
  protected readonly log = signal<string[]>([]);
  protected readonly total = signal(100);
  protected readonly first = signal(0);
  protected readonly changes = signal(0);
  protected readonly columns = [
    { field: 'name', header: 'Name' },
    { field: 'date', header: 'Date', sortable: true },
  ];
  protected readonly rows = signal<NTreeTableNode<FileRow>[]>([]);
  protected readonly selection = signal<string[]>([]);
  protected readonly tableColumns: NTableColumn<TableRow>[] = [
    { key: 'name', label: 'Name' },
    { key: 'date', label: 'Date' },
  ];
  protected readonly tableRows = Array.from({ length: 40 }, (_, index) => ({
    name: `File ${index + 1}`,
    date: '2026',
  }));
  protected readonly popoverLog = signal('');
  protected readonly steps = ['Plan', 'Build', 'Ship'];
  protected readonly selectedSteps = signal<string[]>(['Build']);

  protected record(text: string | undefined): void {
    this.log.update((all) => [...all, text ?? '']);
  }

  protected loadRows(): void {
    this.rows.set([
      {
        key: 'r1',
        expanded: true,
        data: { name: 'Docs', date: new Date(2026, 1, 1) },
        children: [
          { key: 'r2', data: { name: 'Intro', date: new Date(2026, 1, 2) } },
        ],
      },
      { key: 'r3', data: { name: 'Media', date: new Date(2025, 8, 1) } },
      {
        key: 'r4',
        selectable: false,
        data: { name: 'System', date: new Date(2025, 3, 1) },
      },
    ]);
  }
}
