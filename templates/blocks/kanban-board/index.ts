import {
  CdkDrag,
  type CdkDragDrop,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  OnChanges,
  output,
  signal,
} from '@angular/core';
import {
  NAvatar,
  NBadge,
  NButton,
  NCard,
  NIcon,
  NInput,
  NSelectButton,
  type NBadgeVariant,
} from '@neuralangular/angular-ui';
import {
  KanbanBoardStore,
  type KanbanColumnId,
  type KanbanTask,
  type TaskPriority,
} from './kanban-board.store';
export * from './kanban-board.store';

@Component({
  selector: 'n-kanban-board',
  imports: [
    CdkDrag,
    CdkDropList,
    CdkDropListGroup,
    NAvatar,
    NBadge,
    NButton,
    NCard,
    NIcon,
    NInput,
    NSelectButton,
  ],
  providers: [KanbanBoardStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .add-row {
      margin-bottom: 16px;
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
    .tasks {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-height: 44px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .empty {
      margin: -44px auto 14px;
      pointer-events: none;
    }
    .cdk-drop-list-receiving + .empty,
    .cdk-drop-list-dragging + .empty {
      visibility: hidden;
    }
    .task-card {
      padding: 12px;
      border-radius: 11px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-1, Canvas);
      color: var(--n-text-1);
      cursor: grab;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: border-color 0.14s ease;
    }
    .task-card:hover {
      border-color: var(--n-color-primary);
    }
    .cdk-drag-preview {
      box-shadow: 0 16px 32px -12px rgba(0, 0, 0, 0.45);
      cursor: grabbing;
    }
    .cdk-drag-placeholder {
      opacity: 0.35;
    }
    .moves {
      display: flex;
      gap: 4px;
      margin-inline-start: auto;
    }
    .task-head,
    .task-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    @media (prefers-reduced-motion: no-preference) {
      .cdk-drag-animating,
      .cdk-drop-list-dragging .task-card:not(.cdk-drag-placeholder) {
        transition: transform 0.18s ease;
      }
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
  readonly added = output<KanbanTask>();
  readonly store = inject(KanbanBoardStore);
  readonly status = signal('');
  readonly directions = [-1, 1] as const;
  readonly tones: Record<TaskPriority, NBadgeVariant> = {
    High: 'danger',
    Medium: 'warning',
    Low: 'neutral',
  };

  private readonly injector = inject(Injector);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  ngOnChanges() {
    this.store.load(this.tasks());
  }

  add() {
    const task = this.store.addTask();
    if (!task) return;
    this.status.set(`Added to the backlog: ${task.title}`);
    this.added.emit(task);
  }

  shift(task: KanbanTask, column: KanbanColumnId, delta: -1 | 1) {
    this.apply(this.store.move(task.id, column));
    // The card is a new element in its new column. The focus goes to the same
    // arrow, or to the other one in the last column.
    afterNextRender(
      () => {
        const card = `[data-task="${CSS.escape(task.id)}"]`;
        const button =
          this.host.querySelector<HTMLElement>(
            `${card} [data-move="${delta}"] button`,
          ) ?? this.host.querySelector<HTMLElement>(`${card} button`);
        button?.focus();
      },
      { injector: this.injector },
    );
  }

  drop(event: CdkDragDrop<KanbanColumnId, KanbanColumnId, KanbanTask>) {
    const column = event.container.data;
    const task = event.item.data;
    if (
      event.previousContainer === event.container &&
      event.previousIndex === event.currentIndex
    )
      return;
    const others = this.store
      .board()
      .find((item) => item.id === column)
      ?.tasks.filter((item) => item.id !== task.id);
    this.apply(
      this.store.move(task.id, column, others?.[event.currentIndex]?.id),
    );
  }

  private apply(task: KanbanTask | null) {
    if (!task) return;
    const column = this.store.columns.find((item) => item.id === task.column);
    this.status.set(`${task.title}: ${column?.label}`);
    this.moved.emit(task);
  }
}
