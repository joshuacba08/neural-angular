/** Physics configuration for a damped harmonic oscillator spring curve. */
export interface NeuralSpringConfig {
  /** Spring stiffness constant `k` (higher = snappier). Defaults to `380`. */
  readonly stiffness?: number;
  /** Damping ratio `zeta` (`< 1` underdamped bounce, `>= 1` critically/over-damped). Defaults to `0.56`. */
  readonly dampingRatio?: number;
  /** Number of intermediate samples emitted inside CSS `linear(...)`. Defaults to `24`. */
  readonly samples?: number;
}

/** Computed CSS `linear(...)` spring easing curve and settled duration. */
export interface NeuralSpringCurve {
  readonly stiffness: number;
  readonly dampingRatio: number;
  readonly durationMs: number;
  readonly easing: string;
  readonly transition: string;
  readonly points: readonly number[];
}

/** Named Material 3 Expressive-inspired spring presets (spatial vs. effects). */
export const NEURAL_SPRING_PRESETS = {
  expressiveFast: { stiffness: 460, dampingRatio: 0.52 },
  expressiveDefault: { stiffness: 300, dampingRatio: 0.58 },
  expressiveSlow: { stiffness: 180, dampingRatio: 0.62 },
  standardFast: { stiffness: 440, dampingRatio: 0.98 },
  standardDefault: { stiffness: 280, dampingRatio: 1.0 },
} as const satisfies Record<string, Required<Pick<NeuralSpringConfig, 'stiffness' | 'dampingRatio'>>>;

/** Evaluates the unit-step displacement `x(t)` of a unit-mass damped harmonic oscillator. */
export function evaluateNeuralSpring(
  tSeconds: number,
  stiffness: number,
  dampingRatio: number,
): number {
  if (tSeconds <= 0) {
    return 0;
  }
  const k = Math.max(10, stiffness);
  const z = Math.max(0.1, dampingRatio);
  const wn = Math.sqrt(k);

  if (z < 1) {
    const wd = wn * Math.sqrt(1 - z * z);
    return (
      1 -
      Math.exp(-z * wn * tSeconds) *
        (Math.cos(wd * tSeconds) + ((z * wn) / wd) * Math.sin(wd * tSeconds))
    );
  }

  if (Math.abs(z - 1) < 1e-4) {
    return 1 - Math.exp(-wn * tSeconds) * (1 + wn * tSeconds);
  }

  const root = Math.sqrt(z * z - 1);
  const r1 = -wn * (z - root);
  const r2 = -wn * (z + root);
  const c1 = r2 / (r2 - r1);
  const c2 = -r1 / (r2 - r1);
  return 1 - (c1 * Math.exp(r1 * tSeconds) + c2 * Math.exp(r2 * tSeconds));
}

/** Keeps a value in its range. An unknown or invalid value gives the default. */
function clamp(
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? Number(value) : fallback));
}

/**
 * Generates a deterministic, SSR-safe CSS `linear(...)` spring easing curve
 * and settled duration from physical stiffness and damping ratio parameters.
 */
export function generateNeuralSpringLinear(
  config: NeuralSpringConfig = {},
): NeuralSpringCurve {
  const stiffness = clamp(config.stiffness, 40, 2000, 380);
  const dampingRatio = clamp(config.dampingRatio, 0.2, 2, 0.56);
  const samples = Math.round(clamp(config.samples, 8, 64, 24));

  const durationSec = Math.max(
    0.22,
    Math.min(1.2, 6.2 / (Math.min(dampingRatio, 1.15) * Math.sqrt(stiffness))),
  );
  const durationMs = Math.round(durationSec * 1000);

  const points: number[] = [];
  for (let i = 0; i <= samples; i++) {
    if (i === 0) {
      points.push(0);
    } else if (i === samples) {
      points.push(1);
    } else {
      const t = (i / samples) * durationSec;
      points.push(Number(evaluateNeuralSpring(t, stiffness, dampingRatio).toFixed(3)));
    }
  }

  const easing = `linear(${points.join(', ')})`;

  return {
    stiffness,
    dampingRatio,
    durationMs,
    easing,
    transition: `${durationMs}ms ${easing}`,
    points,
  };
}
