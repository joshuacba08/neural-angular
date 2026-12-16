import { DOCUMENT, Location } from '@angular/common';
import {
  type EnvironmentProviders,
  Injectable,
  effect,
  inject,
  provideEnvironmentInitializer,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Keyboard } from '@capacitor/keyboard';
import { NeuralThemeService } from '@neural/angular-ui';

const OPEN_OVERLAY =
  '.cdk-overlay-container .cdk-overlay-backdrop:not(.n-overlay-leaving)';

/**
 * First Android WebView that lets the page draw behind the system bars. Older
 * ones are padded by Capacitor, and the bars show the Android theme instead.
 */
const EDGE_TO_EDGE_WEBVIEW = 140;

/**
 * Connects the app to the device: Android back button, system bars, keyboard
 * and haptics. In a browser every native call is skipped.
 */
@Injectable({ providedIn: 'root' })
export class NativeShell {
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly theme = inject(NeuralThemeService);
  private readonly keyboardOpenState = signal(false);

  readonly isNative = Capacitor.isNativePlatform();
  readonly platform = Capacitor.getPlatform();
  /** True while the on-screen keyboard covers part of the screen. */
  readonly keyboardOpen = this.keyboardOpenState.asReadonly();

  constructor() {
    if (!this.isNative) {
      return;
    }

    const drawsBehindBars = this.drawsBehindBars();
    effect(() => {
      // The style names the background: "Dark" draws light icons.
      const appStyle =
        this.theme.resolvedTheme() === 'dark'
          ? SystemBarsStyle.Dark
          : SystemBarsStyle.Light;
      void SystemBars.setStyle({
        style: drawsBehindBars ? appStyle : SystemBarsStyle.Default,
      });
    });

    void App.addListener('backButton', () => this.goBack());
    void Keyboard.addListener('keyboardWillShow', () =>
      this.keyboardOpenState.set(true),
    );
    void Keyboard.addListener('keyboardWillHide', () =>
      this.keyboardOpenState.set(false),
    );
  }

  /** Light tap feedback for navigation and toggles. */
  tap(): void {
    if (this.isNative) {
      void Haptics.impact({ style: ImpactStyle.Light });
    }
  }

  private drawsBehindBars(): boolean {
    if (this.platform !== 'android') {
      return true;
    }
    const userAgent = this.document.defaultView?.navigator.userAgent ?? '';
    const version = Number(/Chrome\/(\d+)/.exec(userAgent)?.[1] ?? 0);
    return version >= EDGE_TO_EDGE_WEBVIEW;
  }

  /** Closes the open overlay, then walks back in history, then leaves. */
  private goBack(): void {
    if (this.document.querySelector(OPEN_OVERLAY)) {
      // Neural overlays already close on Escape, so reuse that path.
      const target = this.document.activeElement ?? this.document.body;
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      );
      return;
    }

    if (this.router.url !== '/') {
      this.location.back();
      return;
    }

    void App.exitApp();
  }
}

/** Creates the shell at startup so its native listeners are always active. */
export function provideNativeShell(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    inject(NativeShell);
  });
}
