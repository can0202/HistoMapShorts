import type { Project } from '../schema.js';

/**
 * Sample 1 — Terra & Time style: Strategic geography & historical geopolitics.
 */
export const TERRA_SAMPLE_PROJECT: Project = {
  schemaVersion: 1,
  meta: {
    title: 'Bí mật eo biển Bosphorus (Terra & Time)',
    topic: 'Vì sao eo biển Bosphorus quyết định vận mệnh cả Biển Đen và Địa Trung Hải',
    lang: 'vi',
    createdAt: '2026-12-05T00:00:00.000Z',
    updatedAt: '2026-12-05T00:00:00.000Z',
  },
  format: { width: 1080, height: 1920, fps: 30 },
  style: {
    mapSkin: 'dark',
    fontFamily: '"Be Vietnam Pro", Impact, sans-serif',
    accentColor: '#eb2a24',
  },
  scenes: [
    {
      id: 'terra-hook-1',
      template: 'terra',
      start: 0,
      duration: 6,
      narration: {
        text: 'Chỉ rộng chưa đầy một cây số, nhưng eo biển Bosphorus kiểm soát toàn bộ tuyến hàng hải Biển Đen.',
        claims: [
          {
            text: 'Eo biển Bosphorus nối Biển Đen với Biển Marmara, chiều rộng hẹp nhất khoảng 700 mét.',
            sources: [
              {
                title: 'Encyclopaedia Britannica — Bosporus',
                url: 'https://www.britannica.com/place/Bosporus',
              },
            ],
            confidence: 'high',
            verifiedByUser: true,
          },
        ],
      },
      caption: 'Eo biển nhỏ kiểm soát cả Biển Đen.',
      data: {
        basemap: 'europe',
        projection: 'mercator',
        terrainStyle: 'slate',
        hookLines: [
          { text: 'MỘT EO BIỂN NHỎ', color: '#ffffff' },
          { text: 'KHÓA CẢ BIỂN ĐEN', color: '#ffe600' },
        ],
        regions: [
          {
            id: 'anatolia-core',
            label: 'THỔ NHĨ KỲ',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [26, 36.5],
                  [44, 36.5],
                  [44, 41.8],
                  [26, 41.8],
                  [26, 36.5],
                ],
              ],
            },
            fill: 'rgba(235, 42, 36, 0.72)',
            stroke: '#111111',
            hatched: true,
            glow: true,
            reveal: { mode: 'fade', from: 'east', start: 0, end: 1.2 },
          },
          {
            id: 'balkans-north',
            label: 'BALKAN',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [20, 41.5],
                  [28.5, 41.5],
                  [28.5, 45.5],
                  [20, 45.5],
                  [20, 41.5],
                ],
              ],
            },
            fill: 'rgba(68, 227, 201, 0.52)',
            stroke: '#111111',
            hatched: false,
            glow: false,
            reveal: { mode: 'fade', from: 'west', start: 0.4, end: 1.4 },
          },
        ],
        corridors: [
          {
            path: [
              [34, 43.5],
              [29.05, 41.15],
              [26, 39.8],
              [23, 36.5],
            ],
            start: 0.8,
            end: 4.5,
            color: '#ffe600',
            label: 'Tuyến Bosphorus',
          },
        ],
        seaLabels: [
          { lonlat: [34, 43.2], text: 'Black Sea' },
          { lonlat: [24.5, 38.2], text: 'Aegean Sea' },
        ],
        callouts: [
          { lonlat: [29.05, 41.12], text: 'BOSPHORUS', variant: 'badge' },
          { lonlat: [28.97, 41.01], text: 'Istanbul', variant: 'pill' },
        ],
        counter: {
          from: 0,
          to: 783000,
          suffix: ' KM²',
          label: 'VÙNG ĐỊA CHÍNH TRỊ CỬA NGÕ Á - ÂU',
          start: 0.6,
        },
        camera: [
          { t: 0, value: { center: [31, 41], zoom: 1.15 }, ease: 'linear' },
          { t: 5.5, value: { center: [29.2, 40.9], zoom: 1.65 }, ease: 'inOut' },
        ],
        isHypothetical: false,
      },
    },
    {
      id: 'terra-whatif-2',
      template: 'terra',
      start: 6,
      duration: 6,
      transitionIn: { type: 'zoom', duration: 0.45 },
      narration: {
        text: 'Giả định: nếu eo biển này bị phong tỏa hoàn toàn, thương mại Biển Đen sẽ tê liệt ngay lập tức.',
        claims: [],
      },
      caption: 'Giả định: Phong tỏa Bosphorus làm tê liệt Biển Đen.',
      data: {
        basemap: 'europe',
        projection: 'mercator',
        terrainStyle: 'olive',
        hookLines: [
          { text: 'NẾU BỊ PHONG TỎA?', color: '#ffe600' },
          { text: 'TOÀN TUYẾN ĐÓNG BĂNG', color: '#ff4d3d' },
        ],
        regions: [
          {
            id: 'chokepoint-block',
            label: 'KHU VỰC PHONG TỎA',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [25, 39],
                  [33, 39],
                  [33, 44],
                  [25, 44],
                  [25, 39],
                ],
              ],
            },
            fill: 'rgba(235, 42, 36, 0.78)',
            stroke: '#111111',
            hatched: true,
            glow: true,
            reveal: { mode: 'sweep', from: 'south', start: 0, end: 2.2 },
          },
        ],
        corridors: [
          {
            path: [
              [31, 44.5],
              [29.1, 41.2],
            ],
            start: 0.5,
            end: 3.0,
            color: '#35d1e6',
          },
        ],
        seaLabels: [{ lonlat: [34, 43.2], text: 'Black Sea' }],
        callouts: [{ lonlat: [29.05, 41.12], text: 'CHỐT CHẶN', variant: 'badge' }],
        counter: {
          from: 0,
          to: 48000,
          suffix: ' TÀU/NĂM',
          label: 'LƯU LƯỢNG QUA EO BIỂN',
          start: 0.5,
        },
        camera: [{ t: 0, value: { center: [29.5, 41.3], zoom: 1.5 }, ease: 'linear' }],
        isHypothetical: true,
      },
    },
  ],
  audio: { voice: { provider: 'none', voiceId: '' } },
  subtitles: {
    mode: 'sentence',
    style: { fontSize: 21, bgColor: 'rgba(0,0,0,0.72)', textColor: '#ffffff' },
  },
  disclosures: { whatIfLabel: true, aiIllustrationNote: true },
};

/**
 * Sample 2 — Nguyễn Văn Kê style: Pastel diorama, rooster mascot, chibi soldiers, tactical yellow line & punch subtitles.
 */
export const DIORAMA_SAMPLE_PROJECT: Project = {
  schemaVersion: 1,
  meta: {
    title: 'Mẹo bò lửa của Hannibal (Nguyễn Văn Kê)',
    topic: 'Cách Hannibal dùng đàn bò cột đuốc thoát khỏi vòng vây quân La Mã',
    lang: 'vi',
    createdAt: '2026-12-05T00:00:00.000Z',
    updatedAt: '2026-12-05T00:00:00.000Z',
  },
  format: { width: 1080, height: 1920, fps: 30 },
  style: {
    mapSkin: 'parchment',
    fontFamily: '"Be Vietnam Pro", Impact, sans-serif',
    accentColor: '#ffe042',
  },
  scenes: [
    {
      id: 'nvk-scene-1',
      template: 'diorama',
      start: 0,
      duration: 6,
      narration: {
        text: 'Quân La Mã đã chặn hết lối ra khỏi hẻm núi, tưởng như Hannibal không còn đường thoát.',
        claims: [
          {
            text: 'Năm 217 TCN tại Ager Falernus, Hannibal dùng đàn bò buộc bó củi cháy để đánh lạc hướng quân La Mã.',
            year: -217,
            sources: [
              {
                title: 'Encyclopaedia Britannica — Battle of Ager Falernus',
                url: 'https://www.britannica.com/biography/Hannibal-Carthaginian-general',
              },
            ],
            confidence: 'high',
            verifiedByUser: true,
          },
        ],
      },
      data: {
        backdrop: 'twilight',
        tacticalLines: [
          {
            points: [
              [80, 680],
              [200, 620],
              [340, 560],
              [460, 520],
            ],
            color: '#ffe042',
            start: 0.5,
            end: 3.5,
          },
        ],
        props: [
          { kind: 'cloud', x: 130, y: 120, scale: 1.1 },
          { kind: 'cloud', x: 400, y: 160, scale: 0.9 },
          { kind: 'fort', x: 430, y: 530, scale: 1, label: 'Đồn La Mã' },
          { kind: 'tent', x: 110, y: 690, scale: 1.1, label: 'Trại Carthage' },
        ],
        characters: [
          {
            id: 'nvk-rooster',
            avatar: 'rooster',
            x: 135,
            y: 745,
            scale: 1.15,
            flip: false,
            bubble: '!',
            label: 'Nguyễn Văn Kê',
            track: [],
          },
          {
            id: 'roman-guard',
            avatar: 'chibi_soldier',
            x: 385,
            y: 675,
            scale: 1.05,
            flip: true,
            bubble: '?',
            label: 'Lính La Mã',
            track: [],
          },
        ],
        stamp: { text: 'CÓ THẬT', color: '#e11d38', start: 0.7 },
        punchSubtitle: {
          words: [
            { text: 'Quân La Mã', highlight: false },
            { text: 'đã chặn hết', highlight: true },
            { text: 'lối ra', highlight: false },
          ],
        },
        isHypothetical: false,
      },
    },
    {
      id: 'nvk-scene-2',
      template: 'diorama',
      start: 6,
      duration: 5,
      transitionIn: { type: 'fade', duration: 0.4 },
      narration: {
        text: 'Chỉ một mẹo nhỏ ban đêm đã khiến toàn bộ quân địch bỏ vị trí chốt chặn.',
        claims: [],
      },
      data: {
        backdrop: 'blueprint_grid',
        tacticalLines: [
          {
            points: [
              [90, 580],
              [270, 500],
              [440, 460],
            ],
            color: '#ffe042',
            start: 0.2,
            end: 2.0,
          },
        ],
        props: [{ kind: 'tree', x: 430, y: 650, scale: 1.2 }],
        characters: [
          {
            id: 'nvk-scholar',
            avatar: 'chibi_scholar',
            x: 165,
            y: 685,
            scale: 1.2,
            flip: false,
            bubble: '!',
            track: [],
          },
          {
            id: 'nvk-rooster-2',
            avatar: 'rooster',
            x: 360,
            y: 695,
            scale: 1.1,
            flip: true,
            bubble: 'none',
            track: [],
          },
        ],
        rewardPill: { text: '+1000 IQ CHIẾN THUẬT', start: 0.5 },
        punchSubtitle: {
          words: [
            { text: 'Đánh lạc hướng', highlight: true },
            { text: 'thoát vòng vây', highlight: false },
          ],
        },
        isHypothetical: false,
      },
    },
  ],
  audio: { voice: { provider: 'none', voiceId: '' } },
  subtitles: {
    mode: 'sentence',
    style: { fontSize: 21, bgColor: 'rgba(0,0,0,0.72)', textColor: '#ffffff' },
  },
  disclosures: { whatIfLabel: true, aiIllustrationNote: true },
};
