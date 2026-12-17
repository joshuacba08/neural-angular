import {
  Component,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  untracked,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NeuralMobileService } from '@neuralangular/angular-mobile';
import {
  NButton,
  NEmptyState,
  NInput,
  NSwitch,
  NTextarea,
  NToastService,
} from '@neuralangular/angular-ui';
import { injectGoBack } from '../go-back';
import { TaskStore } from './task-store';

@Component({
  selector: 'app-task-page',
  imports: [
    NButton,
    NEmptyState,
    NInput,
    NSwitch,
    NTextarea,
    ReactiveFormsModule,
  ],
  template: `
    @if (task()) {
      <form class="page" [formGroup]="form" (ngSubmit)="save()">
        <n-input label="Title" required formControlName="title" />
        <n-textarea label="Notes" [rows]="4" formControlName="notes" />
        <n-switch label="Done" formControlName="done" />
        <n-button type="submit" size="lg" fullWidth [disabled]="form.invalid">
          Save
        </n-button>
        <n-button variant="ghost" size="lg" fullWidth (click)="remove()">
          Delete
        </n-button>
      </form>
    } @else {
      <div class="page">
        <n-empty-state icon="search" title="This task does not exist" />
      </div>
    }
  `,
})
export class TaskPage {
  private readonly mobile = inject(NeuralMobileService);
  private readonly goBack = injectGoBack();
  private readonly store = inject(TaskStore);
  private readonly toast = inject(NToastService);

  /** Comes from the `:id` of the route. */
  readonly id = input.required({ transform: numberAttribute });
  protected readonly task = computed(() => this.store.find(this.id()));
  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    notes: new FormControl('', { nonNullable: true }),
    done: new FormControl(false, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const task = this.task();
      if (task) {
        const { title, notes, done } = task;
        untracked(() => this.form.setValue({ title, notes, done }));
      }
    });
  }

  protected save(): void {
    const value = this.form.getRawValue();
    this.store.update(this.id(), { ...value, title: value.title.trim() });
    this.mobile.haptic('success');
    this.toast.success('Task saved', { position: 'top-center' });
  }

  protected remove(): void {
    this.store.remove(this.id());
    this.mobile.haptic('warning');
    this.goBack('/tasks');
  }
}
