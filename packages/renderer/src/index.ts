export { createSeededRng } from './canvas.js';
export type { CanvasGradientLike, CanvasLike, TextMetricsLike } from './canvas.js';

export { drawActor, drawHorseActor, drawLine, drawStickman } from './rig/stickman.js';
export type { ActorDrawParams, StickmanDrawParams } from './rig/stickman.js';

export { drawCaption, drawSafeAreaOverlay, drawText } from './text.js';
export type { CaptionStyleOptions, DrawTextOptions } from './text.js';

export { TEMPLATE_REGISTRY } from './templates/registry.js';
export type { RenderEnv, TemplateModule } from './templates/types.js';

export { renderFrame } from './render.js';
export type { RenderFrameOptions } from './render.js';

export { createMapProjection } from './templates/map.js';
