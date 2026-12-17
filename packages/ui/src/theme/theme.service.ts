import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';

import { NEURAL_THEME_CONFIG } from './theme-config.js';
import type {
  NeuralResolvedThemeName,
  NeuralThemeName,
} from './theme.types.js';

/** Reads and changes the theme: dark mode, light mode or the one of the system. */
@Injectable({ providedIn: 'root' })
export class NeuralThemeService {
  private readonly config = inject(NEURAL_THEME_CONFIG);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly themeState = signal<NeuralThemeName>(
    this.config.defaultTheme,
  );
  private readonly resolvedThemeState = signal<NeuralResolvedThemeName>(
    this.config.defaultTheme === 'system' ? 'dark' : this.config.defaultTheme,
  );
  private systemPreference?: MediaQueryList;

  readonly theme = this.themeState.asReadonly();
  readonly resolvedTheme = this.resolvedThemeState.asReadonly();

  private readonly onSystemPreferenceChange = (
    event: MediaQueryListEvent,
  ): void => {
    this.applyResolvedTheme(event.matches ? 'light' : 'dark');
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopWatchingSystemTheme());
  }

  initialize(): void {
    const storedTheme = this.readStoredTheme();
    this.applyTheme(storedTheme ?? this.config.defaultTheme, false);
  }

  setTheme(theme: NeuralThemeName): void {
    this.applyTheme(theme, true);
  }

  getTheme(): NeuralThemeName {
    return this.themeState();
  }

  private applyTheme(theme: NeuralThemeName, persist: boolean): void {
    this.themeState.set(theme);
    this.stopWatchingSystemTheme();

    if (theme === 'system' && this.isBrowser) {
      this.systemPreference = this.document.defaultView?.matchMedia?.(
        '(prefers-color-scheme: light)',
      );
      this.systemPreference?.addEventListener(
        'change',
        this.onSystemPreferenceChange,
      );
    }

    this.applyResolvedTheme(
      theme === 'system'
        ? this.systemPreference?.matches
          ? 'light'
          : 'dark'
        : theme,
    );

    if (persist && this.isBrowser && this.config.storage) {
      this.writeStoredTheme(theme);
    }
  }

  private applyResolvedTheme(theme: NeuralResolvedThemeName): void {
    this.resolvedThemeState.set(theme);
    if (!this.isBrowser) {
      return;
    }
    const root = this.document.documentElement;
    root.setAttribute('data-n-theme', theme);
    root.classList.toggle('n-theme-dark', theme === 'dark');
    root.classList.toggle('n-theme-light', theme === 'light');
  }

  private stopWatchingSystemTheme(): void {
    this.systemPreference?.removeEventListener(
      'change',
      this.onSystemPreferenceChange,
    );
    this.systemPreference = undefined;
  }

  private readStoredTheme(): NeuralThemeName | null {
    if (!this.isBrowser || !this.config.storage) {
      return null;
    }

    try {
      const value = this.document.defaultView?.localStorage.getItem(
        this.config.storageKey,
      );

      return this.isThemeName(value) ? value : null;
    } catch {
      return null;
    }
  }

  private writeStoredTheme(theme: NeuralThemeName): void {
    try {
      this.document.defaultView?.localStorage.setItem(
        this.config.storageKey,
        theme,
      );
    } catch {
      // Storage can be unavailable in private browsing or embedded contexts.
    }
  }

  private isThemeName(
    value: string | null | undefined,
  ): value is NeuralThemeName {
    return value === 'dark' || value === 'light' || value === 'system';
  }
}
