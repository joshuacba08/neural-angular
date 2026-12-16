import { Component, signal } from '@angular/core';
import {
  NCascadeSelect,
  NCommandPalette,
  NCommandPaletteGroup,
  NCommandPaletteItem,
  NContextMenu,
  NDock,
  NMegaMenu,
  NMenu,
  NMenubar,
  NSplitButton,
  NSplitView,
  NTieredMenu,
  NTree,
  NTreeSelect,
  type NCascadeOption,
  type NMegaMenuItem,
  type NMenuItem,
  type NTreeNode,
  type NTreeSelectNode,
} from '@neuralangular/angular-ui';

@Component({
  selector: 'app-keyboard-fields',
  imports: [
    NCascadeSelect,
    NCommandPalette,
    NCommandPaletteGroup,
    NCommandPaletteItem,
    NContextMenu,
    NDock,
    NMegaMenu,
    NMenu,
    NMenubar,
    NSplitButton,
    NSplitView,
    NTieredMenu,
    NTree,
    NTreeSelect,
  ],
  template: `
    <section aria-label="Keyboard menus">
      <button type="button" (click)="menu.toggle($event)">Open menu</button>
      <n-menu
        #menu
        popup
        ariaLabel="Popup actions"
        [model]="actions"
        (itemSelect)="record($event)"
      />
      <button type="button" (click)="contextMenu.showAt(200, 200)">
        Open context menu
      </button>
      <n-context-menu
        #contextMenu
        [model]="nested"
        (itemSelect)="record($event)"
      />
      <n-menubar [model]="nested" (itemSelect)="record($event)" />
      <n-mega-menu [model]="mega" (itemSelect)="record($event)" />
      <n-tiered-menu [model]="nested" (itemSelect)="record($event)" />
      <n-dock [model]="dock" (itemSelect)="record($event)" />
      <output aria-label="Chosen items">{{ chosen().join(' | ') }}</output>
    </section>
    <section aria-label="Keyboard trees">
      <n-tree
        ariaLabel="Files"
        [data]="files"
        (nodeSelect)="record($event)"
      />
      <n-tree-select
        label="Folder"
        [options]="folders"
        [(value)]="folder"
      />
      <n-tree-select label="Filtered folder" [filter]="true" [options]="folders" />
      <n-cascade-select label="Region" [options]="regions" [(value)]="region" />
      <output aria-label="Chosen folder">{{ folder() }}</output>
      <output aria-label="Chosen region">{{ region() }}</output>
      <button type="button">After trees</button>
    </section>
    <section aria-label="Keyboard actions">
      <n-split-button
        label="Deploy"
        menuLabel="Deploy options"
        [model]="deployActions"
        (click)="record({ label: 'Deploy' })"
        (menuClick)="record($event)"
      />
      <n-split-view ariaLabel="Resize editor" [minSize]="20" [maxSize]="70">
        <div panelFirst>Files</div>
        <div panelSecond>Editor</div>
      </n-split-view>
      @if (showPalette()) {
        <n-command-palette
          placeholder="Search commands"
          (selected)="record($event)"
        >
          <n-command-palette-item value="new" label="New file" />
          <n-command-palette-group label="Recent">
            <n-command-palette-item value="open" label="Open file" />
          </n-command-palette-group>
        </n-command-palette>
      }
      <button type="button" (click)="showPalette.set(true)">
        Show palette
      </button>
    </section>
  `,
})
export class KeyboardFields {
  readonly actions: NMenuItem[] = [
    { label: 'Copy' },
    { label: 'Locked', disabled: true },
    { separator: true },
    { label: 'More', items: [{ label: 'Paste' }, { label: 'Remove' }] },
  ];
  readonly nested: NMenuItem[] = [
    { label: 'File', items: [{ label: 'New' }, { label: 'Open' }] },
    { label: 'Help' },
    {
      label: 'Edit',
      items: [{ label: 'Undo' }, { label: 'Redo' }],
    },
  ];
  readonly mega: NMegaMenuItem[] = [
    {
      label: 'Products',
      columns: [
        { label: 'Build', items: [{ label: 'Agents' }] },
        { label: 'Run', items: [{ label: 'Hosting' }] },
      ],
    },
    { label: 'Pricing' },
  ];
  readonly dock = [{ label: 'Mail' }, { label: 'Music' }, { label: 'Photos' }];
  readonly files: NTreeNode[] = [
    { label: 'src', children: [{ label: 'main.ts' }, { label: 'app.ts' }] },
    { label: 'README' },
  ];
  readonly folders: NTreeSelectNode[] = [
    {
      key: 'work',
      label: 'Work',
      children: [
        { key: 'plans', label: 'Plans' },
        { key: 'notes', label: 'Notes' },
      ],
    },
    { key: 'home', label: 'Home' },
  ];
  readonly regions: NCascadeOption<string>[] = [
    {
      label: 'Europe',
      children: [
        { label: 'Spain', value: 'es' },
        { label: 'France', value: 'fr' },
      ],
    },
    { label: 'Asia', children: [{ label: 'Japan', value: 'jp' }] },
  ];
  readonly deployActions = [{ label: 'Staging' }, { label: 'Production' }];
  readonly showPalette = signal(false);
  readonly chosen = signal<string[]>([]);
  readonly folder = signal<string | string[] | null>(null);
  readonly region = signal<string | null>(null);

  record(item: { label?: string }): void {
    this.chosen.update((all) => [...all, item.label ?? '']);
  }
}
