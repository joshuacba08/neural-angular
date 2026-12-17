import { DOCUMENT, Location } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  NgZone,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import {
  Capacitor,
  type PluginListenerHandle,
  SystemBars,
  SystemBarsStyle,
} from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Keyboard } from '@capacitor/keyboard';
import { NeuralThemeService } from '@neuralangular/angular-ui';

import { NEURAL_MOBILE_CONFIG } from './mobile-config.js';

/** Vibration for a touch (`light` to `heavy`) or for the result of an action. */
export type NeuralHaptic =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error';

/** Return `true` if the handler used the back button. */
export type NeuralBackHandler = () => boolean;

const IMPACTS = {
  light: ImpactStyle.Light,
  medium: ImpactStyle.Medium,
  heavy: ImpactStyle.Heavy,
};

const NOTIFICATIONS = {
  success: NotificationType.Success,
  warning: NotificationType.Warning,
  error: NotificationType.Error,
};

const OPEN_OVERLAY =
  '.cdk-overlay-backdrop:not(.n-overlay-leaving), .n-gallery__lightbox';

/**
 * First Android WebView that lets the page draw behind the system bars. Older
 * ones are padded by Capacitor, and the bars show the Android theme instead.
 */
const EDGE_TO_EDGE_WEBVIEW = 140;

/**
 * Connects the app to the phone: Android back button, system bars, keyboard,
 * and haptics. In a browser every native call is skipped. Add
 * `provideNeuralMobile()` to the app so that it starts with it.
 */
@Injectable({ providedIn: 'root' })
export class NeuralMobileService {
  private readonly document = inject(DOCUMENT);
  private readonly homeUrl = inject(NEURAL_MOBILE_CONFIG).homeUrl ?? '/';
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly theme = inject(NeuralThemeService);
  private readonly zone = inject(NgZone);
  private readonly backHandlers: NeuralBackHandler[] = [];
  private readonly keyboardOpenState = signal(false);

  /** `true` in an Android or iOS app, `false` in a browser or on a server. */
  readonly isNative = Capacitor.isNativePlatform();
  /** Where the app runs: `'android'`, `'ios'`, or `'web'`. */
  readonly platform = Capacitor.getPlatform();
  /** `true` while the on-screen keyboard is open. Always `false` in a browser. */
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
      this.run(
        SystemBars.setStyle({
          style: drawsBehindBars ? appStyle : SystemBarsStyle.Default,
        }),
      );
    });

    const listeners: Promise<PluginListenerHandle>[] = [];
    if (this.hasPlugin('App')) {
      listeners.push(
        App.addListener('backButton', ({ canGoBack }) =>
          this.zone.run(() => this.goBack(canGoBack)),
        ),
      );
    }
    if (this.hasPlugin('Keyboard')) {
      listeners.push(
        Keyboard.addListener('keyboardWillShow', () =>
          this.keyboardOpenState.set(true),
        ),
        Keyboard.addListener('keyboardWillHide', () =>
          this.keyboardOpenState.set(false),
        ),
      );
    }
    inject(DestroyRef).onDestroy(() =>
      listeners.forEach((listener) =>
        this.run(
          listener.then((handle: PluginListenerHandle) => handle.remove()),
        ),
      ),
    );
  }

  /** Makes the phone vibrate. In a browser it does nothing. */
  haptic(type: NeuralHaptic = 'light'): void {
    if (!this.isNative) {
      return;
    }
    this.run(
      type === 'light' || type === 'medium' || type === 'heavy'
        ? Haptics.impact({ style: IMPACTS[type] })
        : Haptics.notification({ type: NOTIFICATIONS[type] }),
    );
  }

  /**
   * Adds a step to the Android back button, for example to go to the previous
   * step of a form. It runs after the open overlays are closed and before the
   * app goes back in its history. The last handler added runs first. Returns a
   * function that removes it.
   */
  onBack(handler: NeuralBackHandler): () => void {
    this.backHandlers.push(handler);
    return () => {
      const index = this.backHandlers.lastIndexOf(handler);
      if (index !== -1) {
        this.backHandlers.splice(index, 1);
      }
    };
  }

  private goBack(canGoBack: boolean): void {
    if (
      this.closeOpenLayer() ||
      [...this.backHandlers].reverse().some((handler) => handler())
    ) {
      return;
    }

    if (this.router.url.split(/[?#]/)[0] === this.homeUrl) {
      this.run(App.minimizeApp());
    } else if (canGoBack) {
      this.location.back();
    } else {
      // The app opened on this screen, for example from a link.
      void this.router.navigateByUrl(this.homeUrl, { replaceUrl: true });
    }
  }

  /**
   * Neural components close on Escape, so this sends that key. Overlays show a
   * backdrop while they are open, and inline lists cancel the key they use.
   */
  private closeOpenLayer(): boolean {
    const overlayOpen = this.document.querySelector(OPEN_OVERLAY) !== null;
    const target = this.document.activeElement ?? this.document.body;
    const unused = target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    return overlayOpen || !unused;
  }

  private drawsBehindBars(): boolean {
    if (this.platform !== 'android') {
      return true;
    }
    const userAgent = this.document.defaultView?.navigator.userAgent ?? '';
    const version = Number(/Chrome\/(\d+)/.exec(userAgent)?.[1] ?? 0);
    return version >= EDGE_TO_EDGE_WEBVIEW;
  }

  /** A missing plugin must not break the app: it only loses that feature. */
  private hasPlugin(name: 'App' | 'Keyboard'): boolean {
    const available = Capacitor.isPluginAvailable(name);
    if (!available) {
      console.warn(
        `[Neural Mobile] Add @capacitor/${name.toLowerCase()} to the app and run "cap sync".`,
      );
    }
    return available;
  }

  private run(call: Promise<unknown>): void {
    call.catch((error: unknown) =>
      console.warn('[Neural Mobile] A native call failed.', error),
    );
  }
}
