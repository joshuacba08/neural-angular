import { Subscription, timer } from 'rxjs';

/** Time that a toast still has on the screen after the user leaves it. */
const MIN_REMAINING_MS = 1000;

/** Timer that can wait while the user reads the toast. */
export class Countdown {
  private subscription = Subscription.EMPTY;
  private startedAt = 0;
  private running = false;

  constructor(
    private remaining: number,
    private readonly done: () => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.startedAt = Date.now();
    this.subscription = timer(this.remaining).subscribe(() => {
      this.running = false;
      this.done();
    });
  }

  pause(): void {
    if (!this.running) return;
    this.stop();
    const left = this.remaining - (Date.now() - this.startedAt);
    this.remaining = Math.max(left, MIN_REMAINING_MS);
  }

  stop(): void {
    this.running = false;
    this.subscription.unsubscribe();
  }
}
