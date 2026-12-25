import { Component, signal } from '@angular/core';
import {
  NButton,
  NCommandPalette,
  NCommandPaletteGroup,
  NCommandPaletteItem,
  NContextMenu,
  NDock,
  NLoginButton,
  NMegaMenu,
  type NMegaMenuItem,
  NMenu,
  NMenubar,
  type NMenuItem,
  NSidebar,
  NSidebarItem,
  NSpeedDial,
  NSpeedDialItem,
  NSplitButton,
  type NSplitButtonItem,
  NTieredMenu,
} from '@neuralangular/angular-ui';

/** Buttons and menus in the cases that are easy to miss. */
@Component({
  selector: 'app-action-behavior-fields',
  imports: [
    NButton,
    NCommandPalette,
    NCommandPaletteGroup,
    NCommandPaletteItem,
    NContextMenu,
    NDock,
    NLoginButton,
    NMegaMenu,
    NMenu,
    NMenubar,
    NSidebar,
    NSidebarItem,
    NSpeedDial,
    NSpeedDialItem,
    NSplitButton,
    NTieredMenu,
  ],
  template: `
    <section aria-label="Action behavior">
      <n-button disabled (click)="add('frozen')">Frozen</n-button>
      <n-button variant="ghost" href="#plans" (click)="add('plans')">
        Plans
      </n-button>
      <n-button variant="ghost">Not a link</n-button>
      <n-button href="#docs" target="_blank">Docs</n-button>
      <n-button href="#closed" disabled (click)="add('closed')">Closed</n-button>
      <n-button href="#busy" loading (click)="add('busy')">Busy</n-button>
      <n-button>Wave</n-button>
      <n-button [ripple]="false">Still</n-button>
      <n-login-button provider="google" (click)="add('google')" />
      <n-login-button provider="github" iconOnly (click)="add('github')" />
      <n-login-button provider="claude" iconOnly (click)="add('claude')" />
      <div data-n-theme="dark">
        <n-login-button provider="claude" variant="neutral" size="lg">
          Sign in with Claude
        </n-login-button>
      </div>
      <n-login-button provider="apple" loading (click)="add('apple')">
        Sign up with Apple
      </n-login-button>
      <form (submit)="submit($event)">
        <input aria-label="Draft title" />
        <n-button type="submit" [loading]="saving()" (click)="save()">
          Save draft
        </n-button>
      </form>
      <button type="button" (click)="saving.set(false)">Saved</button>

      <div style="display: flex; justify-content: flex-end">
        <n-split-button
          label="Send"
          menuLabel="Send options"
          [model]="sendOptions"
          (menuClick)="add($event.label)"
        />
      </div>

      <div style="padding: 60px 0 0 60px">
        <n-speed-dial ariaLabel="Page actions" type="linear" direction="right">
          <button
            n-speed-dial-item
            icon="upload"
            title="Duplicate page"
            (clickItem)="add('duplicate')"
          ></button>
          <button
            n-speed-dial-item
            icon="trash-2"
            title="Remove page"
            (clickItem)="add('remove')"
          ></button>
        </n-speed-dial>
      </div>

      <button type="button" (click)="popup.toggle($event)">Popup files</button>
      <n-menu #popup popup ariaLabel="Files popup" [model]="files" />
      <button type="button" (click)="long.toggle($event)">Long popup</button>
      <n-menu #long popup ariaLabel="Long list" [model]="many" />

      <button type="button" (contextmenu)="context.show($event)">
        Right click here
      </button>
      <button
        type="button"
        style="float: right"
        (contextmenu)="context.show($event)"
      >
        Right click at the edge
      </button>
      <n-context-menu #context ariaLabel="File context" [model]="files" />

      <button type="button" (click)="tiered.toggle($event)">
        Tiered popup
      </button>
      <n-tiered-menu #tiered popup ariaLabel="File tiers" [model]="files" />
      <div style="display: flex; justify-content: flex-end; clear: both">
        <n-tiered-menu ariaLabel="Edge tiers" [model]="files" />
      </div>

      <div style="display: flex; justify-content: flex-end">
        <n-menubar ariaLabel="Edge bar" [model]="files" />
      </div>
      <n-mega-menu ariaLabel="Shop" [model]="shop" />
      <n-dock ariaLabel="Side dock" position="left" [model]="files" />

      <n-sidebar ariaLabel="Small rail" collapsed>
        <n-sidebar-item
          icon="home"
          label="Rail home"
          href="#rail"
          (itemClick)="$any($event)?.preventDefault(); add('rail')"
        />
        <n-sidebar-item icon="settings" label="Rail settings" badge="4" />
      </n-sidebar>

      <button type="button" (click)="commands.set(true)">Show commands</button>
      <button type="button" (click)="more.set(true)">Load more commands</button>
      @if (commands()) {
        <n-command-palette
          placeholder="Find a command"
          (selected)="add($event.label)"
          (closed)="commands.set(false)"
        >
          <n-command-palette-group label="All">
            @for (name of names; track name) {
              <n-command-palette-item [value]="name" [label]="name" />
            }
            @if (more()) {
              <n-command-palette-item value="late" label="Late arrival" />
            }
          </n-command-palette-group>
        </n-command-palette>
      }

      <output aria-label="Action log">{{ log().join(' | ') }}</output>
    </section>
  `,
})
export class ActionBehaviorFields {
  protected readonly log = signal<readonly string[]>([]);
  protected readonly saving = signal(false);
  protected readonly commands = signal(false);
  protected readonly more = signal(false);
  protected readonly names = [
    'Abrir configuración',
    ...Array.from({ length: 24 }, (_, index) => `Command ${index + 1}`),
  ];

  protected readonly sendOptions: NSplitButtonItem[] = [
    { label: 'Send tomorrow morning' },
    { label: 'Send and archive' },
  ];
  protected readonly files: NMenuItem[] = [
    {
      label: 'File',
      icon: 'file-text',
      items: [{ label: 'New' }, { label: 'Open' }],
    },
    { label: 'Edit', icon: 'settings', items: [{ label: 'Undo' }] },
    { label: 'Locked', icon: 'key', disabled: true },
    { label: 'Home', icon: 'home', url: '#home', active: true },
  ];
  protected readonly many: NMenuItem[] = Array.from(
    { length: 60 },
    (_, index) => ({ label: `Entry ${index + 1}` }),
  );
  protected readonly shop: NMegaMenuItem[] = [
    { label: 'Offers', disabled: true },
    {
      label: 'Products',
      columns: [
        { label: 'Build', items: [{ label: 'Agents' }] },
        { label: 'Run', items: [{ label: 'Hosting' }] },
      ],
    },
    {
      label: 'Services',
      columns: [{ label: 'Help', items: [{ label: 'Support' }] }],
    },
  ];

  protected add(entry: string): void {
    this.log.update((log) => [...log, entry]);
  }

  protected save(): void {
    this.add('save');
    this.saving.set(true);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.add('submit');
  }
}
