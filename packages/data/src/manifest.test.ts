import { describe, expect, it } from 'vitest';
import { DisputedAreaEntrySchema, RegionPackManifestSchema, getBasemapGeoJson } from './index.js';

describe('@histomap/data schemas', () => {
  it('validates region pack manifest', () => {
    const parsed = RegionPackManifestSchema.parse({
      id: 'ne-110m',
      name: 'Natural Earth 110m',
      license: 'Public Domain',
      source: 'naturalearthdata.com',
      year: 2024,
      accuracyNote: 'Simplified basemap for overview rendering.',
    });
    expect(parsed.id).toBe('ne-110m');
  });

  it('validates disputed area entry', () => {
    const parsed = DisputedAreaEntrySchema.parse({
      id: 'example-sea',
      name: 'Example Disputed Zone',
      bbox: [105, 4, 121, 23],
      note: 'Verify official sources before publishing.',
    });
    expect(parsed.bbox).toHaveLength(4);
  });

  it('returns Eurasia/Asia GeoJSON including asia-mainland for Vietnam bbox', () => {
    const fc = getBasemapGeoJson({ bbox: [100, 8, 112, 24] });
    const ids = fc.features.map((f) => f.id);
    expect(ids).toContain('asia-mainland');
  });
});
