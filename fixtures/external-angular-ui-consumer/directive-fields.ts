import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NAccordion,
  NAccordionTab,
  NAnimateOnScrollDirective,
  NAutoFocusDirective,
  NBindDirective,
  NBlockUI,
  NButton,
  NCarousel,
  NCarouselItemTemplate,
  NClassNamesDirective,
  NFileUpload,
  NFocusTrapDirective,
  NGallery,
  NInput,
  NKeyFilterDirective,
  NPassword,
  NPopoverDirective,
  NRippleDirective,
  NStep,
  NStepper,
  NStyleClassDirective,
  NTabItem,
  NTabPanel,
  NTabs,
  NTextarea,
  NTooltipDirective,
  NVirtualItemTemplate,
  NVirtualScroller,
  type NFileUploadEntry,
} from '@neuralangular/angular-ui';

const pixel = (color: string) =>
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><rect width='8' height='8' fill='${color}'/></svg>`;

@Component({
  selector: 'app-directive-fields',
  imports: [
    NAccordion,
    NAccordionTab,
    NAnimateOnScrollDirective,
    NAutoFocusDirective,
    NBindDirective,
    NBlockUI,
    NButton,
    NCarousel,
    NCarouselItemTemplate,
    NClassNamesDirective,
    NFileUpload,
    NFocusTrapDirective,
    NGallery,
    NInput,
    NKeyFilterDirective,
    NPassword,
    NPopoverDirective,
    NRippleDirective,
    NStep,
    NStepper,
    NStyleClassDirective,
    NTabItem,
    NTabPanel,
    NTabs,
    NTextarea,
    NTooltipDirective,
    NVirtualItemTemplate,
    NVirtualScroller,
    ReactiveFormsModule,
  ],
  template: `
    <section aria-label="Hints">
      <button type="button" nTooltip="Saves the draft" aria-describedby="hint">
        Save draft
      </button>
      <span id="hint">Only you can see it.</span>
      <n-button nTooltip="Publishes the page">Publish page</n-button>
      <button type="button" [nPopover]="actions">Page actions</button>
      <ng-template #actions><button type="button">Duplicate</button></ng-template>
      <n-button nPopover="Nothing to show yet">Page history</n-button>
      <button type="button" nPopover="Edited today" nPopoverTrigger="focus">
        Last edit
      </button>
    </section>
    <section aria-label="Directives">
      <input aria-label="Digits" nKeyFilter="pint" [formControl]="digits" />
      <output aria-label="Digits value">{{ digits.value }}</output>
      <button type="button" (click)="trap.set(true)">Open trap</button>
      @if (trap()) {
        <div nFocusTrap>
          <button type="button">Trap first</button>
          <button type="button" (click)="trap.set(false)">Trap last</button>
        </div>
      }
      <button type="button" (click)="autoFocus.set(true)">Show search</button>
      @if (autoFocus()) {
        <input nAutoFocus aria-label="Page search" />
      }
      <button type="button" nStyleClass="@next" toggleClass="is-open">
        Toggle details
      </button>
      <p data-testid="details">Details</p>
      <p data-testid="classes" [nClassNames]="{ busy: blocked() }">Classes</p>
      <p data-testid="bound" [nBind]="{ title: 'Bound title' }">Bound</p>
      <p nAnimateOnScroll enterClass="n-anim-fade-in">Animated</p>
      <button type="button" nRipple>Ripple</button>
      <n-block-ui label="Saving" [blocked]="blocked()">
        <button type="button">Blocked action</button>
      </n-block-ui>
      <button type="button" (click)="blocked.set(!blocked())">Toggle block</button>
      <n-input label="No placeholder input" />
      <n-password label="No placeholder password" />
      <n-textarea label="No placeholder notes" />
    </section>
    <section aria-label="Sequences">
      <n-stepper [activeStep]="step()">
        <n-step label="Plan" icon="file-text">Plan content</n-step>
        <n-step label="Build" icon="zap">Build content</n-step>
        <n-step label="Ship" icon="upload">Ship content</n-step>
      </n-stepper>
      <button type="button" (click)="step.set(step() + 1)">Next step</button>
      <n-tabs [(value)]="tab">
        <n-tab-item value="code" label="Code" />
        <n-tab-item value="tests" label="Tests" />
      </n-tabs>
      <n-tab-panel value="code" [activeValue]="tab()">Code panel</n-tab-panel>
      <n-tab-panel value="tests" [activeValue]="tab()">Tests panel</n-tab-panel>
      <n-accordion>
        <n-accordion-tab header="Long section">
          <div style="height: 600px">
            <button type="button">Section action</button>
          </div>
        </n-accordion-tab>
      </n-accordion>
      <n-virtual-scroller
        ariaLabel="Log lines"
        [items]="lines"
        [itemSize]="40"
        [scrollHeight]="200"
      >
        <ng-template nVirtualItem let-item>{{ item }}</ng-template>
      </n-virtual-scroller>
    </section>
    <section aria-label="Media">
      <n-carousel
        ariaLabel="Releases"
        [value]="['One', 'Two', 'Three']"
        [numVisible]="1"
        [(page)]="page"
      >
        <ng-template nCarouselItem let-item>{{ item }}</ng-template>
      </n-carousel>
      <output aria-label="Carousel page">{{ page() }}</output>
      <n-gallery
        [items]="[
          { src: red, alt: 'Red', title: 'Red image' },
          { src: blue, alt: 'Blue', title: 'Blue image' },
        ]"
        [(activeIndex)]="image"
      />
      <output aria-label="Gallery image">{{ image() }}</output>
      <n-file-upload
        [maxFileSize]="10"
        [(files)]="files"
        (upload)="uploads.set($event.length)"
      />
      <output aria-label="Upload requests">{{ uploads() }}</output>
      <button type="button" (click)="finishUpload()">Finish upload</button>
    </section>
  `,
})
export class DirectiveFields {
  readonly digits = new FormControl('');
  readonly trap = signal(false);
  readonly autoFocus = signal(false);
  readonly blocked = signal(false);
  readonly step = signal(0);
  readonly tab = signal('code');
  readonly page = signal(0);
  readonly image = signal(0);
  readonly files = signal<NFileUploadEntry[]>([]);
  readonly uploads = signal(0);
  readonly red = pixel('red');
  readonly blue = pixel('blue');
  readonly lines = Array.from({ length: 1_000 }, (_, index) => `Line ${index + 1}`);

  finishUpload(): void {
    this.files.update((files) =>
      files.map((file) => ({ ...file, status: 'uploaded', progress: 100 })),
    );
  }
}
