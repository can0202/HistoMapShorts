import {
  ProjectSchema,
  computeSceneStarts,
  type AppLang,
  type Project,
  type Scene,
} from '@histomap/core';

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

export function parseHmproj(rawJson: string): Project {
  const raw: unknown = JSON.parse(rawJson);
  const parsed = ProjectSchema.parse(raw);
  return {
    ...parsed,
    scenes: computeSceneStarts(parsed.scenes),
  };
}
