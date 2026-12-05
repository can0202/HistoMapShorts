import {
  EXPORT_SCALE,
  LOGICAL_H,
  LOGICAL_W,
  clamp01,
  computeSceneStarts,
  type Project,
  type Scene,
} from '@histomap/core';
import type { CanvasLike } from './canvas.js';
import { drawRegisteredScene } from './templates/registry.js';
import type { RenderEnv } from './templates/types.js';
import { drawCaption, drawSafeAreaOverlay } from './text.js';

export interface RenderFrameOptions {
  overlays?: 'safeArea' | 'none';
  scale?: number;
}

function findSceneAtTime(scenes: readonly Scene[], t: number): Scene | undefined {
  if (scenes.length === 0) return undefined;
  const clampedT = Math.max(0, t);
  for (const scene of scenes) {
    if (clampedT >= scene.start && clampedT < scene.start + scene.duration) {
      return scene;
    }
  }
  return scenes[scenes.length - 1];
}

/**
 * Pure deterministic frame renderer.
 * Draws onto logical 540x960 coordinates scaled by `opts.scale` (default 2 -> 1080x1920).
 */
export function renderFrame(
  project: Project,
  t: number,
  ctx: CanvasLike,
  opts: RenderFrameOptions = {},
): void {
  const scale = opts.scale ?? EXPORT_SCALE;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const normalizedScenes = computeSceneStarts(project.scenes);
  const scene = findSceneAtTime(normalizedScenes, t);
  if (!scene) return;

  const localT = Math.max(0, t - scene.start);
  const env: RenderEnv = {
    globalT: t,
    sceneStart: scene.start,
    sceneDuration: scene.duration,
    fontFamily: project.style.fontFamily,
    mapSkin: project.style.mapSkin,
    whatIfLabel: project.disclosures.whatIfLabel,
  };

  ctx.save();
  if (
    scene.transitionIn &&
    scene.transitionIn.duration > 0 &&
    localT < scene.transitionIn.duration
  ) {
    const p = clamp01(localT / scene.transitionIn.duration);
    if (scene.transitionIn.type === 'fade') {
      ctx.globalAlpha = p;
    } else if (scene.transitionIn.type === 'wipe') {
      ctx.beginPath();
      ctx.rect(0, 0, LOGICAL_W * p, LOGICAL_H);
      ctx.clip();
    }
  }

  drawRegisteredScene(ctx, scene, localT, env);
  ctx.restore();

  const captionText = scene.caption ?? scene.narration.text;
  drawCaption(ctx, captionText, {
    fontSize: project.subtitles.style.fontSize,
    bgColor: project.subtitles.style.bgColor,
    textColor: project.subtitles.style.textColor,
    fontFamily: project.style.fontFamily,
  });

  if (opts.overlays === 'safeArea') {
    drawSafeAreaOverlay(ctx);
  }
}
