import type { LonLat } from '@histomap/core';
import type { CanvasLike } from '../canvas.js';

export interface RenderEnv {
  globalT: number;
  sceneStart: number;
  sceneDuration: number;
  fontFamily: string;
  mapSkin: 'parchment' | 'dark' | 'blueprint';
  whatIfLabel: boolean;
  cameraOverride?: { center: LonLat; zoom: number };
  layerMode?: 'full' | 'base' | 'overlays';
  overlayAlpha?: number;
}

export interface TemplateModule<TData> {
  draw(ctx: CanvasLike, data: TData, localT: number, env: RenderEnv): void;
}
