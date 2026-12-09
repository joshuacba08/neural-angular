import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NAutoComplete, NButton, NListbox } from '@neuralangular/angular-ui';

type Project = { name: string };

@Component({
  selector: 'app-autocomplete-and-listbox-fields',
  imports: [NAutoComplete, NButton, NListbox, ReactiveFormsModule],
  template: `
    <section aria-label="Project search">
      <n-autocomplete
        label="Project"
        placeholder="Find a project"
        field="name"
        [suggestions]="projects()"
        [formControl]="project"
        (valueChange)="projectEdits.set(projectEdits() + 1)"
        (completeMethod)="query.set($event)"
        (select)="selectedProject.set(projectText($event))"
      />
      <output aria-label="Project value">{{
        projectText(project.value)
      }}</output>
      <output aria-label="Project touched">{{ project.touched }}</output>
      <output aria-label="Project edits">{{ projectEdits() }}</output>
      <output aria-label="Project query">{{ query() }}</output>
      <output aria-label="Project selected">{{ selectedProject() }}</output>
      <n-button (click)="project.setValue({ name: 'Beta' })"
        >Write project</n-button
      >
      <n-button (click)="project.reset()">Reset project</n-button>
      <n-button (click)="project.disable()">Disable project</n-button>
      <n-button (click)="project.enable()">Enable project</n-button>
      <n-button
        (click)="$event.stopPropagation(); projects.set([{ name: 'Alpha' }])"
      >
        Limit suggestions
      </n-button>
      <n-button (click)="$event.stopPropagation(); projects.set([])"
        >Clear suggestions</n-button
      >
    </section>
    <section aria-label="Standalone search">
      <n-autocomplete
        placeholder="Standalone project"
        [suggestions]="projects()"
        field="name"
        [(value)]="standaloneProject"
        (completeMethod)="standaloneQuery.set($event)"
      />
      <output aria-label="Standalone project value">{{
        projectText(standaloneProject())
      }}</output>
      <output aria-label="Standalone project query">{{
        standaloneQuery()
      }}</output>
    </section>
    <form [formGroup]="selection" aria-label="List selections">
      <section aria-label="Priority choices">
        <n-listbox
          label="Priority"
          [options]="priorities"
          field="name"
          formControlName="priority"
          (valueChange)="priorityEdits.set(priorityEdits() + 1)"
          (select)="selectedPriority.set(projectText($event))"
        />
        <output aria-label="Priority value">{{
          projectText(priority.value)
        }}</output>
        <output aria-label="Priority edits">{{ priorityEdits() }}</output>
        <output aria-label="Priority selected">{{ selectedPriority() }}</output>
        <n-button (click)="priority.setValue({ name: 'Low' })"
          >Write priority</n-button
        >
        <n-button (click)="priority.reset()">Reset priority</n-button>
        <n-button (click)="priority.disable()">Disable priority</n-button>
        <n-button (click)="priority.enable()">Enable priority</n-button>
      </section>

      <section aria-label="Color choices">
        <n-listbox
          label="Colors"
          [options]="colorOptions()"
          [multiple]="true"
          formControlName="selectedColors"
        />
        <output aria-label="Color selection">{{
          selectedColors.value?.join(', ') ?? '(null)'
        }}</output>
        <output aria-label="Color selection touched">{{
          selectedColors.touched
        }}</output>
        <n-button (click)="selectedColors.setValue(['Red', 'Blue'])"
          >Write colors</n-button
        >
        <n-button (click)="selectedColors.reset()">Reset colors</n-button>
        <n-button (click)="colorOptions.set(['Red'])">Limit colors</n-button>
        <n-button (click)="colorOptions.set([])">Clear color options</n-button>
      </section>
    </form>
    <section aria-label="Standalone choices">
      <n-listbox
        label="Standalone color"
        [options]="colors"
        [(value)]="standaloneColor"
        (select)="standaloneSelection.set($event)"
      />
      <output aria-label="Standalone choice value">{{
        standaloneColor()
      }}</output>
      <output aria-label="Standalone choice selected">{{
        standaloneSelection()
      }}</output>
    </section>
  `,
})
export class AutocompleteAndListboxFields {
  protected readonly projects = signal<Project[]>([
    { name: 'Alpha' },
    { name: 'Beta' },
    { name: 'Gamma' },
  ]);
  protected readonly project = new FormControl<Project | string | null>(
    { name: 'Alpha' },
    { updateOn: 'blur' },
  );
  protected readonly projectEdits = signal(0);
  protected readonly query = signal('');
  protected readonly selectedProject = signal('');
  protected readonly standaloneProject = signal<Project | string | null>(null);
  protected readonly standaloneQuery = signal('');

  protected readonly priorities = [{ name: 'Low' }, { name: 'High' }];
  protected readonly priority = new FormControl({ name: 'Low' });
  protected readonly priorityEdits = signal(0);
  protected readonly selectedPriority = signal('');
  protected readonly colors = ['Red', 'Blue'];
  protected readonly colorOptions = signal([
    'Red',
    'Blue',
    'Black',
    'Green',
    'White',
  ]);
  protected readonly selectedColors = new FormControl<string[]>(['Red'], {
    updateOn: 'blur',
  });
  protected readonly selection = new FormGroup({
    priority: this.priority,
    selectedColors: this.selectedColors,
  });
  protected readonly standaloneColor = signal<string | null>('Red');
  protected readonly standaloneSelection = signal('');

  protected projectText(value: Project | string | null): string {
    return typeof value === 'string'
      ? value
      : value
        ? `object: ${value.name}`
        : '(null)';
  }
}
