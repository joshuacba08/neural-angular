import { computed, Injectable, signal } from '@angular/core';

export type KanbanColumnId = 'backlog' | 'progress' | 'done';
export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface KanbanTask {
  readonly id: string;
  readonly title: string;
  readonly priority: TaskPriority;
  readonly tag?: string;
  readonly assignee?: string;
  readonly column: KanbanColumnId;
}

@Injectable()
export class KanbanBoardStore {
  private readonly tasksState = signal<readonly KanbanTask[]>([]);
  private readonly filterState = signal<'All' | TaskPriority>('All');
  private readonly draftState = signal('');
  private nextId = 0;

  readonly tasks = this.tasksState.asReadonly();
  readonly priorityFilter = this.filterState.asReadonly();
  readonly draftTitle = this.draftState.asReadonly();

  readonly columns: readonly { id: KanbanColumnId; label: string }[] = [
    { id: 'backlog', label: 'Backlog' },
    { id: 'progress', label: 'In progress' },
    { id: 'done', label: 'Done' },
  ];

  readonly priorities: readonly ('All' | TaskPriority)[] = [
    'All',
    'High',
    'Medium',
    'Low',
  ];

  /** The tasks of each column that pass the filter. */
  readonly board = computed(() => {
    const filter = this.priorityFilter();
    const shown = this.tasks().filter(
      (task) => filter === 'All' || task.priority === filter,
    );
    return this.columns.map((column) => ({
      ...column,
      tasks: shown.filter((task) => task.column === column.id),
    }));
  });

  load(items: readonly KanbanTask[]) {
    this.tasksState.set(items);
  }

  filter(priority: 'All' | TaskPriority) {
    this.filterState.set(priority);
  }

  write(title: string) {
    this.draftState.set(title);
  }

  /** The column at the left (-1) or at the right (1), if there is one. */
  neighbor(column: KanbanColumnId, delta: -1 | 1) {
    const index = this.columns.findIndex((item) => item.id === column);
    return this.columns[index + delta];
  }

  /** Puts the task in a column, before the task `beforeId` or at the end. */
  move(id: string, column: KanbanColumnId, beforeId?: string) {
    const task = this.tasks().find((item) => item.id === id);
    if (!task || id === beforeId) return null;
    const moved: KanbanTask = { ...task, column };
    const rest = this.tasks().filter((item) => item.id !== id);
    const index = rest.findIndex((item) => item.id === beforeId);
    rest.splice(index < 0 ? rest.length : index, 0, moved);
    this.tasksState.set(rest);
    return moved;
  }

  addTask() {
    const title = this.draftTitle().trim();
    if (!title) return null;
    const filter = this.priorityFilter();
    const task: KanbanTask = {
      id: `local-${this.nextId++}`,
      title,
      // With a filter on, any other priority would hide the new task.
      priority: filter === 'All' ? 'Medium' : filter,
      column: this.columns[0].id,
    };
    this.tasksState.update((list) => [task, ...list]);
    this.draftState.set('');
    return task;
  }
}
