import { describe, expect, it } from 'vitest';
import {
  AppLangSchema,
  EXPORT_H,
  EXPORT_W,
  LOGICAL_H,
  LOGICAL_W,
  SAFE_AREA_LOGICAL,
  SAFE_AREA_RATIO,
} from './index.js';

describe('@histomap/core constants', () => {
  it('defines 9:16 logical and export dimensions', () => {
    expect(LOGICAL_W).toBe(540);
    expect(LOGICAL_H).toBe(960);
    expect(EXPORT_W).toBe(1080);
    expect(EXPORT_H).toBe(1920);
  });

  it('computes safe area inside logical canvas', () => {
    expect(SAFE_AREA_RATIO.top).toBe(0.12);
    expect(SAFE_AREA_RATIO.bottom).toBe(0.2);
    expect(SAFE_AREA_RATIO.right).toBe(0.15);
    expect(SAFE_AREA_RATIO.left).toBe(0.05);

    expect(SAFE_AREA_LOGICAL.x).toBe(27);
    expect(SAFE_AREA_LOGICAL.y).toBe(115);
    expect(SAFE_AREA_LOGICAL.width).toBe(432);
    expect(SAFE_AREA_LOGICAL.height).toBe(653);
  });

  it('validates supported UI languages with zod', () => {
    expect(AppLangSchema.parse('vi')).toBe('vi');
    expect(AppLangSchema.parse('en')).toBe('en');
    expect(() => AppLangSchema.parse('fr')).toThrow();
  });
});
