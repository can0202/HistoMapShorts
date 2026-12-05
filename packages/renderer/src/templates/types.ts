import type { CanvasLike } from '../canvas.js';

export interface RenderEnv {
  globalT: number;
  sceneStart: number;
  sceneDuration: number;
  fontFamily: string;
  mapSkin: 'parchment' | 'dark' | 'blueprint';
  whatIfLabel: boolean;
}

export interface TemplateModule<TData> {
  draw(ctx: CanvasLike, data: TData, localT: number, env: RenderEnv): void;
}
