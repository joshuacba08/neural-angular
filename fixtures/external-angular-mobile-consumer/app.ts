import {
  type ApplicationConfig,
  Component,
  inject,
  signal,
} from '@angular/core';
import {
  provideRouter,
  RouterLink,
  RouterOutlet,
  type Routes,
} from '@angular/router';
import {
  NeuralMobileService,
  provideNeuralMobile,
} from '@neuralangular/angular-mobile';
import {
  NButton,
  NAutoComplete,
  NDialogComponent,
  NSelect,
  NeuralThemeService,
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';

@Component({ selector: 'app-home', template: '<h1>Home</h1>' })
class Home {}

@Component({ selector: 'app-chat', template: '<h1>Chat</h1>' })
class Chat {}

@Component({
  selector: 'app-consumer',
  imports: [
    NButton,
    NAutoComplete,
    NDialogComponent,
    NSelect,
    RouterLink,
    RouterOutlet,
  ],
  template: `
    <nav><a routerLink="/chat">Open chat</a></nav>
    <router-outlet />

    <output aria-label="Platform">{{ mobile.platform }}</output>
    <output aria-label="Keyboard">{{ mobile.keyboardOpen() }}</output>
    <output aria-label="Step">{{ step() }}</output>

    <n-button (click)="theme.setTheme('light')">Use light theme</n-button>
    <n-button (click)="mobile.haptic()">Tap</n-button>
    <n-button (click)="mobile.haptic('error')">Fail</n-button>
    <n-button (click)="startSteps()">Start steps</n-button>
    <n-button (click)="stopSteps()">Stop steps</n-button>
    <n-button (click)="dialogOpen.set(true)">Open dialog</n-button>
    <n-select label="Model" [options]="models" />
    <n-autocomplete label="City" [suggestions]="cities" />

    <n-dialog [(visible)]="dialogOpen" header="Details">Content</n-dialog>
  `,
})
export class Consumer {
  protected readonly mobile = inject(NeuralMobileService);
  protected readonly theme = inject(NeuralThemeService);
  protected readonly dialogOpen = signal(false);
  protected readonly step = signal(0);
  protected readonly models = [
    { label: 'Small', value: 'small' },
    { label: 'Large', value: 'large' },
  ];
  protected readonly cities = ['Lima', 'Lisbon'];
  protected stopSteps = (): void => undefined;

  protected startSteps(): void {
    this.step.set(2);
    this.stopSteps = this.mobile.onBack(() => {
      if (this.step() === 0) {
        return false;
      }
      this.step.update((step) => step - 1);
      return true;
    });
  }
}

const routes: Routes = [
  { path: '', component: Home },
  { path: 'chat', component: Chat },
];

export const config: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideNeuralTheme({ defaultTheme: 'dark' }),
    provideNeuralIcons(),
    provideNeuralOverlay(),
    provideNeuralMobile(),
  ],
};
