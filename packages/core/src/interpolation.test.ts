import { describe, expect, it } from 'vitest';
import { applyEase, evaluateKeyframes, lerp } from './interpolation.js';

describe('@histomap/core interpolation', () => {
  it('clamps and applies easing curves accurately', () => {
    expect(applyEase(-1, 'linear')).toBe(0);
    expect(applyEase(2, 'linear')).toBe(1);
    expect(applyEase(0.5, 'linear')).toBe(0.5);
    expect(applyEase(0, 'inOut')).toBe(0);
    expect(applyEase(0.5, 'inOut')).toBe(0.5);
    expect(applyEase(1, 'inOut')).toBe(1);
    expect(applyEase(0.25, 'inOut')).toBeCloseTo(0.125, 5);
    expect(applyEase(1, 'outBack')).toBeCloseTo(1, 5);
  });

  it('evaluates keyframes with sorting and interpolation', () => {
    const track = [
      { t: 4, value: 100, ease: 'linear' as const },
      { t: 0, value: 0, ease: 'linear' as const },
    ];
    expect(evaluateKeyframes(track, -1, lerp, 0)).toBe(0);
    expect(evaluateKeyframes(track, 2, lerp, 0)).toBe(50);
    expect(evaluateKeyframes(track, 10, lerp, 0)).toBe(100);
  });
});
