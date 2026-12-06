import {
  ProjectSchema,
  computeSceneStarts,
  type AppLang,
  type Project,
  type Scene,
} from '@histomap/core';
import { getVietnamPresetPolygon, type VietnamPresetScope } from '@histomap/data';

export const AUTOSAVE_STORAGE_KEY = 'histomap.autosave.v1';

export function createDefaultScene(
  template: Scene['template'],
  index: number,
  lang: AppLang = 'vi',
): Scene {
  const id = `scene-${String(Date.now())}-${String(index)}`;
  const isVi = lang === 'vi';

  switch (template) {
    case 'map':
      return {
        id,
        template: 'map',
        start: 0,
        duration: 5,
        transitionIn: index > 1 ? { type: 'fade', duration: 0.45 } : undefined,
        narration: {
          text: isVi ? 'Cảnh bản đồ mới.' : 'New map scene.',
          claims: [],
        },
        caption: isVi ? 'Cảnh bản đồ mới.' : 'New map scene.',
        data: {
          basemap: 'europe',
          projection: 'mercator',
          header: {
            text: '1241',
            sub: isVi ? 'TIÊU ĐỀ BẢN ĐỒ' : 'MAP HEADING',
          },
          regions: [],
          arrows: [],
          markers: [{ lonlat: [16.37, 48.21], label: 'Vienna', kind: 'city' }],
          actors: [],
          camera: [{ t: 0, value: { center: [16, 48.5], zoom: 1 }, ease: 'linear' }],
          isHypothetical: false,
        },
      };
    case 'split':
      return {
        id,
        template: 'split',
        start: 0,
        duration: 6,
        transitionIn: index > 1 ? { type: 'slide', duration: 0.45 } : undefined,
        narration: {
          text: isVi ? 'So sánh hai kịch bản.' : 'Compare two outcomes.',
          claims: [],
        },
        caption: isVi ? 'So sánh hai kịch bản.' : 'Compare two outcomes.',
        data: {
          banner: isVi ? 'HAI KỊCH BẢN' : 'TWO OUTCOMES',
          vsBadge: true,
          isHypothetical: true,
          top: {
            theme: 'red',
            heading: isVi ? 'PHƯƠNG ÁN A' : 'OPTION A',
            sub: isVi ? 'Lịch sử thực tế' : 'Historical outcome',
            prop: 'boulder',
            propLabel: { mode: 'text', text: 'A', format: 'plain' },
            actors: [
              {
                id: `${id}-top-a`,
                kind: 'stickman',
                pose: 'push',
                x: 70,
                y: 0,
                height: 90,
                color: '#f5f0e6',
                flip: false,
                track: [],
              },
            ],
            progress: [
              { t: 0, value: 0, ease: 'linear' },
              { t: 6, value: 1, ease: 'inOut' },
            ],
          },
          bottom: {
            theme: 'gold',
            heading: isVi ? 'PHƯƠNG ÁN B' : 'OPTION B',
            sub: isVi ? 'Giả định' : 'What if',
            prop: 'boulder',
            propLabel: { mode: 'counter', from: 0, to: 100, prefix: '+', format: 'plain' },
            actors: [
              {
                id: `${id}-bot-a`,
                kind: 'stickman',
                pose: 'push',
                x: 70,
                y: 0,
                height: 90,
                color: '#f5f0e6',
                flip: false,
                track: [],
              },
            ],
            progress: [
              { t: 0, value: 0, ease: 'linear' },
              { t: 6, value: 1, ease: 'inOut' },
            ],
          },
        },
      };
    case 'stickman':
      return {
        id,
        template: 'stickman',
        start: 0,
        duration: 4,
        transitionIn: index > 1 ? { type: 'fade', duration: 0.45 } : undefined,
        narration: {
          text: isVi ? 'Nhân vật minh họa.' : 'Character narration.',
          claims: [],
        },
        caption: isVi ? 'Nhân vật minh họa.' : 'Character narration.',
        data: {
          background: 'map',
          actors: [
            {
              id: `${id}-actor`,
              kind: 'stickman',
              pose: 'point',
              x: 240,
              y: 660,
              height: 92,
              color: '#2b1d0a',
              flip: false,
              track: [],
            },
          ],
          callouts: [
            { x: 270, y: 240, text: isVi ? 'ĐIỂM NHẤN' : 'KEY POINT', color: '#ffffff', start: 0 },
          ],
          props: [{ kind: 'flag', x: 320, y: 660, color: '#b3261e' }],
          isHypothetical: false,
        },
      };
    case 'bigtext':
      return {
        id,
        template: 'bigtext',
        start: 0,
        duration: 3,
        transitionIn: index > 1 ? { type: 'zoom', duration: 0.45 } : undefined,
        narration: {
          text: isVi ? 'Nếu lịch sử đổi hướng?' : 'What if history changed?',
          claims: [],
        },
        caption: isVi ? 'Nếu lịch sử đổi hướng?' : 'What if history changed?',
        data: {
          lines: [
            {
              text: isVi ? 'NẾU LỊCH SỬ' : 'WHAT IF',
              size: 64,
              color: '#ffc247',
              enter: 'pop',
            },
            {
              text: isVi ? 'ĐỔI HƯỚNG?' : 'HISTORY CHANGED?',
              size: 42,
              color: '#ffffff',
              enter: 'slide',
            },
          ],
          backdrop: '#140c0a',
          isHypothetical: true,
        },
      };
    case 'terra':
      return {
        id,
        template: 'terra',
        start: 0,
        duration: 6,
        transitionIn: index > 1 ? { type: 'zoom', duration: 0.75 } : undefined,
        narration: {
          text: isVi ? 'Vùng đất chiến lược trên bản đồ địa chính trị.' : 'Strategic geopolitical region.',
          claims: [],
        },
        caption: isVi ? 'Địa chính trị nổi 2.5D.' : '2.5D geopolitical map.',
        data: {
          basemap: 'europe',
          projection: 'mercator',
          terrainStyle: 'slate',
          hookLines: [
            { text: isVi ? 'ĐIỂM NÓNG ĐỊA CHÍNH TRỊ' : 'STRATEGIC CHOKEPOINT', color: '#ffffff' },
          ],
          regions: [],
          corridors: [],
          seaLabels: [{ lonlat: [34, 43.2], text: 'Black Sea' }],
          callouts: [{ lonlat: [29.05, 41.12], text: 'BOSPHORUS', variant: 'badge' }],
          counter: {
            from: 0,
            to: 783000,
            suffix: ' KM²',
            label: isVi ? 'DIỆN TÍCH KHU VỰC' : 'TOTAL AREA',
            start: 0.5,
          },
          camera: [
            { t: 0, value: { center: [31, 41], zoom: 1.25 }, ease: 'linear' },
            { t: 5.5, value: { center: [29.2, 40.9], zoom: 1.72 }, ease: 'inOutCubic' },
          ],
          isHypothetical: false,
        },
      };
    case 'diorama':
      return {
        id,
        template: 'diorama',
        start: 0,
        duration: 5,
        transitionIn: index > 1 ? { type: 'fade', duration: 0.4 } : undefined,
        narration: {
          text: isVi ? 'Câu chuyện lịch sử kể bằng bối cảnh diorama sinh động.' : 'Storytelling in a 2.5D diorama scene.',
          claims: [],
        },
        data: {
          backdrop: 'meadow',
          tacticalLines: [
            {
              points: [
                [90, 680],
                [260, 600],
                [430, 560],
              ],
              color: '#ffe042',
              start: 0.4,
              end: 2.8,
            },
          ],
          props: [{ kind: 'cloud', x: 140, y: 120, scale: 1 }],
          characters: [
            {
              id: `${id}-rooster`,
              avatar: 'rooster',
              x: 150,
              y: 740,
              scale: 1.15,
              flip: false,
              bubble: '!',
              track: [],
            },
          ],
          stamp: { text: isVi ? 'CÓ THẬT' : 'TRUE FACT', color: '#e11d38', start: 0.6 },
          punchSubtitle: {
            words: [
              { text: isVi ? 'Câu chuyện' : 'History', highlight: false },
              { text: isVi ? 'cực bất ngờ' : 'twist!', highlight: true },
            ],
          },
          isHypothetical: false,
        },
      };
  }
}

export function createBlankProject(title: string, lang: AppLang = 'vi'): Project {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    meta: {
      title,
      topic: title,
      lang,
      createdAt: now,
      updatedAt: now,
    },
    format: {
      width: 1080,
      height: 1920,
      fps: 30,
    },
    style: {
      mapSkin: 'parchment',
      fontFamily: '"Be Vietnam Pro", Impact, sans-serif',
      accentColor: '#b3261e',
    },
    scenes: [createDefaultScene('map', 1, lang)],
    audio: {
      voice: { provider: 'none', voiceId: '' },
    },
    subtitles: {
      mode: 'sentence',
      style: {
        fontSize: 21,
        bgColor: 'rgba(0,0,0,0.72)',
        textColor: '#ffffff',
      },
    },
    disclosures: {
      whatIfLabel: true,
      aiIllustrationNote: true,
    },
  };
}

export function serializeHmproj(project: Project): string {
  const normalized: Project = {
    ...project,
    scenes: computeSceneStarts(project.scenes),
  };
  return JSON.stringify(normalized, null, 2);
}

function extractHeadline(scene: Scene, index: number): string {
  switch (scene.template) {
    case 'map':
      return scene.data.header.text || scene.caption || `#${String(index)}`;
    case 'terra':
      return scene.data.hookLines[0]?.text || scene.caption || `#${String(index)}`;
    case 'bigtext':
      return scene.data.lines[0]?.text || scene.caption || `#${String(index)}`;
    case 'split':
      return scene.data.banner || scene.data.top.heading || scene.caption || `#${String(index)}`;
    case 'stickman':
      return scene.data.callouts[0]?.text || scene.caption || `#${String(index)}`;
    case 'diorama':
      return (
        scene.data.punchSubtitle?.words.map((w) => w.text).join(' ') ||
        scene.caption ||
        `#${String(index)}`
      );
  }
}

function extractSubheadline(scene: Scene): string {
  switch (scene.template) {
    case 'map':
      return scene.data.header.sub || scene.caption || '';
    case 'terra':
      return scene.data.hookLines[1]?.text || scene.caption || '';
    case 'bigtext':
      return scene.data.lines[1]?.text || scene.caption || '';
    case 'split':
      return scene.data.top.sub || scene.caption || '';
    default:
      return scene.caption ?? '';
  }
}

function extractFocusNumber(scene: Scene): { value: number; suffix: string; label?: string } | null {
  const year = scene.narration.claims.find((c) => typeof c.year === 'number')?.year;
  if (typeof year === 'number') {
    return {
      value: Math.abs(year),
      suffix: year < 0 ? ' TCN' : '',
      label: scene.caption ?? undefined,
    };
  }
  const match = /\b(\d{3,4})\b/.exec(`${scene.caption ?? ''} ${scene.narration.text}`);
  if (match?.[1]) {
    return { value: Number(match[1]), suffix: '', label: scene.caption ?? undefined };
  }
  return null;
}

function inferVietnamScope(text: string, index: number): VietnamPresetScope {
  const lower = text.toLowerCase();
  if (lower.includes('văn lang') || lower.includes('âu lạc') || lower.includes('thăng long') || lower.includes('hà nội') || lower.includes('bạch đằng')) {
    return index === 1 ? 'full' : 'north';
  }
  if (lower.includes('huế') || lower.includes('thuận hóa') || lower.includes('đà nẵng')) {
    return 'central';
  }
  if (lower.includes('sài gòn') || lower.includes('gia định') || lower.includes('nam bộ')) {
    return 'south';
  }
  const cycle: readonly VietnamPresetScope[] = ['full', 'north', 'central', 'full', 'south'];
  return cycle[(index - 1) % cycle.length] ?? 'full';
}

function inferGeoContext(scene: Scene, index: number): {
  basemap: 'europe' | 'eurasia' | 'world' | { bbox: [number, number, number, number] };
  center: [number, number];
  isVietnam: boolean;
  markers: Array<{ lonlat: [number, number]; label: string; kind: 'city' | 'battle' | 'capital' | 'port' }>;
} {
  const haystack = `${scene.caption ?? ''} ${scene.narration.text}`.toLowerCase();
  const textLooksVietnam =
    haystack.includes('việt') ||
    haystack.includes('văn lang') ||
    haystack.includes('âu lạc') ||
    haystack.includes('đại việt') ||
    haystack.includes('đại cồ việt') ||
    haystack.includes('thăng long') ||
    haystack.includes('giao chỉ') ||
    haystack.includes('an nam') ||
    haystack.includes('bạch đằng') ||
    haystack.includes('nước ta');

  if (scene.template === 'map' || scene.template === 'terra') {
    const camCenter = scene.data.camera[0]?.value.center;
    const markers =
      scene.template === 'map'
        ? scene.data.markers
        : scene.data.callouts.map((c) => ({
            lonlat: c.lonlat,
            label: c.text,
            kind: 'city' as const,
          }));
    const firstPt = markers[0]?.lonlat;
    const isVnBbox =
      typeof scene.data.basemap === 'object' &&
      scene.data.basemap.bbox[0] >= 95 &&
      scene.data.basemap.bbox[2] <= 116;
    return {
      basemap: scene.data.basemap,
      center: camCenter ?? firstPt ?? [106.2, 16.5],
      isVietnam: textLooksVietnam || isVnBbox,
      markers,
    };
  }

  if (textLooksVietnam) {
    const centers: readonly [number, number][] = [
      [106.2, 16.5],
      [105.85, 20.9],
      [107.2, 17.0],
      [106.4, 15.8],
      [106.7, 11.2],
    ];
    const pickedCenter = centers[(index - 1) % centers.length] ?? [106.2, 16.5];
    return {
      basemap: { bbox: [100, 8, 112, 24] },
      center: pickedCenter,
      isVietnam: true,
      markers: [
        { lonlat: [105.85, 21.03], label: 'Thăng Long', kind: 'capital' },
        { lonlat: [107.59, 16.46], label: 'Huế', kind: 'city' },
      ],
    };
  }

  return {
    basemap: 'eurasia',
    center: [30 + ((index * 12) % 60), 38],
    isVietnam: false,
    markers: [],
  };
}

/**
 * Converts an existing scene to a different template while preserving narration, caption,
 * headline text, geographic context, regions, markers, arrows, and animations.
 */
export function convertSceneTemplate(
  existing: Scene,
  targetTemplate: Scene['template'],
  index: number,
  lang: AppLang = 'vi',
): Scene {
  if (existing.template === targetTemplate) return existing;

  const base = createDefaultScene(targetTemplate, index, lang);
  const headline = extractHeadline(existing, index);
  const sub = extractSubheadline(existing);
  const geo = inferGeoContext(existing, index);
  const focusNum = extractFocusNumber(existing);
  const dur = Math.max(1, existing.duration);
  const isMapTarget = targetTemplate === 'terra' || targetTemplate === 'map';
  const transitionIn =
    index > 1 && isMapTarget
      ? { type: 'zoom' as const, duration: 0.75 }
      : (existing.transitionIn ?? (index > 1 ? { type: 'zoom' as const, duration: 0.65 } : undefined));

  const existingRegions =
    existing.template === 'map' || existing.template === 'terra' ? existing.data.regions : [];
  const existingArrows =
    existing.template === 'map'
      ? existing.data.arrows
      : existing.template === 'terra'
        ? existing.data.corridors
        : [];
  const existingCamera =
    existing.template === 'map' || existing.template === 'terra' ? existing.data.camera : [];

  const isNarrowBbox = typeof geo.basemap === 'object';
  const zoomBase = isNarrowBbox ? 2.45 : 1.2;
  const isPullOutScene = index % 4 === 0;
  const startZoom = isPullOutScene ? zoomBase * 1.58 : zoomBase + ((index - 1) % 3) * (isNarrowBbox ? 0.35 : 0.12);
  const endZoom = isPullOutScene ? zoomBase * 1.05 : startZoom * 1.42;

  const animatedCamera =
    existingCamera.length >= 2 && existingCamera[0]?.value.zoom && existingCamera[0].value.zoom >= (isNarrowBbox ? 2 : 1)
      ? existingCamera
      : [
          { t: 0, value: { center: geo.center, zoom: Number(startZoom.toFixed(2)) }, ease: 'linear' as const },
          {
            t: Math.max(1, Number((dur - 0.25).toFixed(2))),
            value: {
              center: [
                geo.center[0] + (index % 2 === 0 ? 0.55 : -0.45),
                geo.center[1] + (index % 3 === 0 ? 0.45 : -0.35),
              ] as [number, number],
              zoom: Number(endZoom.toFixed(2)),
            },
            ease: 'inOutCubic' as const,
          },
        ];

  let nextData: Scene['data'] = base.data;
  const terrains = ['slate', 'olive', 'desert'] as const;
  const backdrops = ['meadow', 'twilight', 'blueprint_grid'] as const;

  if (targetTemplate === 'terra') {
    const hookLines: Array<{ text: string; color: string }> = [
      { text: headline.slice(0, 34), color: '#ffffff' },
    ];
    if (sub && sub !== headline) {
      hookLines.push({ text: sub.slice(0, 34), color: '#ffe600' });
    }

    const regionColors = [
      'rgba(235, 42, 36, 0.74)',
      'rgba(68, 227, 201, 0.62)',
      'rgba(214, 166, 48, 0.72)',
      'rgba(142, 198, 103, 0.68)',
    ];
    const autoRegions =
      existingRegions.length > 0
        ? existingRegions.map((r, rIdx) => ({
            ...r,
            hatched: rIdx % 2 === 0,
            glow: rIdx === 0,
          }))
        : geo.isVietnam
          ? [
              {
                id: `${existing.id}-vn-region`,
                label: headline.slice(0, 22),
                geometry: getVietnamPresetPolygon(
                  inferVietnamScope(`${headline} ${existing.narration.text}`, index),
                ),
                fill: regionColors[(index - 1) % regionColors.length] ?? 'rgba(235, 42, 36, 0.74)',
                stroke: '#111111',
                hatched: index % 2 === 1,
                glow: true,
                reveal: { mode: 'fade' as const, from: 'east' as const, start: 0.05, end: 0.9 },
              },
            ]
          : [];

    nextData = {
      basemap: geo.basemap,
      projection: 'mercator',
      terrainStyle: terrains[(index - 1) % terrains.length] ?? 'slate',
      hookLines,
      regions: autoRegions,
      corridors: existingArrows.map((a) => ({
        path: a.path,
        start: a.start,
        end: a.end,
        color: a.color || '#ffe600',
      })),
      seaLabels: [],
      callouts: geo.markers.slice(0, 4).map((m, mIdx) => ({
        lonlat: m.lonlat,
        text: m.label,
        variant: mIdx === 0 ? ('badge' as const) : ('pill' as const),
      })),
      ...(focusNum
        ? {
            counter: {
              from: 0,
              to: focusNum.value,
              suffix: focusNum.suffix,
              label: (focusNum.label ?? '').slice(0, 36),
              start: 0.4,
            },
          }
        : {}),
      camera: animatedCamera,
      isHypothetical: existing.data.isHypothetical,
    };
  } else if (targetTemplate === 'map') {
    nextData = {
      basemap: geo.basemap,
      projection: 'mercator',
      header: {
        text: headline.slice(0, 26),
        sub: sub.slice(0, 34),
      },
      regions: existingRegions,
      arrows: existingArrows.map((a) => ({
        path: a.path,
        start: a.start,
        end: a.end,
        color: a.color || '#b3261e',
      })),
      markers: geo.markers,
      actors: 'actors' in existing.data ? existing.data.actors : [],
      camera: animatedCamera,
      isHypothetical: existing.data.isHypothetical,
    };
  } else if (targetTemplate === 'diorama') {
    const words = (existing.caption || headline)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 8)
      .map((word, wi) => ({ text: word, highlight: wi % 2 === 1 }));
    nextData = {
      backdrop: backdrops[(index - 1) % backdrops.length] ?? 'meadow',
      tacticalLines: [
        {
          points: [
            [85, 680],
            [250, 595],
            [435, 540],
          ],
          color: '#ffe042',
          start: 0.3,
          end: Math.min(dur, 2.8),
        },
      ],
      props: [
        { kind: 'cloud', x: 130, y: 120, scale: 1 },
        { kind: index % 2 === 0 ? 'fort' : 'mountain', x: 400, y: 550, scale: 1, label: headline.slice(0, 18) },
      ],
      characters: [
        {
          id: `${existing.id}-rooster`,
          avatar: 'rooster',
          x: 150,
          y: 740,
          scale: 1.15,
          flip: false,
          bubble: '!',
          track: [],
        },
      ],
      stamp: {
        text: existing.data.isHypothetical ? 'GIẢ ĐỊNH' : focusNum ? String(focusNum.value) : 'CÓ THẬT',
        color: '#e11d38',
        start: 0.5,
      },
      punchSubtitle: { words },
      isHypothetical: existing.data.isHypothetical,
    };
  } else if (targetTemplate === 'bigtext') {
    nextData = {
      lines: [
        { text: headline.slice(0, 30), size: 58, color: '#ffc247', enter: 'pop' },
        ...(sub ? [{ text: sub.slice(0, 38), size: 36, color: '#ffffff', enter: 'slide' as const }] : []),
      ],
      backdrop: '#140c0a',
      isHypothetical: existing.data.isHypothetical,
    };
  } else if (targetTemplate === 'stickman' && base.template === 'stickman') {
    nextData = {
      ...base.data,
      callouts: [{ x: 270, y: 240, text: headline.slice(0, 26), color: '#ffffff', start: 0 }],
      isHypothetical: existing.data.isHypothetical,
    };
  } else if (targetTemplate === 'split' && base.template === 'split') {
    nextData = {
      ...base.data,
      banner: headline.slice(0, 28),
      isHypothetical: existing.data.isHypothetical,
    };
  }

  return {
    ...base,
    id: existing.id,
    start: existing.start,
    duration: dur,
    narration: existing.narration,
    caption: existing.caption,
    transitionIn,
    data: nextData,
  } as Scene;
}

export function parseHmproj(rawJson: string): Project {
  const raw: unknown = JSON.parse(rawJson);
  const parsed = ProjectSchema.parse(raw);
  return {
    ...parsed,
    scenes: computeSceneStarts(parsed.scenes),
  };
}
