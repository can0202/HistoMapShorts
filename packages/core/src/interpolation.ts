import { z } from 'zod';

export const EaseTypeSchema = z.enum([
  'linear',
  'in',
  'out',
  'inOut',
  'outBack',
  'inOutCubic',
  'outCubic',
  'inOutSine',
]);
export type EaseType = z.infer<typeof EaseTypeSchema>;

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

/**
 * Logarithmic/exponential scale interpolation for constant optical zoom velocity.
 */
export function lerpZoom(a: number, b: number, k: number): number {
  if (a <= 0 || b <= 0) {
    return lerp(a, b, k);
  }
  return a * Math.pow(b / a, k);
}

/**
 * Applies a named easing function to normalized progress t in [0, 1].
 * `inOut` matches the quadratic ease-in-out curve from reference/player.html.
 */
export function applyEase(t: number, ease: EaseType = 'linear'): number {
  const x = clamp01(t);
  switch (ease) {
    case 'linear':
      return x;
    case 'in':
      return x * x;
    case 'out':
      return 1 - (1 - x) * (1 - x);
    case 'inOut':
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'inOutCubic':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'outCubic':
      return 1 - Math.pow(1 - x, 3);
    case 'inOutSine':
      return -(Math.cos(Math.PI * x) - 1) / 2;
    case 'outBack': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
  }
}

export function createKeyframesSchema<T extends z.ZodType>(valueSchema: T) {
  return z.array(
    z.object({
      t: z.number().min(0),
      value: valueSchema,
      ease: EaseTypeSchema.default('linear'),
    }),
  );
}

export interface Keyframe<T> {
  t: number;
  value: T;
  ease: EaseType;
}

/**
 * Evaluates a sorted or unsorted keyframe track at time `t`.
 */
export function evaluateKeyframes<T>(
  keyframes: readonly Keyframe<T>[],
  t: number,
  interpolate: (a: T, b: T, k: number) => T,
  fallback: T,
): T {
  if (keyframes.length === 0) {
    return fallback;
  }
  const sorted = [...keyframes].sort((a, b) => a.t - b.t);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) {
    return fallback;
  }
  if (t <= first.t) {
    return first.value;
  }
  if (t >= last.t) {
    return last.value;
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const cur = sorted[i];
    const next = sorted[i + 1];
    if (!cur || !next) continue;
    if (t >= cur.t && t <= next.t) {
      const span = next.t - cur.t;
      if (span <= 0) {
        return next.value;
      }
      const raw = (t - cur.t) / span;
      const k = applyEase(raw, next.ease);
      return interpolate(cur.value, next.value, k);
    }
  }
  return last.value;
}
