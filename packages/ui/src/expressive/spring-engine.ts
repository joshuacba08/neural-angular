import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  PLATFORM_ID,
  type Signal,
  inject,
  signal,
} from '@angular/core';

import type { NeuralSpringConfig } from './spring-physics.js';

/** Instantaneous position and velocity of a 1D damped harmonic oscillator. */
export interface NeuralSpringState {
  readonly value: number;
  readonly velocity: number;
}

/** Physics parameters for an interruptible runtime spring simulation. */
export interface NeuralRuntimeSpringConfig
  extends Pick<NeuralSpringConfig, 'stiffness' | 'dampingRatio'> {
  /** Position threshold below which the spring snaps to rest. Defaults to `0.001`. */
  readonly restDelta?: number;
  /** Velocity threshold (units/sec) below which the spring snaps to rest. Defaults to `0.005`. */
  readonly restVelocity?: number;
}

/** Signal-driven interruptible 1D spring controller preserving velocity across mid-flight retargets. */
export interface NeuralSpringSignal {
  /** Current animated displacement. */
  readonly value: Signal<number>;
  /** Current instantaneous velocity in units per second. */
  readonly velocity: Signal<number>;
  /** Active target value the spring is converging toward. */
  readonly target: Signal<number>;
  /** Whether a browser animation frame loop is currently settling this spring. */
  readonly isAnimating: Signal<boolean>;
  /** Retargets the spring smoothly while preserving its current velocity. */
  setTarget(nextTarget: number): void;
  /** Jumps immediately to `nextValue` with zero velocity and cancels any active frame loop. */
  snapTo(nextValue: number): void;
  /** Updates spring physics (`stiffness`, `dampingRatio`, thresholds) for subsequent motion. */
  setConfig(config: NeuralRuntimeSpringConfig): void;
}

/** Signal-driven interruptible 2D vector spring controller preserving `(vx, vy)` momentum on retargets. */
export interface NeuralSpring2DSignal {
  readonly x: Signal<number>;
  readonly y: Signal<number>;
  readonly vx: Signal<number>;
  readonly vy: Signal<number>;
  readonly isAnimating: Signal<boolean>;
  setTarget(x: number, y: number): void;
  snapTo(x: number, y: number): void;
  setConfig(config: NeuralRuntimeSpringConfig): void;
}

/**
 * Advances a 1D unit-mass damped harmonic oscillator by `dtSeconds` using its exact
 * closed-form analytical solution with initial displacement `state.value` and initial
 * velocity `state.velocity`. Unconditionally stable for any stiffness or timestep.
 */
export function stepNeuralSpringState(
  state: NeuralSpringState,
  target: number,
  config: NeuralRuntimeSpringConfig = {},
  dtSeconds = 1 / 60,
): NeuralSpringState & { readonly settled: boolean } {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return { ...state, settled: false };
  }

  const k = Math.max(10, config.stiffness ?? 380);
  const z = Math.max(0.1, config.dampingRatio ?? 0.6);
  const restDelta = Math.max(1e-6, config.restDelta ?? 0.001);
  const restVelocity = Math.max(1e-6, config.restVelocity ?? 0.005);

  const wn = Math.sqrt(k);
  const x0 = state.value - target;
  const v0 = state.velocity;

  let x: number;
  let v: number;

  if (z < 1) {
    const wd = wn * Math.sqrt(1 - z * z);
    const decay = Math.exp(-z * wn * dtSeconds);
    const cos = Math.cos(wd * dtSeconds);
    const sin = Math.sin(wd * dtSeconds);
    const A = x0;
    const B = (v0 + z * wn * x0) / wd;

    x = decay * (A * cos + B * sin);
    v = decay * ((-z * wn * A + wd * B) * cos + (-z * wn * B - wd * A) * sin);
  } else if (Math.abs(z - 1) < 1e-4) {
    const decay = Math.exp(-wn * dtSeconds);
    const A = x0;
    const B = v0 + wn * x0;

    x = decay * (A + B * dtSeconds);
    v = decay * (B - wn * (A + B * dtSeconds));
  } else {
    const root = Math.sqrt(z * z - 1);
    const r1 = -wn * (z - root);
    const r2 = -wn * (z + root);
    const c1 = (v0 - r2 * x0) / (r1 - r2);
    const c2 = x0 - c1;
    const e1 = Math.exp(r1 * dtSeconds);
    const e2 = Math.exp(r2 * dtSeconds);

    x = c1 * e1 + c2 * e2;
    v = c1 * r1 * e1 + c2 * r2 * e2;
  }

  const settled = Math.abs(x) <= restDelta && Math.abs(v) <= restVelocity;
  if (settled) {
    return { value: target, velocity: 0, settled: true };
  }

  return { value: target + x, velocity: v, settled: false };
}

/**
 * Creates an Angular Signal-powered, interruptible 1D spring physics animator.
 * Must be called inside an Angular injection context.
 *
 * On the server (SSR) or when `prefers-reduced-motion: reduce` is active,
 * `setTarget()` snaps deterministically with zero timers or RAF loops.
 */
export function createNeuralSpring(
  initialValue: number,
  initialConfig: NeuralRuntimeSpringConfig = {},
): NeuralSpringSignal {
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const doc = inject(DOCUMENT);
  const destroyRef = inject(DestroyRef);

  let config: NeuralRuntimeSpringConfig = { ...initialConfig };
  const valueState = signal(initialValue);
  const velocityState = signal(0);
  const targetState = signal(initialValue);
  const animatingState = signal(false);

  let frameId: number | null = null;
  let lastTimestamp = 0;

  const cancelLoop = (): void => {
    if (frameId !== null) {
      doc.defaultView?.cancelAnimationFrame(frameId);
      frameId = null;
    }
    animatingState.set(false);
  };

  destroyRef.onDestroy(cancelLoop);

  const prefersReducedMotion = (): boolean =>
    Boolean(
      doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    );

  const tick = (now: number): void => {
    const dt = Math.min(0.064, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    const next = stepNeuralSpringState(
      { value: valueState(), velocity: velocityState() },
      targetState(),
      config,
      dt,
    );

    valueState.set(next.value);
    velocityState.set(next.velocity);

    if (next.settled) {
      frameId = null;
      animatingState.set(false);
      return;
    }

    frameId = doc.defaultView?.requestAnimationFrame(tick) ?? null;
  };

  const snapTo = (nextValue: number): void => {
    cancelLoop();
    targetState.set(nextValue);
    valueState.set(nextValue);
    velocityState.set(0);
  };

  const setTarget = (nextTarget: number): void => {
    targetState.set(nextTarget);
    if (!isBrowser || prefersReducedMotion() || !doc.defaultView?.requestAnimationFrame) {
      snapTo(nextTarget);
      return;
    }
    if (frameId === null) {
      animatingState.set(true);
      lastTimestamp = doc.defaultView.performance?.now() ?? 0;
      frameId = doc.defaultView.requestAnimationFrame(tick);
    }
  };

  const setConfig = (nextConfig: NeuralRuntimeSpringConfig): void => {
    config = { ...config, ...nextConfig };
  };

  return {
    value: valueState.asReadonly(),
    velocity: velocityState.asReadonly(),
    target: targetState.asReadonly(),
    isAnimating: animatingState.asReadonly(),
    setTarget,
    snapTo,
    setConfig,
  };
}

/**
 * Creates a coupled 2D vector spring (`x`, `y`) whose axes preserve real `(vx, vy)`
 * velocity independently across mid-flight interruptions, producing curved arcs.
 * Must be called inside an Angular injection context.
 */
export function createNeuralSpring2D(
  initial: { readonly x: number; readonly y: number },
  initialConfig: NeuralRuntimeSpringConfig = {},
): NeuralSpring2DSignal {
  const springX = createNeuralSpring(initial.x, initialConfig);
  const springY = createNeuralSpring(initial.y, initialConfig);
  const animating = signal(false);

  const syncAnimating = (): void => {
    animating.set(springX.isAnimating() || springY.isAnimating());
  };

  return {
    x: springX.value,
    y: springY.value,
    vx: springX.velocity,
    vy: springY.velocity,
    isAnimating: animating.asReadonly(),
    setTarget(x: number, y: number): void {
      springX.setTarget(x);
      springY.setTarget(y);
      syncAnimating();
    },
    snapTo(x: number, y: number): void {
      springX.snapTo(x);
      springY.snapTo(y);
      syncAnimating();
    },
    setConfig(config: NeuralRuntimeSpringConfig): void {
      springX.setConfig(config);
      springY.setConfig(config);
    },
  };
}
