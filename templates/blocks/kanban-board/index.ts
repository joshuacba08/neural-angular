import { Component, inject, input, OnChanges, output } from '@angular/core';
import {
  NAvatar,
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import {
  KanbanBoardStore,
  type KanbanTask,
} from './kanban-board.store';
export * from './kanban-board.store';

@Component({
  selector: 'n-kanban-board',
  imports: [NAvatar, NBadge, NButton, NCard, NIcon, NInput],
  providers: [KanbanBoardStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .add-row {
      display: flex;
      gap: 8px;
      margin-bottom: 16px;
      align-items: flex-start;
    }
    .add-row n-input {
      flex: 1;
      margin-bottom: 0;
    }
    .board {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      align-items: start;
    }
    .col {
      padding: 12px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2%, transparent);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .col-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 2px 6px;
      border-bottom: 1px solid var(--n-border-1);
    }
    .task-card {
      padding: 12px;
      border-radius: 11px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-1, transparent);
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: border-color 0.14s ease, transform 0.14s ease;
    }
    .task-card:hover {
      border-color: var(--n-color-primary);
      transform: translateY(-1px);
    }
    .task-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    @container (max-width: 640px) {
      .board {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './kanban-board.html',
})
export class KanbanBoard implements OnChanges {
  readonly tasks = input.required<readonly KanbanTask[]>();
  readonly moved = output<KanbanTask>();
  readonly store = inject(KanbanBoardStore);

  ngOnChanges() {
    this.store.load(this.tasks());
  }

  shift(task: KanbanTask, delta: -1 | 1) {
    this.store.move(task.id, delta);
    const updated = this.store.tasks().find((t) => t.id === task.id);
    if (updated) this.moved.emit(updated);
  }
}
