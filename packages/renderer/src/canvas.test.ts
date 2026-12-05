import { describe, expect, it } from 'vitest';
import { createSeededRng } from './index.js';

describe('@histomap/renderer seeded PRNG', () => {
  it('produces identical deterministic sequences for the same seed', () => {
    const a = createSeededRng(1241);
    const b = createSeededRng(1241);
    const seqA = [a(), a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b(), b()];
    expect(seqA).toEqual(seqB);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
