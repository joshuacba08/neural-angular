import { Component, computed, inject } from '@angular/core';
import { NStatCard } from '@neuralangular/angular-ui';
import { TaskStore } from '../tasks/task-store';

@Component({
  selector: 'app-home-page',
  imports: [NStatCard],
  template: `
    <div class="page">
      <n-stat-card label="Pending" [value]="store.pending()" icon="clock" />
      <n-stat-card label="Done" [value]="done()" icon="check" />
    </div>
  `,
})
export class HomePage {
  protected readonly store = inject(TaskStore);
  protected readonly done = computed(
    () => this.store.tasks().length - this.store.pending(),
  );
}
