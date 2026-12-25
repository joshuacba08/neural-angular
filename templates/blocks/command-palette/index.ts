import { Component, input, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NEmptyState,
  NIcon,
} from '@neuralangular/angular-ui';
import {
  CommandPaletteModel,
  type CommandEntry,
  type CommandScope,
} from './command-palette.model';
export * from './command-palette.model';

@Component({
  selector: 'n-command-palette',
  imports: [NBadge, NButton, NEmptyState, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    :host {
      max-width: 820px;
    }
    .cmd-window {
      border-radius: 18px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-1, var(--n-bg-canvas));
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.34);
      overflow: hidden;
    }
    :host-context([data-n-theme='light']) .cmd-window {
      background: #ffffff;
      box-shadow:
        0 1px 3px rgba(15, 23, 42, 0.06),
        0 20px 48px -16px rgba(15, 23, 42, 0.14);
    }
    .cmd-searchbar {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 13px 16px;
      border-bottom: 1px solid var(--n-border-1);
    }
    .cmd-search-icon {
      color: var(--n-text-2);
    }
    .cmd-crumb {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 8px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
      color: var(--n-text-1);
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .cmd-input {
      flex: 1;
      min-width: 0;
      border: 0;
      background: transparent;
      color: var(--n-text-1);
      font: inherit;
      font-size: 15px;
      outline: none;
    }
    .cmd-input::placeholder {
      color: var(--n-text-2);
    }
    .cmd-clear {
      border: 0;
      background: transparent;
      color: var(--n-text-2);
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;
      display: inline-flex;
    }
    .cmd-clear:hover {
      color: var(--n-text-1);
    }
    .cmd-scopes {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding: 8px 14px;
      border-bottom: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-border-1) 24%, transparent);
    }
    .scope-pills {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .scope-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 99px;
      border: 1px solid var(--n-border-1);
      background: transparent;
      color: var(--n-text-2);
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
    }
    .scope-pill.is-active {
      background: color-mix(in srgb, var(--n-color-primary) 18%, transparent);
      border-color: var(--n-color-primary);
      color: var(--n-text-1);
    }
    .cmd-body {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(220px, 0.85fr);
      min-height: 310px;
    }
    .cmd-list {
      padding: 10px;
      max-height: 340px;
      overflow-y: auto;
      border-right: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cmd-group-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--n-text-2);
      padding: 4px 8px;
    }
    .cmd-row {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--n-text-1);
      font: inherit;
      cursor: pointer;
      text-align: left;
      transition: background 0.12s ease, border-color 0.12s ease;
    }
    .cmd-row.is-active {
      background: color-mix(in srgb, var(--n-color-primary) 14%, transparent);
      border-color: color-mix(in srgb, var(--n-color-primary) 42%, transparent);
    }
    .cmd-icon-box {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--n-border-1);
      display: grid;
      place-items: center;
      color: var(--n-text-2);
      flex-shrink: 0;
    }
    .cmd-row.is-active .cmd-icon-box {
      color: var(--n-color-primary);
      border-color: color-mix(in srgb, var(--n-color-primary) 40%, transparent);
      background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
    }
    .cmd-row-copy {
      flex: 1;
      min-width: 0;
    }
    .cmd-row-title {
      font-size: 13.5px;
      font-weight: 600;
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cmd-row-title mark {
      background: transparent;
      color: var(--n-color-primary);
      font-weight: 700;
      text-decoration: underline;
    }
    .cmd-row-desc {
      font-size: 12px;
      color: var(--n-text-2);
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cmd-keys {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
    kbd {
      font-family: monospace;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 6px;
      border: 1px solid var(--n-border-1);
      color: var(--n-text-2);
      background: color-mix(in srgb, var(--n-border-1) 35%, transparent);
    }
    .cmd-inspector {
      padding: 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }
    .inspector-head {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .inspector-icon {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 35%, transparent);
      background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
      color: var(--n-color-primary);
      display: grid;
      place-items: center;
    }
    .cmd-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 10px 16px;
      border-top: 1px solid var(--n-border-1);
      font-size: 12px;
      color: var(--n-text-2);
    }
    .cmd-hints {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    @container (max-width: 600px) {
      .cmd-body {
        grid-template-columns: 1fr;
      }
      .cmd-list {
        border-right: 0;
      }
      .cmd-inspector {
        display: none;
      }
    }
  `,
  templateUrl: './command-palette.html',
})
export class CommandPalette {
  readonly commands = input.required<readonly CommandEntry[]>();
  readonly executed = output<CommandEntry>();
  readonly model = new CommandPaletteModel(this.commands);

  readonly scopes: readonly { id: CommandScope; label: string; prefix?: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'actions', label: 'Actions', prefix: '>' },
    { id: 'navigation', label: 'Navigate', prefix: '#' },
    { id: 'team', label: 'Team', prefix: '@' },
  ];

  onKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.model.move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.model.move(-1);
    } else if (event.key === 'Enter') {
      const current = this.model.activeCommand();
      if (current) {
        event.preventDefault();
        this.trigger(current);
      }
    } else if (
      event.key === 'Backspace' &&
      !this.model.rawQuery() &&
      this.model.currentPage()
    ) {
      event.preventDefault();
      this.model.popPage();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.model.reset();
    }
  }

  trigger(entry: CommandEntry) {
    const result = this.model.activate(entry);
    if (result) {
      this.executed.emit(result);
    }
  }
}
