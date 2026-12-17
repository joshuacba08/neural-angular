import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { Subscription } from 'rxjs';

import { NTerminal, type NTerminalEntry } from './terminal.component.js';
import { NTerminalService } from './terminal.service.js';

const INITIAL_ENTRIES: NTerminalEntry[] = [
  {
    command: 'status',
    response:
      'Cluster healthy · 14/14 routes hydrated · P95 edge latency 19 ms',
  },
];

@Component({
  selector: 'n-terminal-demo',
  standalone: true,
  imports: [NTerminal],
  providers: [NTerminalService],
  template: `
    <div style="width:min(540px,90vw)">
      <n-terminal
        title="neural-edge-cli"
        prompt="neural@edge:~$"
        welcomeMessage="Neural Angular Terminal — try 'help', 'status', 'verify', 'date', or 'clear'"
        [initialEntries]="initialEntries"
      />
    </div>
  `,
})
class TerminalDemo implements OnInit, OnDestroy {
  readonly initialEntries = INITIAL_ENTRIES;
  private readonly terminalService = inject(NTerminalService);
  private sub?: Subscription;

  ngOnInit(): void {
    this.sub = this.terminalService.commandHandler.subscribe((cmd) => {
      const normalized = cmd.trim().toLowerCase();
      let response = `Unknown command: "${cmd}". Type "help" for available commands.`;

      if (normalized === 'help') {
        response = 'Commands: help, status, verify, date, clear';
      } else if (normalized === 'status') {
        response =
          'Cluster healthy · 14/14 routes hydrated · P95 edge latency 19 ms';
      } else if (normalized === 'verify') {
        response =
          'PASS · SSR smoke, CSP headers, and token contrast checks verified (0 errors)';
      } else if (normalized === 'date') {
        response = new Date().toISOString();
      }

      this.terminalService.sendResponse(response);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}

const meta: Meta<NTerminal> = {
  title: 'Misc/Terminal',
  component: NTerminal,
  decorators: [moduleMetadata({ imports: [NTerminal, TerminalDemo] })],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NTerminal>;

export const Interactive: Story = {
  render: () => ({ template: `<n-terminal-demo />` }),
};
