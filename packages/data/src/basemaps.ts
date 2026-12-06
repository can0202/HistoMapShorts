export interface BasemapPolygonGeometry {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface BasemapFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    id: string;
    properties: { name: string };
    geometry: BasemapPolygonGeometry;
  }>;
}

/**
 * Simplified Natural Earth-derived landmass polygons for Europe & Western Eurasia.
 * Public domain geometry simplified for fast Canvas2D rendering in 540x960.
 */
export const EUROPE_MINIMAL_GEOJSON: BasemapFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 'europe-mainland',
      properties: { name: 'Continental Europe & Western Steppe' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-9.5, 36.5],
            [-9.2, 43.0],
            [-2.0, 43.5],
            [-4.8, 48.3],
            [1.8, 51.0],
            [4.5, 52.5],
            [8.5, 54.0],
            [8.2, 57.1],
            [10.6, 57.7],
            [12.5, 55.7],
            [14.2, 54.0],
            [19.0, 54.5],
            [21.0, 56.0],
            [24.0, 57.0],
            [24.7, 59.4],
            [30.0, 60.0],
            [28.0, 65.5],
            [20.0, 69.5],
            [28.5, 71.0],
            [42.0, 68.0],
            [55.0, 68.0],
            [60.0, 60.0],
            [58.0, 47.0],
            [48.0, 46.0],
            [41.5, 43.0],
            [36.5, 45.2],
            [33.5, 44.5],
            [30.5, 46.2],
            [28.0, 43.2],
            [29.0, 41.2],
            [26.0, 40.5],
            [23.8, 38.0],
            [22.5, 36.5],
            [20.5, 39.5],
            [18.5, 42.5],
            [14.0, 45.5],
            [12.5, 44.0],
            [16.0, 41.2],
            [18.4, 40.0],
            [15.6, 38.0],
            [12.3, 41.8],
            [9.0, 44.4],
            [5.4, 43.3],
            [3.2, 42.4],
            [-0.5, 38.5],
            [-5.6, 36.0],
            [-9.5, 36.5],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'great-britain',
      properties: { name: 'Great Britain' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-5.2, 50.1],
            [-3.0, 51.4],
            [-4.8, 55.0],
            [-5.8, 58.5],
            [-2.0, 57.7],
            [-1.5, 55.0],
            [1.7, 52.5],
            [1.3, 51.1],
            [-5.2, 50.1],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'ireland',
      properties: { name: 'Ireland' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-9.8, 51.5],
            [-10.2, 54.0],
            [-6.2, 55.2],
            [-6.0, 52.2],
            [-9.8, 51.5],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'anatolia',
      properties: { name: 'Anatolia' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [26.2, 39.5],
            [29.0, 41.1],
            [36.0, 42.0],
            [41.5, 41.5],
            [44.5, 39.5],
            [42.0, 37.0],
            [36.0, 36.2],
            [30.5, 36.3],
            [27.0, 37.5],
            [26.2, 39.5],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'sicily',
      properties: { name: 'Sicily' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [12.4, 37.8],
            [15.6, 38.2],
            [15.1, 36.7],
            [12.4, 37.8],
          ],
        ],
      },
    },
  ],
};

/**
 * Simplified public-domain Natural Earth landmass polygons for Asia, Indochina, Vietnam, and East Asia.
 */
export const ASIA_LANDMASS_GEOJSON: BasemapFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 'asia-mainland',
      properties: { name: 'Mainland Asia & Indochina' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [58.0, 47.0],
            [60.0, 60.0],
            [70.0, 70.0],
            [105.0, 74.0],
            [135.0, 70.0],
            [142.0, 54.0],
            [135.0, 44.0],
            [129.0, 40.5],
            [129.2, 35.1],
            [126.5, 34.8],
            [126.0, 37.8],
            [124.0, 39.8],
            [121.5, 38.8],
            [118.0, 39.0],
            [122.0, 37.2],
            [120.5, 35.5],
            [121.8, 31.2],
            [120.8, 28.0],
            [118.2, 24.5],
            [114.2, 22.3],
            [110.3, 21.0],
            [108.6, 21.6],
            [108.05, 21.52],
            [107.45, 21.15],
            [106.82, 20.82],
            [106.56, 20.22],
            [105.92, 19.72],
            [105.75, 18.75],
            [106.18, 18.08],
            [106.64, 17.48],
            [107.38, 16.75],
            [107.68, 16.56],
            [108.22, 16.08],
            [108.55, 15.52],
            [108.92, 15.12],
            [109.23, 13.78],
            [109.32, 12.92],
            [109.20, 12.24],
            [109.18, 11.78],
            [108.98, 11.55],
            [108.12, 10.92],
            [107.08, 10.34],
            [106.72, 10.38],
            [106.55, 9.75],
            [106.22, 9.45],
            [105.75, 9.22],
            [104.88, 8.58],
            [104.76, 9.05],
            [105.08, 10.02],
            [104.48, 10.38],
            [103.52, 10.62],
            [102.85, 11.55],
            [101.8, 12.5],
            [100.5, 13.5],
            [99.8, 11.2],
            [99.2, 8.8],
            [103.5, 3.0],
            [103.9, 1.3],
            [102.2, 2.2],
            [100.2, 5.4],
            [98.3, 8.2],
            [98.6, 10.0],
            [97.5, 15.2],
            [96.2, 16.5],
            [94.3, 16.0],
            [92.3, 20.8],
            [91.5, 22.3],
            [89.0, 21.8],
            [85.5, 19.6],
            [80.3, 13.1],
            [77.5, 8.1],
            [75.5, 11.5],
            [72.8, 19.1],
            [69.0, 22.5],
            [66.8, 24.8],
            [61.5, 25.3],
            [56.5, 27.1],
            [49.5, 29.8],
            [48.5, 26.5],
            [55.5, 25.2],
            [59.5, 22.4],
            [54.0, 17.0],
            [45.0, 12.8],
            [43.4, 12.7],
            [39.2, 21.5],
            [34.5, 28.0],
            [32.5, 31.2],
            [35.8, 36.2],
            [42.0, 37.0],
            [44.5, 39.5],
            [41.5, 43.0],
            [48.0, 46.0],
            [58.0, 47.0],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'hainan',
      properties: { name: 'Hainan' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [108.7, 19.4],
            [110.2, 20.0],
            [110.9, 19.4],
            [110.0, 18.2],
            [108.9, 18.4],
            [108.7, 19.4],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'taiwan',
      properties: { name: 'Taiwan' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [120.2, 22.6],
            [120.8, 25.2],
            [121.9, 25.0],
            [121.5, 23.0],
            [120.8, 21.9],
            [120.2, 22.6],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'philippines-luzon',
      properties: { name: 'Luzon' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [119.8, 16.0],
            [120.7, 18.5],
            [122.3, 18.2],
            [122.4, 15.0],
            [123.9, 13.0],
            [121.2, 13.8],
            [120.1, 14.5],
            [119.8, 16.0],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'borneo',
      properties: { name: 'Borneo' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [109.2, 1.5],
            [113.0, 3.2],
            [117.5, 6.8],
            [118.8, 4.2],
            [117.2, -1.2],
            [114.5, -3.5],
            [110.2, -3.0],
            [109.2, 1.5],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'sumatra',
      properties: { name: 'Sumatra' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [95.3, 5.5],
            [99.5, 3.2],
            [104.5, -1.5],
            [105.9, -5.8],
            [103.2, -5.0],
            [98.8, 0.5],
            [95.3, 5.5],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 'japan-honshu',
      properties: { name: 'Japan' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [130.5, 33.8],
            [134.5, 34.5],
            [137.0, 37.0],
            [140.5, 41.2],
            [141.9, 39.8],
            [140.8, 35.6],
            [136.5, 34.2],
            [132.0, 32.8],
            [130.5, 33.8],
          ],
        ],
      },
    },
  ],
};

export const EURASIA_GEOJSON: BasemapFeatureCollection = {
  type: 'FeatureCollection',
  features: [...EUROPE_MINIMAL_GEOJSON.features, ...ASIA_LANDMASS_GEOJSON.features],
};

export function getBasemapGeoJson(
  basemap: 'europe' | 'eurasia' | 'world' | { bbox: [number, number, number, number] },
): BasemapFeatureCollection {
  if (basemap === 'europe') {
    return EUROPE_MINIMAL_GEOJSON;
  }
  if (typeof basemap === 'object') {
    const [, minLat, maxLon] = basemap.bbox;
    if (maxLon <= 58 && minLat >= 34) {
      return EUROPE_MINIMAL_GEOJSON;
    }
    return EURASIA_GEOJSON;
  }
  return EURASIA_GEOJSON;
}

export type VietnamPresetScope = 'full' | 'north' | 'central' | 'south';

/**
 * Simplified illustrative mainland Vietnam polygons for Terra & Time territory highlighting.
 */
export function getVietnamPresetPolygon(scope: VietnamPresetScope = 'full'): BasemapPolygonGeometry {
  switch (scope) {
    case 'north':
      return {
        type: 'Polygon',
        coordinates: [
          [
            [102.2, 22.4],
            [104.0, 22.8],
            [105.3, 23.38],
            [106.7, 22.85],
            [107.0, 21.85],
            [108.05, 21.52],
            [107.45, 21.15],
            [106.82, 20.82],
            [106.56, 20.22],
            [105.92, 19.72],
            [104.5, 19.9],
            [102.2, 22.4],
          ],
        ],
      };
    case 'central':
      return {
        type: 'Polygon',
        coordinates: [
          [
            [105.6, 18.0],
            [106.18, 18.08],
            [106.64, 17.48],
            [107.68, 16.56],
            [108.22, 16.08],
            [108.92, 15.12],
            [109.23, 13.78],
            [107.6, 14.2],
            [106.9, 16.5],
            [105.6, 18.0],
          ],
        ],
      };
    case 'south':
      return {
        type: 'Polygon',
        coordinates: [
          [
            [106.1, 11.35],
            [107.6, 12.1],
            [108.98, 11.55],
            [108.12, 10.92],
            [107.08, 10.34],
            [106.55, 9.75],
            [105.75, 9.22],
            [104.88, 8.58],
            [105.08, 10.02],
            [104.48, 10.38],
            [105.1, 10.75],
            [106.1, 11.35],
          ],
        ],
      };
    case 'full':
    default:
      return {
        type: 'Polygon',
        coordinates: [
          [
            [102.2, 22.4],
            [104.0, 22.8],
            [105.3, 23.38],
            [106.7, 22.85],
            [107.0, 21.85],
            [108.05, 21.52],
            [107.45, 21.15],
            [106.82, 20.82],
            [106.56, 20.22],
            [105.92, 19.72],
            [105.75, 18.75],
            [106.18, 18.08],
            [106.64, 17.48],
            [107.38, 16.75],
            [107.68, 16.56],
            [108.22, 16.08],
            [108.55, 15.52],
            [108.92, 15.12],
            [109.23, 13.78],
            [109.32, 12.92],
            [109.2, 12.24],
            [108.98, 11.55],
            [108.12, 10.92],
            [107.08, 10.34],
            [106.55, 9.75],
            [105.75, 9.22],
            [104.88, 8.58],
            [104.76, 9.05],
            [105.08, 10.02],
            [104.48, 10.38],
            [105.1, 10.75],
            [106.1, 11.35],
            [107.55, 12.5],
            [107.6, 14.8],
            [106.9, 16.5],
            [105.6, 18.0],
            [104.2, 19.8],
            [102.2, 22.4],
          ],
        ],
      };
  }
}
