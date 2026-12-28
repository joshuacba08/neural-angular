import { Component, input, output } from '@angular/core';
import { NAvatar, NBadge, NButton, NCard, NIcon } from '@neuralangular/angular-ui';
import { ShellController, type ShellNavItem } from './app-shell.controller';
export * from './app-shell.controller';

@Component({
  selector: 'n-workspace-shell',
  imports: [NAvatar, NBadge, NButton, NCard, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    .shell {
      display: grid;
      grid-template-columns: 220px minmax(0, 1fr);
      border: 1px solid var(--n-border-1);
      border-radius: 14px;
      overflow: hidden;
      min-height: 410px;
      position: relative;
    }
    .shell.is-collapsed {
      grid-template-columns: 64px minmax(0, 1fr);
    }
    .rail {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 14px 10px;
      border-inline-end: 1px solid var(--n-border-1);
      background: var(--n-surface-1, transparent);
    }
    .brand {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 0 4px;
    }
    .group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .group-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--n-text-2);
      padding: 0 8px 2px;
    }
    .main {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      border-bottom: 1px solid var(--n-border-1);
    }
    .canvas {
      padding: 20px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      flex: 1;
    }
    /* The compact rail hides the labels, but screen readers still get them. */
    @container (min-width: 541px) {
      .is-collapsed .label {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .is-collapsed .brand,
      .is-collapsed .nav-btn {
        justify-content: center;
      }
    }
    /* On phones, the rail is one row that scrolls. */
    @container (max-width: 540px) {
      .shell,
      .shell.is-collapsed {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto 1fr;
      }
      .rail {
        flex-direction: row;
        gap: 4px;
        padding: 8px;
        overflow-x: auto;
        border-inline-end: 0;
        border-bottom: 1px solid var(--n-border-1);
      }
      .group {
        flex-direction: row;
      }
      .brand,
      .group-label {
        display: none;
      }
    }
  `,
  templateUrl: './app-shell.html',
})
export class WorkspaceShell {
  readonly workspaceName = input.required<string>();
  readonly userName = input('');
  /** Short text after the name, such as "Production". */
  readonly environment = input('');
  readonly items = input.required<readonly ShellNavItem[]>();
  readonly navigated = output<ShellNavItem>();

  readonly shell = new ShellController(this.items);

  open(item: ShellNavItem) {
    this.shell.select(item.id);
    this.navigated.emit(item);
  }
}
