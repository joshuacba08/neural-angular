import { Component, signal } from '@angular/core';
import {
  NAccordion,
  NAccordionTab,
  NButton,
  NDivider,
  NFieldset,
  NPanel,
  NScrollArea,
  NSplitter,
  NSplitView,
  NStep,
  NStepper,
  NSwitch,
  NTabItem,
  NTabPanel,
  NTabs,
  NToolbar,
} from '@neuralangular/angular-ui';

/** Panels in the cases that are easy to miss. */
@Component({
  selector: 'app-panel-behavior-fields',
  imports: [
    NAccordion,
    NAccordionTab,
    NButton,
    NDivider,
    NFieldset,
    NPanel,
    NScrollArea,
    NSplitter,
    NSplitView,
    NStep,
    NStepper,
    NSwitch,
    NTabItem,
    NTabPanel,
    NTabs,
    NToolbar,
  ],
  template: `
    <section aria-label="Panel behavior">
      <n-tabs value="usage" ariaLabel="Account">
        <n-tab-item value="profile" label="Profile" />
        <n-tab-item value="usage" label="Usage" />
        <n-tab-item value="billing" label="Billing" disabled />
        <n-tab-item value="team" label="Team" />
        <n-tab-panel value="profile">Profile details</n-tab-panel>
        <n-tab-panel value="usage">
          <n-tabs value="day" ariaLabel="Period">
            <n-tab-item value="day" label="Day" />
            <n-tab-item value="week" label="Week" />
            <n-tab-panel value="day">Usage of the day</n-tab-panel>
            <n-tab-panel value="week">Usage of the week</n-tab-panel>
          </n-tabs>
        </n-tab-panel>
        <n-tab-panel value="team">Team members</n-tab-panel>
      </n-tabs>

      <n-tabs [value]="city" ariaLabel="Cities">
        @if (true) {
          <n-tab-panel [value]="city">Weather in {{ city }}</n-tab-panel>
        }
        @for (name of cities; track name) {
          <n-tab-item [value]="name" />
        }
      </n-tabs>
      <n-tabs [value]="city" ariaLabel="Cities first">
        @for (name of cities; track name) {
          <n-tab-item [value]="name" />
        }
        @for (name of cities; track name) {
          <n-tab-panel [value]="name">News of {{ name }}</n-tab-panel>
        }
      </n-tabs>

      <n-accordion>
        <n-accordion-tab header="Outer one" [selected]="true">
          <n-accordion>
            <n-accordion-tab header="Inner one" [selected]="true">Inner text</n-accordion-tab>
            <n-accordion-tab header="Inner two">More inner text</n-accordion-tab>
          </n-accordion>
        </n-accordion-tab>
        <n-accordion-tab header="Outer two">Outer text</n-accordion-tab>
      </n-accordion>

      <n-panel header="Storage" headingLevel="2" toggleable>Storage text</n-panel>
      <div style="width: 200px">
        <n-fieldset legend="Region" data-testid="narrow fieldset">
          <input aria-label="Region name" style="width: 100%; box-sizing: border-box" />
          <div style="width: 500px">Wide content</div>
        </n-fieldset>
      </div>
      <n-divider>or continue with</n-divider>

      <n-scroll-area ariaLabel="Short list" height="120px">One line</n-scroll-area>
      <n-scroll-area ariaLabel="Growing list" height="120px" scrollbarSize="md">
        @for (line of lines(); track line) {
          <p>Line {{ line }}</p>
        }
      </n-scroll-area>
      <button type="button" (click)="lines.set([1, 2, 3, 4, 5, 6])">Add lines</button>

      <div style="height: 200px; width: 400px">
        <n-splitter layout="vertical" ariaLabel="Outer panes">
          <div nSplitterFirst style="height: 100%">
            <n-splitter ariaLabel="Inner panes">
              <div nSplitterFirst>Left</div>
              <div nSplitterSecond>Right</div>
            </n-splitter>
          </div>
          <div nSplitterSecond>Bottom</div>
        </n-splitter>
      </div>
      <div style="height: 100px; width: 400px">
        <n-split-view ariaLabel="View panes">
          <p panelFirst>Selectable words</p>
          <p panelSecond>Other words</p>
        </n-split-view>
      </div>

      <div data-testid="scroller" style="height: 150px; overflow: auto">
        <n-toolbar sticky ariaLabel="Document tools">
          <n-button size="sm">Undo</n-button>
          <n-button size="sm">Redo</n-button>
        </n-toolbar>
        <div style="height: 600px">Document</div>
      </div>

      <div style="width: 300px" data-testid="narrow stepper">
        <n-stepper [activeStep]="1">
          <n-step label="Requirements" icon="file-text">1</n-step>
          <n-step label="Configuration" icon="settings">2</n-step>
          <n-step label="Verification" icon="key">3</n-step>
          <n-step label="Publication" icon="upload">4</n-step>
        </n-stepper>
      </div>

      <n-button variant="outline">Bordered</n-button>
      <n-switch label="Animated switch" />
    </section>
  `,
})
export class PanelBehaviorFields {
  protected readonly lines = signal([1]);
  protected readonly cities = ['Quito', 'Lima', 'Bogota'];
  protected readonly city = 'Lima';
}
