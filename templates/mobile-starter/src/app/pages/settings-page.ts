import { Component, computed, inject } from '@angular/core';
import { NeuralMobileService } from '@neuralangular/angular-mobile';
import { NCard, NeuralThemeService, NSwitch } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-settings-page',
  imports: [NCard, NSwitch],
  template: `
    <div class="page">
      <n-card>
        <n-switch
          label="Dark theme"
          [checked]="isDark()"
          (checkedChange)="setDark($event)"
        />
      </n-card>
      <p>Running on {{ mobile.platform }}</p>
    </div>
  `,
  styles: `
    p {
      margin: 0;
      color: var(--n-text-2);
      font-size: var(--n-font-size-12);
      text-align: center;
    }
  `,
})
export class SettingsPage {
  private readonly theme = inject(NeuralThemeService);
  protected readonly mobile = inject(NeuralMobileService);
  protected readonly isDark = computed(
    () => this.theme.resolvedTheme() === 'dark',
  );

  protected setDark(dark: boolean): void {
    this.mobile.haptic();
    this.theme.setTheme(dark ? 'dark' : 'light');
  }
}
