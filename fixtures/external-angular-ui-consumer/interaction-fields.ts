import {
  Component,
  LOCALE_ID,
  type TemplateRef,
  inject,
  signal,
} from '@angular/core';
import {
  NAlert,
  NBottomSheet,
  NBottomSheetService,
  NBreadcrumb,
  NChip,
  NConfirmDialog,
  NConfirmPopup,
  NConfirmationService,
  NDataView,
  NDatePicker,
  NDialogComponent,
  NDrawerComponent,
  NEURAL_MESSAGES,
  NEURAL_MESSAGES_ES,
  NFieldset,
  NFileCard,
  NInplace,
  NInputTags,
  NListItem,
  NMessage,
  NMessageService,
  NOrderList,
  NOrgChart,
  NPaginator,
  NPanel,
  NPopoverComponent,
  NScrollTop,
  NSidebar,
  NSidebarItem,
  NSpeedDial,
  NSpeedDialItem,
  NSplitter,
  NTable,
  NTemplate,
  NTerminal,
  NTerminalService,
  NTieredMenu,
  NToastComponent,
  NVoiceOrb,
  type NTableColumn,
} from '@neuralangular/angular-ui';

interface Person {
  id: number;
  name: string;
  balance: number;
  joined: Date;
}

@Component({
  selector: 'app-localized-fields',
  imports: [NDatePicker, NPaginator, NTable],
  providers: [
    { provide: NEURAL_MESSAGES, useValue: NEURAL_MESSAGES_ES },
    { provide: LOCALE_ID, useValue: 'es' },
  ],
  template: `
    <section aria-label="Textos">
      <n-datepicker [firstDayOfWeek]="1" />
      <n-paginator [totalRecords]="30" />
      <n-table />
    </section>
  `,
})
export class LocalizedFields {}

@Component({
  selector: 'app-interaction-fields',
  imports: [
    LocalizedFields,
    NAlert,
    NBottomSheet,
    NBreadcrumb,
    NChip,
    NConfirmDialog,
    NConfirmPopup,
    NDataView,
    NDialogComponent,
    NDrawerComponent,
    NFieldset,
    NFileCard,
    NInplace,
    NInputTags,
    NListItem,
    NMessage,
    NOrderList,
    NOrgChart,
    NPaginator,
    NPanel,
    NPopoverComponent,
    NScrollTop,
    NSidebar,
    NSidebarItem,
    NSpeedDial,
    NSpeedDialItem,
    NSplitter,
    NTable,
    NTemplate,
    NTerminal,
    NTieredMenu,
    NToastComponent,
    NVoiceOrb,
  ],
  template: `
    <output aria-label="Interaction log">{{ log().join(' | ') }}</output>
    <section aria-label="Dismissible">
      <n-alert title="Build failed" closable (close)="record('alert closed')" />
      <n-message text="Saved" closable (close)="record('message closed')" />
      <n-chip removable (removed)="record('chip removed')">Beta</n-chip>
      <n-file-card
        name="clip.mp4"
        status="error"
        error="Too large"
        removable
        downloadable
        previewable
        (preview)="record('preview')"
        (download)="record('download')"
        (retry)="record('retry')"
        (removed)="record('removed')"
      />
      <n-voice-orb
        interactive
        label="Assistant"
        state="listening"
        (orbClick)="record('orb')"
      />
    </section>
    <section aria-label="Overlays">
      <button type="button" (click)="dialog.set(true)">Show settings</button>
      <n-dialog header="Settings" maximizable [(visible)]="dialog">
        <input aria-label="Workspace name" />
      </n-dialog>
      <button type="button" (click)="drawer.set(true)">Show filters</button>
      <n-drawer header="Filters" [(visible)]="drawer">
        <button type="button">Reset filters</button>
      </n-drawer>
      <button type="button" (click)="sheet.set(true)">Share project</button>
      <n-bottom-sheet
        header="Share"
        description="Choose who can see it."
        [(visible)]="sheet"
        (hide)="record('sheet hidden')"
      >
        <p>Anyone with the link</p>
        <button type="button" nBottomSheetFooter>Copy project link</button>
      </n-bottom-sheet>
      <button type="button" (click)="chooseRegion(regions)">Choose region</button>
      <ng-template #regions let-data let-ref="ref">
        @for (region of data; track region) {
          <button type="button" (click)="ref.close(region)">{{ region }}</button>
        }
      </ng-template>
      <button type="button" (click)="confirmDialog()">Delete project</button>
      <n-confirm-dialog key="dialog" />
      <button type="button" (click)="confirmPopup($event)">Archive</button>
      <n-confirm-popup key="popup" />
      <button type="button" (click)="popover.toggle($event)">
        Open popover
      </button>
      <n-popover #popover>
        <button type="button">Copy link</button>
      </n-popover>
      <button type="button" (click)="tiered.toggle($event)">
        Open tiered menu
      </button>
      <n-tiered-menu
        #tiered
        popup
        ariaLabel="Tiered actions"
        [model]="[{ label: 'Rename' }]"
      />
      <button type="button" (click)="notify()">Notify</button>
      <n-toast />
    </section>
    <section aria-label="Panels">
      <n-panel header="Details" toggleable><button>Edit details</button></n-panel>
      <n-fieldset legend="Advanced" toggleable>
        <button>Edit advanced</button>
      </n-fieldset>
      <n-inplace closable>
        <span nInplaceDisplay>Rename project</span>
        <input nInplaceContent aria-label="Project name" />
      </n-inplace>
      <n-splitter [minSize]="20" [maxSize]="80" style="height: 80px">
        <div nSplitterFirst>One</div>
        <div nSplitterSecond>Two</div>
      </n-splitter>
      <n-speed-dial ariaLabel="Create">
        <button
          n-speed-dial-item
          icon="plus"
          title="New page"
          (clickItem)="record('new page')"
        ></button>
      </n-speed-dial>
    </section>
    <section aria-label="Navigation">
      <n-breadcrumb
        [items]="[{ label: 'Home' }, { label: 'Team' }, { label: 'Roles' }]"
        (itemClick)="record('crumb ' + $event.index)"
      />
      <n-sidebar ariaLabel="Workspace">
        <n-sidebar-item label="Inbox" (itemClick)="record('inbox')" />
        <n-sidebar-item label="Billing" disabled (itemClick)="record('billing')" />
      </n-sidebar>
      <n-paginator
        ariaLabel="Results pages"
        [showJumpToPage]="true"
        [totalRecords]="95"
        [rowsPerPageOptions]="[10, 20]"
        (pageChange)="record('first ' + $event.first)"
      />
      <div data-testid="scroll-area" style="height: 120px; overflow: auto">
        <div style="height: 900px"></div>
        <n-scroll-top target="parent" behavior="instant" [threshold]="50" />
      </div>
    </section>
    <section aria-label="Collections">
      <n-input-tags label="Labels" [maxTags]="3" [(value)]="tags" />
      <output aria-label="Labels value">{{ tags().join(',') }}</output>
      <n-order-list header="Queue" [(value)]="queue" />
      <output aria-label="Queue value">{{ queueLabels() }}</output>
      <n-org-chart
        selectionMode="single"
        [collapsible]="true"
        [data]="[{ label: 'CEO', children: [{ label: 'CTO' }] }]"
        (nodeSelect)="record('node ' + $event.label)"
      />
      <n-data-view
        [showToolbar]="true"
        [filter]="true"
        layout="list"
        [data]="[{ id: 1, name: 'Alpha' }, { id: 2, name: 'Beta' }]"
        [filterFields]="['name']"
      >
        <ng-template nListItem let-item>
          <p>{{ item.name }}</p>
        </ng-template>
      </n-data-view>
      <n-terminal
        ariaLabel="Shell"
        welcomeMessage=""
        (command)="terminal.sendResponse('ran ' + $event)"
      />
    </section>
    <section aria-label="Large table">
      <n-table
        ariaLabel="People"
        virtualScroll
        scrollHeight="300px"
        selectionMode="multiple"
        [sortable]="true"
        [globalFilter]="true"
        [stickyHeader]="true"
        [virtualRowHeight]="40"
        [columns]="columns"
        [data]="people"
        [(selection)]="selectedPeople"
      >
        <!-- strictTemplates checks that row is a Person here. -->
        <ng-template nTemplate="name" [nTemplateOf]="people" let-row="row">
          {{ row.name.toUpperCase() }}
        </ng-template>
      </n-table>
      <output aria-label="Selected people">{{ selectedPeople().length }}</output>
    </section>
    <app-localized-fields />
  `,
})
export class InteractionFields {
  protected readonly terminal = inject(NTerminalService);
  private readonly confirmation = inject(NConfirmationService);
  private readonly messages = inject(NMessageService);
  readonly log = signal<string[]>([]);
  readonly dialog = signal(false);
  readonly drawer = signal(false);
  readonly sheet = signal(false);
  private readonly sheets = inject(NBottomSheetService);
  readonly tags = signal<string[]>(['one']);
  readonly queue = signal([
    { id: 'a', label: 'First' },
    { id: 'b', label: 'Second' },
    { id: 'c', label: 'Third' },
  ]);
  readonly columns: NTableColumn<Person>[] = [
    { key: 'name', label: 'Name' },
    {
      key: 'balance',
      label: 'Balance',
      format: (_value, row) => row.balance.toFixed(1),
    },
    {
      key: 'joined',
      label: 'Joined',
      format: (_value, row) => row.joined.toISOString().slice(0, 10),
    },
  ];
  // Balances go from -5000 up, and the join dates get older.
  readonly people: Person[] = Array.from({ length: 10_000 }, (_, index) => ({
    id: index + 1,
    name: `Person ${index + 1}`,
    balance: index - 5_000,
    joined: new Date(Date.UTC(2026, 0, 1) - index * 86_400_000),
  }));
  readonly selectedPeople = signal<Person[]>([]);

  record(entry: string): void {
    this.log.update((all) => [...all, entry]);
  }

  queueLabels(): string {
    return this.queue()
      .map(({ label }) => label)
      .join(',');
  }

  chooseRegion(content: TemplateRef<unknown>): void {
    this.sheets
      .open<string[], string>(content, {
        ariaLabel: 'Regions',
        data: ['Frankfurt', 'Madrid'],
      })
      .afterClosed()
      .subscribe((region) => this.record(`region ${region}`));
  }

  confirmDialog(): void {
    this.confirmation.confirm({
      key: 'dialog',
      header: 'Delete project?',
      message: 'This cannot be undone.',
      accept: () => this.record('deleted'),
      reject: () => this.record('kept'),
    });
  }

  confirmPopup(event: Event): void {
    this.confirmation.confirm({
      key: 'popup',
      target: event.currentTarget as HTMLElement,
      message: 'Archive it?',
      accept: () => this.record('archived'),
    });
  }

  notify(): void {
    this.messages.add({
      severity: 'success',
      summary: 'Deployed',
      sticky: true,
    });
  }
}
