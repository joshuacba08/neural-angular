import { Component, computed, inject, Service, signal } from '@angular/core';

// #region solution
@Service({ autoProvided: false })
export class CompareSelection {
  private readonly picked = signal<string[]>([]);

  readonly ids = this.picked.asReadonly();
  readonly full = computed(() => this.picked().length === 3);

  add(id: string): void {
    if (this.full() || this.picked().includes(id)) return;
    this.picked.update((ids) => [...ids, id]);
  }
}

@Component({
  selector: 'app-compare-page',
  providers: [CompareSelection],
  template: `<p>{{ selection.ids().length }} of 3 stays picked</p>`,
})
export class ComparePage {
  protected readonly selection = inject(CompareSelection);
}
// #endregion
