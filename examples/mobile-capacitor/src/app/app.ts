import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NeuralMobileService } from '@neural/angular-mobile';
import {
  NAppBar,
  NBottomNav,
  NBottomNavItem,
  NBottomSheet,
  NButton,
  NDrawerComponent,
  NIcon,
  NSidebarItem,
  NSwitch,
  NeuralThemeService,
} from '@neural/angular-ui';
import { filter, map } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [
    NAppBar,
    NBottomNav,
    NBottomNavItem,
    NBottomSheet,
    NButton,
    NDrawerComponent,
    NIcon,
    NSidebarItem,
    NSwitch,
    RouterOutlet,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly router = inject(Router);
  private readonly theme = inject(NeuralThemeService);
  protected readonly mobile = inject(NeuralMobileService);

  protected readonly tabs = [
    { path: '/', label: 'Home', icon: 'home' },
    { path: '/chat', label: 'Chat', icon: 'message-square' },
    { path: '/form', label: 'Form', icon: 'file-text' },
  ] as const;

  protected readonly menuOpen = signal(false);
  protected readonly settingsOpen = signal(false);
  protected readonly isLight = computed(
    () => this.theme.resolvedTheme() === 'light',
  );
  protected readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: '/' },
  );
  protected readonly title = computed(
    () => this.tabs.find((tab) => tab.path === this.url())?.label ?? 'Home',
  );

  protected go(path: string): void {
    this.mobile.haptic();
    this.menuOpen.set(false);
    void this.router.navigateByUrl(path);
  }

  protected setLight(light: boolean): void {
    this.mobile.haptic();
    this.theme.setTheme(light ? 'light' : 'dark');
  }
}
