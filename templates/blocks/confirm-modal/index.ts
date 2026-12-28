import { Component, computed, input, output } from '@angular/core';
import {
  NButton,
  NCard,
  NDialogComponent,
  NIcon,
  NInput,
  NMessage,
} from '@neuralangular/angular-ui';
import { injectStepFocus } from '../shared/focus';
import { ConfirmModalMachine } from './confirm-modal.machine';
export * from './confirm-modal.machine';

@Component({
  selector: 'n-confirm-delete-modal',
  imports: [NButton, NCard, NDialogComponent, NIcon, NInput, NMessage],
  styleUrl: '../shared/workspace.css',
  styles: `
    header {
      margin: 0;
      padding: 0;
      border: 0;
    }
    n-message {
      display: block;
    }
    [role='status'] n-message {
      margin-top: 16px;
    }
    .confirm {
      display: grid;
      gap: 14px;
    }
    .confirm ul {
      display: grid;
      gap: 6px;
      margin: 0;
      padding-inline-start: 18px;
      color: var(--n-text-2);
      font-size: 13px;
    }
    .buttons {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
    }
  `,
  templateUrl: './confirm-modal.html',
})
export class ConfirmDeleteModal {
  readonly resourceName = input.required<string>();
  readonly resourceType = input('resource');
  /** What will be lost, one line for each thing. */
  readonly consequences = input<readonly string[]>([]);
  /** Deletes the resource. If it fails, the dialog stays open with an error. */
  readonly remove = input<(name: string) => void | Promise<void>>(() => {});
  readonly confirmed = output<string>();

  readonly machine = new ConfirmModalMachine(this.resourceName);

  constructor() {
    // The button that opened the dialog is gone after the deletion.
    injectStepFocus(computed(() => this.machine.phase() === 'deleted'));
  }

  async handleDelete() {
    const name = this.resourceName();
    if (await this.machine.submit(() => this.remove()(name)))
      this.confirmed.emit(name);
  }
}
