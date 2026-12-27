import { computed, signal, type Signal } from '@angular/core';

export type ConfirmPhase = 'idle' | 'confirming' | 'submitting' | 'deleted';

/** Each action checks the current phase, so nothing is deleted twice. */
export class ConfirmModalMachine {
  private readonly phaseState = signal<ConfirmPhase>('idle');
  private readonly typedState = signal('');
  private readonly errorState = signal('');
  readonly phase = this.phaseState.asReadonly();
  readonly typed = this.typedState.asReadonly();
  readonly error = this.errorState.asReadonly();

  readonly opened = computed(
    () => this.phase() === 'confirming' || this.phase() === 'submitting',
  );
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
    if (this.phase() !== 'idle') return;
    this.typedState.set('');
    this.errorState.set('');
    this.phaseState.set('confirming');
  }

  cancel() {
    if (this.phase() !== 'confirming') return;
    this.phaseState.set('idle');
  }

  updateInput(value: string) {
    this.typedState.set(value);
  }

  /** Returns true when the resource was deleted. */
  async submit(remove: () => void | Promise<void>) {
    if (!this.canConfirm()) return false;
    this.phaseState.set('submitting');
    this.errorState.set('');
    try {
      await remove();
      this.phaseState.set('deleted');
      return true;
    } catch {
      this.errorState.set('It was not deleted. Please try again.');
      this.phaseState.set('confirming');
      return false;
    }
  }
}
