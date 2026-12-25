import { computed, signal, type Signal } from '@angular/core';

export type ConfirmPhase = 'idle' | 'confirming' | 'submitting' | 'deleted';

export class ConfirmModalMachine {
  readonly phase = signal<ConfirmPhase>('confirming');
  readonly typed = signal('');

  readonly canConfirm = computed(() => {
    const target = this.confirmationToken().trim();
    return (
      this.phase() === 'confirming' &&
      target.length > 0 &&
      this.typed().trim() === target
    );
  });

  constructor(private readonly confirmationToken: Signal<string>) {}

  open() {
    this.typed.set('');
    this.phase.set('confirming');
  }

  cancel() {
    this.typed.set('');
    this.phase.set('idle');
  }

  updateInput(value: string) {
    this.typed.set(value);
  }

  async submit(onDelete: () => void | Promise<void>) {
    if (!this.canConfirm()) return;
    this.phase.set('submitting');
    await onDelete();
    this.phase.set('deleted');
    this.typed.set('');
  }
}
