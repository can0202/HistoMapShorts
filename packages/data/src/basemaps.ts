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

export function getBasemapGeoJson(
  basemap: 'europe' | 'eurasia' | 'world' | { bbox: [number, number, number, number] },
): BasemapFeatureCollection {
  // M1 ships minimal Europe/Western Eurasia geometry; world/eurasia reuse this until M6 region packs.
  if (typeof basemap === 'string') {
    return EUROPE_MINIMAL_GEOJSON;
  }
  return EUROPE_MINIMAL_GEOJSON;
}
