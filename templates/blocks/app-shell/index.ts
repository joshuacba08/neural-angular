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
    }
    .shell.is-collapsed {
      grid-template-columns: 74px minmax(0, 1fr);
    }
    .rail {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 14px 10px;
      border-right: 1px solid var(--n-border-1);
      background: var(--n-surface-1, transparent);
    }
    .brand {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 0 4px;
    }
    .group-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--n-text-2);
      padding: 0 8px 6px;
    }
    .nav-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .nav-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      padding: 8px 10px;
      border: 0;
      border-radius: 9px;
      background: transparent;
      color: var(--n-text-2);
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
    }
    .nav-btn:hover {
      background: var(--n-surface-2, rgba(255, 255, 255, 0.05));
      color: var(--n-text-1);
    }
    .nav-btn.is-active {
      background: color-mix(in srgb, var(--n-color-primary) 16%, transparent);
      color: var(--n-text-1);
      font-weight: 600;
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
    .placeholder-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 10px;
    }
    .tile {
      padding: 14px;
      border-radius: 12px;
      border: 1px dashed var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    @container (max-width: 540px) {
      .shell,
      .shell.is-collapsed {
        grid-template-columns: 1fr;
      }
      .rail {
        border-right: 0;
        border-bottom: 1px solid var(--n-border-1);
      }
    }
  `,
  templateUrl: './app-shell.html',
})
export class WorkspaceShell {
  readonly workspaceName = input('Neural Cloud');
  readonly userName = input('Sofia Rocha');
  readonly items = input.required<readonly ShellNavItem[]>();
  readonly navigated = output<ShellNavItem>();

  readonly shell = new ShellController(this.items);

  open(item: ShellNavItem) {
    this.shell.select(item.id);
    this.navigated.emit(item);
  }
}
