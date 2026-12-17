import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NeuralMobileService } from '@neuralangular/angular-mobile';
import {
  NBottomSheet,
  NButton,
  NEmptyState,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import { TaskStore } from './task-store';

@Component({
  selector: 'app-tasks-page',
  imports: [
    NBottomSheet,
    NButton,
    NEmptyState,
    NIcon,
    NInput,
    ReactiveFormsModule,
    RouterLink,
  ],
  template: `
    <div class="page">
      <n-button fullWidth (click)="open()">
        <n-icon name="plus" size="sm" /> New task
      </n-button>

      <ul>
        @for (task of store.tasks(); track task.id) {
          <li>
            <a [routerLink]="['/tasks', task.id]" [class.done]="task.done">
              <span>{{ task.title }}</span>
              <n-icon name="chevron-right" size="sm" />
            </a>
          </li>
        } @empty {
          <li>
            <n-empty-state
              icon="check"
              title="No tasks"
              description="Add the first one with the button above."
            />
          </li>
        }
      </ul>
    </div>

    <n-bottom-sheet [(visible)]="adding" header="New task">
      <form [formGroup]="form" (ngSubmit)="add()">
        <n-input label="Title" required formControlName="title" />
        <n-button type="submit" size="lg" fullWidth [disabled]="form.invalid">
          Add
        </n-button>
      </form>
    </n-bottom-sheet>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      border: 1px solid var(--n-border-1);
      border-radius: var(--n-radius-lg);
      background: var(--n-surface-1);
      list-style: none;
      overflow: hidden;
    }

    li + li {
      border-top: 1px solid var(--n-border-1);
    }

    a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--n-space-3);
      min-height: 52px;
      padding: var(--n-space-2) var(--n-space-4);
      color: var(--n-text-1);
      text-decoration: none;
    }

    a:active {
      background: var(--n-surface-3);
    }

    a:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: -2px;
    }

    span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .done span {
      color: var(--n-text-2);
      text-decoration: line-through;
    }

    form {
      display: grid;
      gap: var(--n-space-4);
    }
  `,
})
export class TasksPage {
  private readonly mobile = inject(NeuralMobileService);
  protected readonly store = inject(TaskStore);
  protected readonly adding = signal(false);
  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
  });

  protected open(): void {
    this.form.reset();
    this.adding.set(true);
  }

  protected add(): void {
    this.store.add(this.form.getRawValue().title.trim());
    this.mobile.haptic('success');
    this.adding.set(false);
  }
}
