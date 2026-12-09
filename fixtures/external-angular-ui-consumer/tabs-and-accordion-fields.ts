import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NAccordion, NAccordionTab, NButton, NTabItem, NTabs } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-tabs-and-accordion-fields',
  imports: [NAccordion, NAccordionTab, NButton, NTabItem, NTabs, ReactiveFormsModule],
  template: `
    <section aria-label="Responsive layout field">
      <n-tabs [formControl]="layout" (valueChange)="lastTab.set($event)">
        <n-tab-item value="compact" label="Compact" />
        <n-tab-item value="spacious" label="Spacious" />
        <n-tab-item value="" label="Automatic" />
        <n-tab-item value="custom" label="Custom" disabled />
      </n-tabs>
      <output aria-label="Layout form value">{{ layout.value ?? '(null)' }}</output>
      <output aria-label="Layout touched">{{ layout.touched }}</output>
      <output aria-label="Layout event">{{ lastTab() }}</output>
      <n-button (click)="layout.setValue('')">Choose automatic layout</n-button>
      <n-button (click)="layout.reset()">Reset layout</n-button>
      <n-button (click)="layout.disable()">Disable layout</n-button>
      <n-button (click)="layout.enable()">Enable layout</n-button>
    </section>
    <section aria-label="Standalone tabs">
      <n-tabs [(value)]="standaloneTab">
        <n-tab-item value="first" label="First view" />
        <n-tab-item value="second" label="Second view" />
      </n-tabs>
      <output aria-label="Standalone tab value">{{ standaloneTab() }}</output>
    </section>

    <form [formGroup]="sections" aria-label="Disclosure form">
      <n-accordion [multiple]="allowMultiple()">
        <n-accordion-tab header="Details" formControlName="details">
          <p>The form can show additional details.</p>
        </n-accordion-tab>
        <n-accordion-tab
          header="History"
          formControlName="history"
          (selectedChange)="lastHistory.set($event)"
        >
          <p>The form can show the history.</p>
        </n-accordion-tab>
        <n-accordion-tab header="Unavailable" [disabled]="true">
          <p>This section is unavailable.</p>
        </n-accordion-tab>
      </n-accordion>
      <output aria-label="Details form value">{{ details.value ?? '(null)' }}</output>
      <output aria-label="History form value">{{ history.value ?? '(null)' }}</output>
      <output aria-label="History touched">{{ history.touched }}</output>
      <output aria-label="History event">{{ lastHistory() ?? '(none)' }}</output>
      <n-button (click)="history.setValue(true)">Open history programmatically</n-button>
      <n-button (click)="sections.reset()">Reset disclosures</n-button>
      <n-button (click)="history.disable()">Disable history</n-button>
      <n-button (click)="history.enable()">Enable history</n-button>
      <n-button (click)="allowMultiple.set(true)">Allow multiple panels</n-button>
    </form>
    <section aria-label="Standalone disclosure">
      <n-accordion-tab header="Notes" [(selected)]="standalonePanel">
        <p>Optional notes.</p>
      </n-accordion-tab>
      <output aria-label="Standalone panel value">{{ standalonePanel() }}</output>
    </section>
  `,
})
export class TabsAndAccordionFields {
  protected readonly layout = new FormControl('compact', { updateOn: 'blur' });
  protected readonly lastTab = signal('');
  protected readonly standaloneTab = signal('first');
  protected readonly details = new FormControl(true, { updateOn: 'blur' });
  protected readonly history = new FormControl(false, { updateOn: 'blur' });
  protected readonly sections = new FormGroup({ details: this.details, history: this.history });
  protected readonly lastHistory = signal<boolean | null>(null);
  protected readonly allowMultiple = signal(false);
  protected readonly standalonePanel = signal(false);
}
