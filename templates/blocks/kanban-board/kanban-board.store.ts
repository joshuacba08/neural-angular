import { computed, Injectable, signal } from '@angular/core';

export type KanbanColumnId = 'backlog' | 'progress' | 'done';
export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface KanbanTask {
  readonly id: string;
  readonly title: string;
  readonly tag: string;
  readonly priority: TaskPriority;
  readonly assignee: string;
  readonly column: KanbanColumnId;
}

const ORDER: readonly KanbanColumnId[] = ['backlog', 'progress', 'done'];

@Injectable()
export class KanbanBoardStore {
  readonly tasks = signal<readonly KanbanTask[]>([]);
  readonly priorityFilter = signal<'All' | TaskPriority>('All');
  readonly draftTitle = signal('');

  readonly columns: readonly { id: KanbanColumnId; label: string }[] = [
    { id: 'backlog', label: 'Backlog' },
    { id: 'progress', label: 'In Progress' },
    { id: 'done', label: 'Done' },
  ];

  readonly priorities: readonly ('All' | TaskPriority)[] = [
    'All',
    'High',
    'Medium',
    'Low',
  ];

  readonly filtered = computed(() => {
    const p = this.priorityFilter();
    return p === 'All'
      ? this.tasks()
      : this.tasks().filter((t) => t.priority === p);
  });

  load(items: readonly KanbanTask[]) {
    this.tasks.set(items);
  }

  tasksIn(column: KanbanColumnId): readonly KanbanTask[] {
    return this.filtered().filter((t) => t.column === column);
  }

  move(id: string, delta: -1 | 1) {
    this.tasks.update((list) =>
      list.map((task) => {
        if (task.id !== id) return task;
        const idx = ORDER.indexOf(task.column);
        const next = ORDER[idx + delta];
        return next ? { ...task, column: next } : task;
      }),
    );
  }

  addTask() {
    const title = this.draftTitle().trim();
    if (!title) return;
    const next: KanbanTask = {
      id: 't-' + Date.now(),
      title,
      tag: 'UI',
      priority: 'Medium',
      assignee: 'Sofia',
      column: 'backlog',
    };
    this.tasks.update((list) => [next, ...list]);
    this.draftTitle.set('');
  }
}
