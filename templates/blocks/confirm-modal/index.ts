import { Component, input, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
  NMessage,
} from '@neuralangular/angular-ui';
import { ConfirmModalMachine } from './confirm-modal.machine';
export * from './confirm-modal.machine';

@Component({
  selector: 'n-confirm-delete-modal',
  imports: [NBadge, NButton, NCard, NIcon, NInput, NMessage],
  styleUrl: '../shared/workspace.css',
  styles: `
    .dialog-shell {
      max-width: 520px;
      margin: 0 auto;
      padding: 20px;
      border-radius: 16px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .consequences {
      margin: 0;
      padding-left: 18px;
      font-size: 13px;
      color: var(--n-text-2);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .token {
      font-family: monospace;
      padding: 2px 6px;
      border-radius: 6px;
      border: 1px solid var(--n-border-1);
      color: var(--n-text-1);
    }
  `,
  templateUrl: './confirm-modal.html',
})
export class ConfirmDeleteModal {
  readonly resourceName = input.required<string>();
  readonly resourceType = input('production cluster');
  readonly consequences = input<readonly string[]>([
    'All active deployments and edge routes will stop immediately.',
    'Environment variables and audit logs will be permanently purged.',
  ]);
  readonly confirmed = output<string>();

  readonly machine = new ConfirmModalMachine(this.resourceName);

  async handleDelete() {
    await this.machine.submit(async () => {
      await new Promise((resolve) => setTimeout(resolve, 450));
      this.confirmed.emit(this.resourceName());
    });
  }
}
