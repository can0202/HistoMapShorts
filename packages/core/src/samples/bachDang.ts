import type { Project } from '../schema.js';

/**
 * Second built-in sample project: Battle of Bach Dang (938) using bigtext, stickman, and map templates.
 */
export const BACH_DANG_SAMPLE_PROJECT: Project = {
  schemaVersion: 1,
  meta: {
    title: 'Trận Bạch Đằng 938',
    topic: 'Ngô Quyền đánh tan quân Nam Hán trên sông Bạch Đằng năm 938',
    lang: 'vi',
    createdAt: '2026-12-05T00:00:00.000Z',
    updatedAt: '2026-12-05T00:00:00.000Z',
  },
  format: {
    width: 1080,
    height: 1920,
    fps: 30,
  },
  style: {
    mapSkin: 'blueprint',
    fontFamily: '"Be Vietnam Pro", Impact, sans-serif',
    accentColor: '#b3261e',
  },
  scenes: [
    {
      id: 'bd-hook',
      template: 'bigtext',
      start: 0,
      duration: 4,
      narration: {
        text: 'Năm 938, một bãi cọc gỗ đã chấm dứt hơn 1.000 năm Bắc thuộc.',
        claims: [
          {
            text: 'Năm 938, Ngô Quyền đánh bại quân Nam Hán trên sông Bạch Đằng.',
            year: 938,
            sources: [
              {
                title: 'Đại Việt sử ký toàn thư',
                url: 'https://vi.wikipedia.org/wiki/Tr%E1%BA%ADn_B%E1%BA%A1ch_%C4%90%E1%BA%B1ng_(938)',
              },
            ],
            confidence: 'high',
            verifiedByUser: true,
          },
        ],
      },
      caption: '938: Bãi cọc chấm dứt 1.000 năm Bắc thuộc.',
      data: {
        lines: [
          { text: 'NĂM 938', size: 78, color: '#ffc247', enter: 'pop' },
          { text: 'BÃI CỌC BẠCH ĐẰNG', size: 42, color: '#ffffff', enter: 'slide' },
        ],
        backdrop: '#0b1d3a',
        isHypothetical: false,
      },
    },
    {
      id: 'bd-strategy',
      template: 'stickman',
      start: 4,
      duration: 6,
      transitionIn: { type: 'fade', duration: 0.45 },
      narration: {
        text: 'Ngô Quyền lợi dụng thủy triều lên xuống để nhử chiến thuyền địch vào bẫy.',
        claims: [],
      },
      caption: 'Lợi dụng thủy triều nhử chiến thuyền vào bãi cọc.',
      data: {
        background: 'ref',
        actors: [
          {
            id: 'ngo-quyen',
            kind: 'stickman',
            pose: 'point',
            x: 200,
            y: 660,
            height: 96,
            color: '#f5f0e6',
            flip: false,
            track: [],
          },
        ],
        callouts: [{ x: 270, y: 230, text: 'THỦY TRIỀU RÚT', color: '#ffc247', start: 0.4 }],
        props: [{ kind: 'flag', x: 320, y: 660, color: '#b3261e', label: 'Đại Việt' }],
        isHypothetical: false,
      },
    },
    {
      id: 'bd-victory',
      template: 'bigtext',
      start: 10,
      duration: 4,
      transitionIn: { type: 'zoom', duration: 0.45 },
      narration: {
        text: 'Chiến thắng mở ra kỷ nguyên độc lập tự chủ lâu dài cho dân tộc Việt.',
        claims: [],
      },
      caption: 'Mở ra kỷ nguyên độc lập tự chủ lâu dài.',
      data: {
        lines: [
          { text: 'ĐỘC LẬP', size: 76, color: '#ffffff', enter: 'pop' },
          { text: 'TỰ CHỦ', size: 64, color: '#ffc247', enter: 'type' },
        ],
        backdrop: '#140c0a',
        isHypothetical: false,
      },
    },
  ],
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
