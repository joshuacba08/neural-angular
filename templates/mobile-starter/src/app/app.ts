import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NeuralMobileService } from '@neuralangular/angular-mobile';
import { NAppBar, NBottomNav, NBottomNavItem } from '@neuralangular/angular-ui';
import { filter, map } from 'rxjs';
import { injectGoBack } from './go-back';

@Component({
  selector: 'app-root',
  imports: [NAppBar, NBottomNav, NBottomNavItem, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly router = inject(Router);
  protected readonly mobile = inject(NeuralMobileService);
  protected readonly back = injectGoBack();

  protected readonly tabs = [
    { path: '/', label: 'Home', icon: 'home' },
    { path: '/tasks', label: 'Tasks', icon: 'check' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
  ];

  private readonly screen = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => {
        const route = this.router.routerState.snapshot.root.firstChild;
        return {
          url: event.urlAfterRedirects,
          title: route?.title ?? '',
          parent: route?.data['parent'] as string | undefined,
        };
      }),
    ),
  );
  protected readonly title = computed(() => this.screen()?.title ?? '');
  protected readonly parent = computed(() => this.screen()?.parent);
  protected readonly activeTab = computed(() => {
    const url = this.parent() ?? this.screen()?.url;
    return this.tabs.find((tab) => tab.path === url);
  });

  protected go(path: string): void {
    this.mobile.haptic();
    void this.router.navigateByUrl(path);
  }
}
