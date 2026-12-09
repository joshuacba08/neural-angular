import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NButton, NRating, NSlider } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-slider-and-rating-fields',
  imports: [NButton, NRating, NSlider, ReactiveFormsModule],
  template: `
    <section aria-label="Slider settings">
      <n-slider
        label="Temperature"
        [min]="0.2"
        [max]="0.38"
        [step]="0.05"
        [formControl]="temperature"
        (valueChange)="sliderEdits.set(sliderEdits() + 1)"
      />
      <output aria-label="Temperature value">{{
        temperature.value ?? '(null)'
      }}</output>
      <output aria-label="Temperature touched">{{
        temperature.touched
      }}</output>
      <output aria-label="Temperature edits">{{ sliderEdits() }}</output>
      <n-button (click)="temperature.setValue(0.325)"
        >Write temperature</n-button
      >
      <n-button (click)="temperature.setValue(9)">Write out of range</n-button>
      <n-button (click)="temperature.reset()">Reset temperature</n-button>
      <n-button (click)="temperature.disable()">Disable temperature</n-button>
      <n-button (click)="temperature.enable()">Enable temperature</n-button>
    </section>
    <n-slider
      label="Standalone slider"
      [value]="standaloneSlider()"
      (valueChange)="standaloneSlider.set($event)"
    />
    <output aria-label="Standalone slider value">{{
      standaloneSlider()
    }}</output>

    <form [formGroup]="review" aria-label="Rating settings">
      <n-rating
        ariaLabel="Review score"
        [showValue]="true"
        [readonly]="ratingReadonly()"
        formControlName="rating"
        (valueChange)="ratingEdits.set(ratingEdits() + 1)"
      />
      <output aria-label="Review value">{{ rating.value ?? '(null)' }}</output>
      <output aria-label="Review touched">{{ rating.touched }}</output>
      <output aria-label="Review edits">{{ ratingEdits() }}</output>
      <n-button (click)="rating.setValue(3)">Write rating</n-button>
      <n-button (click)="rating.reset()">Reset rating</n-button>
      <n-button (click)="rating.disable()">Disable rating</n-button>
      <n-button (click)="rating.enable()">Enable rating</n-button>
      <n-button (click)="ratingReadonly.set(!ratingReadonly())"
        >Toggle read-only rating</n-button
      >
    </form>
    <section aria-label="Standalone review">
      <n-rating
        [value]="standaloneRating()"
        (valueChange)="standaloneRating.set($event)"
      />
      <output aria-label="Standalone rating value">{{
        standaloneRating()
      }}</output>
    </section>
  `,
})
export class SliderAndRatingFields {
  protected readonly temperature = new FormControl(0.25, { updateOn: 'blur' });
  protected readonly sliderEdits = signal(0);
  protected readonly standaloneSlider = signal(10);

  protected readonly rating = new FormControl(2, { updateOn: 'blur' });
  protected readonly review = new FormGroup({ rating: this.rating });
  protected readonly ratingEdits = signal(0);
  protected readonly ratingReadonly = signal(false);
  protected readonly standaloneRating = signal(3);
}
