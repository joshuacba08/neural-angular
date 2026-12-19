import { computed, Injectable, signal } from '@angular/core';

export interface Task {
  readonly id: number;
  readonly title: string;
  readonly notes: string;
  readonly done: boolean;
}

/** Sample data in memory. Replace it with calls to your API. */
@Injectable({ providedIn: 'root' })
export class TaskStore {
  private readonly tasksState = signal<readonly Task[]>([
    {
      id: 1,
      title: 'Change the app ID',
      notes: 'It is in capacitor.config.json.',
      done: false,
    },
    {
      id: 2,
      title: 'Add the Android project',
      notes: 'npx cap add android',
      done: false,
    },
    {
      id: 3,
      title: 'Run the app in a browser',
      notes: 'npm start',
      done: true,
    },
  ]);

  readonly tasks = this.tasksState.asReadonly();
  readonly pending = computed(
    () => this.tasksState().filter((task) => !task.done).length,
  );

  find(id: number): Task | undefined {
    return this.tasksState().find((task) => task.id === id);
  }

  add(title: string): void {
    this.tasksState.update((tasks) => [
      ...tasks,
      {
        id: Math.max(0, ...tasks.map((task) => task.id)) + 1,
        title,
        notes: '',
        done: false,
      },
    ]);
  }

  update(id: number, changes: Partial<Omit<Task, 'id'>>): void {
    this.tasksState.update((tasks) =>
      tasks.map((task) => (task.id === id ? { ...task, ...changes } : task)),
    );
  }

  remove(id: number): void {
    this.tasksState.update((tasks) => tasks.filter((task) => task.id !== id));
  }
}
