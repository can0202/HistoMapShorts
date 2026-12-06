import { createHash } from 'node:crypto';
import { createCanvas } from '@napi-rs/canvas';
import {
  DIORAMA_SAMPLE_PROJECT,
  EXPORT_H,
  EXPORT_W,
  MONGOL_SAMPLE_PROJECT,
  TERRA_SAMPLE_PROJECT,
  type Project,
} from '@histomap/core';
import { describe, expect, it } from 'vitest';
import { renderFrame, type CanvasLike } from './index.js';

function hashRenderedFrame(
  project: Project,
  t: number,
  overlays: 'safeArea' | 'none' = 'none',
): string {
  const canvas = createCanvas(EXPORT_W, EXPORT_H);
  const ctx = canvas.getContext('2d') as unknown as CanvasLike;
  renderFrame(project, t, ctx, { overlays });
  const png = canvas.toBuffer('image/png');
  return createHash('sha256').update(png).digest('hex');
}

describe('@histomap/renderer deterministic renderFrame', () => {
  it('renders identical SHA-256 hashes for identical inputs across runs', () => {
    const timestamps = [2, 9, 16];
    for (const t of timestamps) {
      const h1 = hashRenderedFrame(MONGOL_SAMPLE_PROJECT, t);
      const h2 = hashRenderedFrame(MONGOL_SAMPLE_PROJECT, t);
      expect(h1).toBe(h2);
    }
  });

  it('produces distinct frames across scene 1 (map), scene 2 (split), and scene 3 (what-if map)', () => {
    const hMap1 = hashRenderedFrame(MONGOL_SAMPLE_PROJECT, 2);
    const hSplit = hashRenderedFrame(MONGOL_SAMPLE_PROJECT, 9);
    const hMap2 = hashRenderedFrame(MONGOL_SAMPLE_PROJECT, 16);

    expect(hMap1).not.toBe(hSplit);
    expect(hSplit).not.toBe(hMap2);
    expect(hMap1).not.toBe(hMap2);
  });

  it('renders stickman and bigtext templates and safeArea overlay without errors', () => {
    const extraProject: Project = {
      ...MONGOL_SAMPLE_PROJECT,
      scenes: [
        {
          id: 'stickman-scene',
          template: 'stickman',
          start: 0,
          duration: 3,
          narration: { text: 'Kỵ binh tiến bước.', claims: [] },
          data: {
            background: 'map',
            actors: [
              {
                id: 'a1',
                kind: 'stickman',
                pose: 'point',
                x: 220,
                y: 660,
                height: 90,
                color: '#2b1d0a',
                flip: false,
                track: [],
              },
              {
                id: 'a2',
                kind: 'cavalry',
                pose: 'gallop',
                x: 360,
                y: 660,
                height: 96,
                color: '#2b1d0a',
                flip: true,
                track: [],
              },
            ],
            callouts: [{ x: 270, y: 240, text: '1241', color: '#ffffff', start: 0 }],
            props: [{ kind: 'flag', x: 320, y: 660, color: '#b3261e' }],
            isHypothetical: false,
          },
        },
        {
          id: 'bigtext-scene',
          template: 'bigtext',
          start: 3,
          duration: 3,
          narration: { text: 'Bản đồ thay đổi.', claims: [] },
          data: {
            lines: [
              { text: 'NẾU Ở LẠI?', size: 64, color: '#ffc247', enter: 'pop' },
              { text: 'CHÂU ÂU ĐỔI KHÁC', size: 36, color: '#ffffff', enter: 'slide' },
            ],
            backdrop: '#140c0a',
            isHypothetical: true,
          },
        },
      ],
    };

    const hStickman = hashRenderedFrame(extraProject, 1.5, 'safeArea');
    const hBigtext = hashRenderedFrame(extraProject, 4.2, 'none');
    expect(hStickman).toHaveLength(64);
    expect(hBigtext).toHaveLength(64);
    expect(hStickman).not.toBe(hBigtext);
  });

  it('renders horse/cavalry actors and smooth cross-scene transitions deterministically', () => {
    const transProject: Project = {
      ...MONGOL_SAMPLE_PROJECT,
      scenes: MONGOL_SAMPLE_PROJECT.scenes.map((s, idx) =>
        idx === 1
          ? { ...s, transitionIn: { type: 'slide' as const, duration: 0.5 } }
          : idx === 2
            ? { ...s, transitionIn: { type: 'zoom' as const, duration: 0.5 } }
            : s,
      ),
    };

    const hMidSlide = hashRenderedFrame(transProject, 6.25);
    const hMidSlideRepeat = hashRenderedFrame(transProject, 6.25);
    const hMidZoom = hashRenderedFrame(transProject, 13.25);
    const hAfterZoom = hashRenderedFrame(transProject, 14.0);

    expect(hMidSlide).toBe(hMidSlideRepeat);
    expect(hMidSlide).not.toBe(hMidZoom);
    expect(hMidZoom).not.toBe(hAfterZoom);
  });

  it('renders Terra & Time and Nguyen Van Ke diorama templates deterministically', () => {
    const hTerra1 = hashRenderedFrame(TERRA_SAMPLE_PROJECT, 2.5);
    const hTerra2 = hashRenderedFrame(TERRA_SAMPLE_PROJECT, 2.5);
    const hDiorama = hashRenderedFrame(DIORAMA_SAMPLE_PROJECT, 2.5);

    expect(hTerra1).toBe(hTerra2);
    expect(hTerra1).toHaveLength(64);
    expect(hDiorama).toHaveLength(64);
    expect(hTerra1).not.toBe(hDiorama);
  });

  it('renders continuous Terra-to-Terra camera fly-to transition deterministically', () => {
    const hBefore = hashRenderedFrame(TERRA_SAMPLE_PROJECT, 5.9);
    const hMidFly1 = hashRenderedFrame(TERRA_SAMPLE_PROJECT, 6.22);
    const hMidFly2 = hashRenderedFrame(TERRA_SAMPLE_PROJECT, 6.22);
    const hAfter = hashRenderedFrame(TERRA_SAMPLE_PROJECT, 7.0);

    expect(hMidFly1).toBe(hMidFly2);
    expect(hMidFly1).not.toBe(hBefore);
    expect(hMidFly1).not.toBe(hAfter);
  });
});
