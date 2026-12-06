import type { Scene } from '@histomap/core';
import type { CanvasLike } from '../canvas.js';
import { bigtextTemplate } from './bigtext.js';
import { dioramaTemplate } from './diorama.js';
import { mapTemplate } from './map.js';
import { splitTemplate } from './split.js';
import { stickmanTemplate } from './stickman.js';
import { terraTemplate } from './terra.js';
import type { RenderEnv, TemplateModule } from './types.js';

export const TEMPLATE_REGISTRY: {
  [K in Scene['template']]: TemplateModule<Extract<Scene, { template: K }>['data']>;
} = {
  map: mapTemplate,
  split: splitTemplate,
  stickman: stickmanTemplate,
  bigtext: bigtextTemplate,
  terra: terraTemplate,
  diorama: dioramaTemplate,
};

export function drawRegisteredScene(
  ctx: CanvasLike,
  scene: Scene,
  localT: number,
  env: RenderEnv,
): void {
  switch (scene.template) {
    case 'map':
      TEMPLATE_REGISTRY.map.draw(ctx, scene.data, localT, env);
      return;
    case 'split':
      TEMPLATE_REGISTRY.split.draw(ctx, scene.data, localT, env);
      return;
    case 'stickman':
      TEMPLATE_REGISTRY.stickman.draw(ctx, scene.data, localT, env);
      return;
    case 'bigtext':
      TEMPLATE_REGISTRY.bigtext.draw(ctx, scene.data, localT, env);
      return;
    case 'terra':
      TEMPLATE_REGISTRY.terra.draw(ctx, scene.data, localT, env);
      return;
    case 'diorama':
      TEMPLATE_REGISTRY.diorama.draw(ctx, scene.data, localT, env);
      return;
  }
}
