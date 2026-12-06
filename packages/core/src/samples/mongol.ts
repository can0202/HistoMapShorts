import type { Project } from '../schema.js';

/**
 * Sample 20s Mongol invasion "what-if" project matching reference/player.html & reference/scenes.json.
 */
export const MONGOL_SAMPLE_PROJECT: Project = {
  schemaVersion: 1,
  meta: {
    title: 'Mông Cổ ở lại hay rút quân?',
    topic: 'Nếu Mông Cổ không rút quân khỏi châu Âu năm 1241',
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
    mapSkin: 'parchment',
    fontFamily: '"Be Vietnam Pro", Impact, sans-serif',
    accentColor: '#b3261e',
  },
  scenes: [
    {
      id: 'scene-1-invasion',
      template: 'map',
      start: 0,
      duration: 6,
      narration: {
        text: 'Năm 1241, kỵ binh Mông Cổ đã tiến sâu vào trung tâm châu Âu.',
        claims: [
          {
            text: 'Năm 1241, quân Mông Cổ tiến vào Ba Lan và Hungary (trận Legnica và Mohi).',
            year: 1241,
            sources: [
              {
                title: 'Encyclopaedia Britannica — Mongol invasion of Europe',
                url: 'https://www.britannica.com/event/Mongol-empire',
              },
            ],
            confidence: 'high',
            verifiedByUser: true,
          },
        ],
      },
      caption: '1241: kỵ binh Mông Cổ tiến sâu vào châu Âu.',
      data: {
        basemap: 'europe',
        projection: 'mercator',
        header: {
          text: '1241',
          sub: 'MÔNG CỔ TIẾN VÀO CHÂU ÂU',
        },
        regions: [
          {
            id: 'mongol-advance-1241',
            label: 'Mông Cổ (1241)',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [16, 44],
                  [32, 44],
                  [32, 54],
                  [16, 54],
                  [16, 44],
                ],
              ],
            },
            fill: 'rgba(190, 30, 25, 0.62)',
            stroke: '#7a0f0f',
            reveal: {
              mode: 'sweep',
              from: 'east',
              start: 0,
              end: 5,
            },
          },
        ],
        arrows: [
          {
            path: [
              [28, 51],
              [17, 51],
            ],
            start: 0,
            end: 1.2,
            color: '#8f1010',
          },
          {
            path: [
              [27, 48],
              [19, 47.5],
            ],
            start: 0,
            end: 1.2,
            color: '#8f1010',
          },
          {
            path: [
              [25, 45],
              [16, 45],
            ],
            start: 0,
            end: 1.2,
            color: '#8f1010',
          },
        ],
        markers: [
          { lonlat: [16.16, 51.21], label: 'Legnica', kind: 'battle' },
          { lonlat: [20.93, 47.98], label: 'Mohi', kind: 'battle' },
          { lonlat: [16.37, 48.21], label: 'Vienna', kind: 'city' },
          { lonlat: [14.46, 45.33], label: 'Adriatic', kind: 'port' },
        ],
        actors: [
          {
            id: 'marcher-1',
            kind: 'cavalry',
            pose: 'gallop',
            x: 420,
            y: 495,
            height: 82,
            color: '#2b1d0a',
            flip: true,
            track: [
              { t: 0, value: { x: 430, y: 495, pose: 'gallop', flip: true }, ease: 'linear' },
              { t: 5.5, value: { x: 280, y: 495, pose: 'gallop', flip: true }, ease: 'inOut' },
            ],
          },
        ],
        camera: [{ t: 0, value: { center: [16, 48.5], zoom: 1 }, ease: 'linear' }],
        isHypothetical: false,
      },
    },
    {
      id: 'scene-2-split',
      template: 'split',
      start: 6,
      duration: 7,
      transitionIn: { type: 'slide', duration: 0.45 },
      narration: {
        text: 'Đại hãn Ogedei qua đời, họ rút quân. Nhưng nếu họ ở lại thì sao?',
        claims: [
          {
            text: 'Đại hãn Ögedei qua đời cuối năm 1241, quân Mông Cổ rút khỏi Trung Âu năm 1242.',
            year: 1241,
            sources: [
              {
                title: 'Encyclopaedia Britannica — Ögedei',
                url: 'https://www.britannica.com/biography/Ogedei',
              },
            ],
            confidence: 'high',
            verifiedByUser: true,
          },
        ],
      },
      caption: 'Đại hãn qua đời, họ rút quân. Nhưng nếu ở lại?',
      data: {
        banner: 'CÙNG MỘT ĐẾ CHẾ. HAI KẾT CỤC.',
        vsBadge: true,
        isHypothetical: true,
        top: {
          theme: 'red',
          heading: 'RÚT QUÂN',
          sub: '1242 · châu Âu thoát nạn',
          prop: 'boulder',
          propLabel: {
            mode: 'text',
            text: '−1 ĐẠI HÃN',
            format: 'plain',
          },
          actors: [
            {
              id: 'top-pusher',
              kind: 'stickman',
              pose: 'push',
              x: 70,
              y: 0,
              height: 92,
              color: '#f5f0e6',
              flip: false,
              track: [],
            },
          ],
          progress: [
            { t: 0, value: 0, ease: 'linear' },
            { t: 7, value: 1, ease: 'inOut' },
          ],
        },
        bottom: {
          theme: 'gold',
          heading: 'Ở LẠI',
          sub: 'giả định · bản đồ bị vẽ lại',
          prop: 'boulder',
          propLabel: {
            mode: 'counter',
            from: 0,
            to: 30000,
            prefix: '+',
            format: 'dot',
          },
          actors: [
            {
              id: 'bot-pusher-1',
              kind: 'stickman',
              pose: 'push',
              x: 70,
              y: 0,
              height: 92,
              color: '#f5f0e6',
              flip: false,
              track: [],
            },
            {
              id: 'bot-pusher-2',
              kind: 'stickman',
              pose: 'push',
              x: 28,
              y: 0,
              height: 86,
              color: '#c9c2b4',
              flip: false,
              track: [],
            },
          ],
          progress: [
            { t: 0, value: 0, ease: 'linear' },
            { t: 7, value: 1, ease: 'inOut' },
          ],
        },
      },
    },
    {
      id: 'scene-3-whatif-map',
      template: 'map',
      start: 13,
      duration: 7,
      transitionIn: { type: 'zoom', duration: 0.5 },
      narration: {
        text: 'Giả định: Hungary sụp đổ, và bản đồ châu Âu bị vẽ lại hoàn toàn.',
        claims: [],
      },
      caption: 'Giả định: bản đồ châu Âu bị vẽ lại.',
      data: {
        basemap: 'europe',
        projection: 'mercator',
        header: {
          text: 'NẾU Ở LẠI',
          sub: 'châu Âu sẽ ra sao?',
        },
        regions: [
          {
            id: 'mongol-hypothetical-west',
            label: 'Mông Cổ (Giả định)',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [5, 43],
                  [32, 43],
                  [32, 55],
                  [5, 55],
                  [5, 43],
                ],
              ],
            },
            fill: 'rgba(190, 30, 25, 0.62)',
            stroke: '#7a0f0f',
            reveal: {
              mode: 'sweep',
              from: 'east',
              start: 0,
              end: 5.5,
            },
          },
        ],
        arrows: [
          {
            path: [
              [22, 51],
              [9, 51],
            ],
            start: 0,
            end: 1.2,
            color: '#8f1010',
          },
          {
            path: [
              [21, 48],
              [8, 48],
            ],
            start: 0,
            end: 1.2,
            color: '#8f1010',
          },
          {
            path: [
              [20, 45],
              [7, 45],
            ],
            start: 0,
            end: 1.2,
            color: '#8f1010',
          },
        ],
        markers: [
          { lonlat: [16.16, 51.21], label: 'Legnica', kind: 'battle' },
          { lonlat: [20.93, 47.98], label: 'Mohi', kind: 'battle' },
          { lonlat: [16.37, 48.21], label: 'Vienna', kind: 'city' },
          { lonlat: [14.46, 45.33], label: 'Adriatic', kind: 'port' },
        ],
        actors: [
          {
            id: 'marcher-2',
            kind: 'cavalry',
            pose: 'gallop',
            x: 260,
            y: 495,
            height: 82,
            color: '#2b1d0a',
            flip: true,
            track: [
              { t: 0, value: { x: 280, y: 495, pose: 'gallop', flip: true }, ease: 'linear' },
              { t: 5.5, value: { x: 110, y: 495, pose: 'gallop', flip: true }, ease: 'inOut' },
            ],
          },
        ],
        camera: [{ t: 0, value: { center: [16, 48.5], zoom: 1 }, ease: 'linear' }],
        stamp: {
          text: 'GIẢ ĐỊNH',
          delay: 1.5,
        },
        isHypothetical: true,
      },
    },
  ],
  audio: {
    voice: {
      provider: 'none',
      voiceId: '',
    },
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
