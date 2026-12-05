import { describe, expect, it } from 'vitest';
import {
  BACH_DANG_SAMPLE_PROJECT,
  MONGOL_SAMPLE_PROJECT,
  ProjectSchema,
  computeSceneStarts,
  estimateNarrationDurationSec,
  getProjectDuration,
  validateProject,
} from './index.js';

describe('@histomap/core schema and validators', () => {
  it('parses MONGOL_SAMPLE_PROJECT and BACH_DANG_SAMPLE_PROJECT cleanly with zod', () => {
    const parsed = ProjectSchema.parse(MONGOL_SAMPLE_PROJECT);
    expect(parsed.scenes).toHaveLength(3);
    expect(getProjectDuration(parsed)).toBe(20);
    expect(computeSceneStarts(parsed.scenes).map((s) => s.start)).toEqual([0, 6, 13]);

    const bachDang = ProjectSchema.parse(BACH_DANG_SAMPLE_PROJECT);
    expect(bachDang.scenes).toHaveLength(3);
    expect(getProjectDuration(bachDang)).toBe(14);
    expect(validateProject(bachDang).filter((i) => i.blockingExport)).toEqual([]);
  });

  it('produces zero blocking issues for MONGOL_SAMPLE_PROJECT', () => {
    const issues = validateProject(MONGOL_SAMPLE_PROJECT);
    expect(issues.filter((i) => i.blockingExport)).toEqual([]);
  });

  it('flags unverified and low-confidence claims as export-blocking', () => {
    const modified = structuredClone(MONGOL_SAMPLE_PROJECT);
    const first = modified.scenes[0];
    if (!first || !first.narration.claims[0]) throw new Error('Expected sample claim');
    first.narration.claims[0].verifiedByUser = false;
    first.narration.claims[0].confidence = 'low';

    const issues = validateProject(modified);
    expect(issues.some((i) => i.code === 'UNVERIFIED_CLAIM' && i.blockingExport)).toBe(true);
    expect(issues.some((i) => i.code === 'LOW_CONFIDENCE_CLAIM' && i.blockingExport)).toBe(true);
  });

  it('flags disputed area intersections and long narrations', () => {
    const modified = structuredClone(MONGOL_SAMPLE_PROJECT);
    const first = modified.scenes[0];
    if (!first) throw new Error('Expected first scene');
    first.narration.text = Array.from({ length: 40 }, () => 'word').join(' ');

    const issues = validateProject(modified, [
      {
        id: 'central-europe-test',
        name: 'Test Zone',
        bbox: [15, 47, 22, 52],
        note: 'Verify official sources.',
      },
    ]);
    expect(issues.some((i) => i.code === 'NARRATION_TOO_LONG')).toBe(true);
    expect(issues.some((i) => i.code === 'DISPUTED_AREA_INTERSECTION')).toBe(true);
    expect(estimateNarrationDurationSec('Một hai ba')).toBeCloseTo(3 / 3.3, 4);
  });
});
