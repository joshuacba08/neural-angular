import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';

import type { NeuralMotionSchemeDefinition } from '../expressive/motion-scheme.js';
import { NEURAL_THEME_CONFIG } from './theme-config.js';
import type {
  NeuralMotionScheme,
  NeuralMotionSchemeInputValue,
  NeuralResolvedThemeName,
  NeuralThemeDefinition,
  NeuralThemeName,
} from './theme.types.js';

/** Reads and changes the theme: dark mode, light mode, system, or custom registered themes. */
@Injectable({ providedIn: 'root' })
export class NeuralThemeService {
  private readonly config = inject(NEURAL_THEME_CONFIG);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly customThemesState = signal<readonly NeuralThemeDefinition[]>(
    this.config.themes,
  );
  private readonly themeState = signal<NeuralThemeName>(
    this.config.defaultTheme,
  );
  private readonly resolvedThemeState = signal<NeuralResolvedThemeName>(
    this.resolveInitialScheme(this.config.defaultTheme, this.config.themes),
  );
  private readonly motionSchemeState = signal<NeuralMotionScheme>(
    typeof this.config.motionScheme === 'string'
      ? this.config.motionScheme
      : this.config.motionScheme.base,
  );
  private readonly customMotionSchemeState =
    signal<NeuralMotionSchemeDefinition | null>(
      typeof this.config.motionScheme === 'string'
        ? null
        : this.config.motionScheme,
    );
  private systemPreference?: MediaQueryList;
  private appliedTokenKeys: string[] = [];
  private appliedMotionTokenKeys: string[] = [];

  /** Currently selected theme name (`'dark'`, `'light'`, `'system'`, or a custom theme slug). */
  readonly theme = this.themeState.asReadonly();
  /** Resolved `'dark'` or `'light'` color scheme currently active. */
  readonly resolvedTheme = this.resolvedThemeState.asReadonly();
  /** Active motion physics scheme (`'standard'` or `'expressive'`). */
  readonly motionScheme = this.motionSchemeState.asReadonly();
  /** Active custom `defineNeuralMotionScheme()` definition when one is applied, otherwise `null`. */
  readonly customMotionScheme = this.customMotionSchemeState.asReadonly();
  /** Custom theme definitions registered via `provideNeuralTheme` or `registerTheme`. */
  readonly customThemes = this.customThemesState.asReadonly();
  /** Active custom theme definition when a custom theme is selected, otherwise `null`. */
  readonly activeCustomTheme = computed<NeuralThemeDefinition | null>(() => {
    const active = this.themeState();
    return this.customThemesState().find((item) => item.name === active) ?? null;
  });

  private readonly onSystemPreferenceChange = (
    event: MediaQueryListEvent,
  ): void => {
    this.applyResolvedTheme(event.matches ? 'light' : 'dark', null);
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopWatchingSystemTheme());
  }

  /** Initializes the theme from storage (if enabled) or the configured default. */
  initialize(): void {
    const storedTheme = this.readStoredTheme();
    this.applyTheme(storedTheme ?? this.config.defaultTheme, false);
    this.applyMotionScheme(this.config.motionScheme);
  }

  /** Switches between `'standard'`, `'expressive'`, or a custom `defineNeuralMotionScheme()` physics preset. */
  setMotionScheme(scheme: NeuralMotionSchemeInputValue): void {
    this.applyMotionScheme(scheme);
  }

  /** Activates a built-in theme mode or a registered custom theme by name. */
  setTheme(theme: NeuralThemeName): void {
    this.applyTheme(theme, true);
  }

  /** Returns the currently selected theme name. */
  getTheme(): NeuralThemeName {
    return this.themeState();
  }

  /** Registers (or updates) a custom theme definition at runtime and optionally activates it. */
  registerTheme(theme: NeuralThemeDefinition, activate = false): void {
    this.customThemesState.update((current) => [
      ...current.filter((item) => item.name !== theme.name),
      theme,
    ]);
    if (activate || this.themeState() === theme.name) {
      this.applyTheme(theme.name, activate);
    }
  }

  private resolveInitialScheme(
    theme: NeuralThemeName,
    customThemes: readonly NeuralThemeDefinition[],
  ): NeuralResolvedThemeName {
    const custom = customThemes.find((item) => item.name === theme);
    if (custom) {
      return custom.colorScheme;
    }
    return theme === 'light' ? 'light' : 'dark';
  }

  private applyTheme(theme: NeuralThemeName, persist: boolean): void {
    this.themeState.set(theme);
    this.stopWatchingSystemTheme();

    const custom = this.customThemesState().find((item) => item.name === theme);
    if (custom) {
      this.applyResolvedTheme(custom.colorScheme, custom);
      if (persist && this.isBrowser && this.config.storage) {
        this.writeStoredTheme(theme);
      }
      return;
    }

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
        : theme === 'light'
          ? 'light'
          : 'dark',
      null,
    );

    if (persist && this.isBrowser && this.config.storage) {
      this.writeStoredTheme(theme);
    }
  }

  private applyResolvedTheme(
    theme: NeuralResolvedThemeName,
    custom: NeuralThemeDefinition | null,
  ): void {
    this.resolvedThemeState.set(theme);
    if (!this.isBrowser) {
      return;
    }
    const root = this.document.documentElement;
    root.setAttribute('data-n-theme', theme);
    root.classList.toggle('n-theme-dark', theme === 'dark');
    root.classList.toggle('n-theme-light', theme === 'light');

    for (const key of this.appliedTokenKeys) {
      root.style.removeProperty(key);
    }
    this.appliedTokenKeys = [];

    if (custom) {
      root.setAttribute('data-n-theme-preset', custom.name);
      for (const [key, value] of Object.entries(custom.tokens)) {
        root.style.setProperty(key, value);
        this.appliedTokenKeys.push(key);
      }
    } else {
      root.removeAttribute('data-n-theme-preset');
    }
  }

  private applyMotionScheme(scheme: NeuralMotionSchemeInputValue): void {
    const isCustom = typeof scheme !== 'string';
    const resolvedBase: NeuralMotionScheme = isCustom ? scheme.base : scheme;
    this.motionSchemeState.set(resolvedBase);
    this.customMotionSchemeState.set(isCustom ? scheme : null);
    if (!this.isBrowser) {
      return;
    }
    const root = this.document.documentElement;
    for (const key of this.appliedMotionTokenKeys) {
      root.style.removeProperty(key);
    }
    this.appliedMotionTokenKeys = [];

    root.setAttribute('data-n-motion', isCustom ? scheme.name : resolvedBase);
    root.classList.toggle('n-motion-expressive', resolvedBase === 'expressive');

    if (isCustom) {
      for (const [key, value] of Object.entries(scheme.tokens)) {
        root.style.setProperty(key, value);
        this.appliedMotionTokenKeys.push(key);
      }
    }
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
    if (!value) {
      return false;
    }
    if (value === 'dark' || value === 'light' || value === 'system') {
      return true;
    }
    return this.customThemesState().some((item) => item.name === value);
  }
}
