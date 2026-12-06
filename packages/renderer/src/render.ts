import {
  EXPORT_SCALE,
  LOGICAL_H,
  LOGICAL_W,
  applyEase,
  clamp01,
  computeSceneStarts,
  lerp,
  lerpZoom,
  type LonLat,
  type Project,
  type Scene,
} from '@histomap/core';
import type { CanvasLike } from './canvas.js';
import { evaluateMapSceneCamera } from './templates/map.js';
import { drawRegisteredScene } from './templates/registry.js';
import { evaluateTerraSceneCamera } from './templates/terra.js';
import type { RenderEnv } from './templates/types.js';
import { drawCaption, drawSafeAreaOverlay } from './text.js';

export interface RenderFrameOptions {
  overlays?: 'safeArea' | 'none';
  scale?: number;
}

function findSceneIndexAtTime(scenes: readonly Scene[], t: number): number {
  if (scenes.length === 0) return -1;
  const clampedT = Math.max(0, t);
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    if (scene && clampedT >= scene.start && clampedT < scene.start + scene.duration) {
      return i;
    }
  }
  return scenes.length - 1;
}

function makeRenderEnv(
  project: Project,
  scene: Scene,
  globalT: number,
  extra: Partial<RenderEnv> = {},
): RenderEnv {
  return {
    globalT,
    sceneStart: scene.start,
    sceneDuration: scene.duration,
    fontFamily: project.style.fontFamily,
    mapSkin: project.style.mapSkin,
    whatIfLabel: project.disclosures.whatIfLabel,
    ...extra,
  };
}

function evalGeoCamera(scene: Scene, localT: number): { center: LonLat; zoom: number } | null {
  if (scene.template === 'terra') {
    return evaluateTerraSceneCamera(scene.data, localT, scene.duration);
  }
  if (scene.template === 'map') {
    return evaluateMapSceneCamera(scene.data, localT);
  }
  return null;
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
  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

  const normalizedScenes = computeSceneStarts(project.scenes);
  const sceneIdx = findSceneIndexAtTime(normalizedScenes, t);
  if (sceneIdx < 0) return;

  const scene = normalizedScenes[sceneIdx];
  if (!scene) return;
  const prevScene = sceneIdx > 0 ? normalizedScenes[sceneIdx - 1] : undefined;

  const localT = Math.max(0, t - scene.start);
  const env = makeRenderEnv(project, scene, t);

  const trans = scene.transitionIn;
  const isTransitioning = Boolean(
    trans && trans.type !== 'cut' && trans.duration > 0 && localT < trans.duration,
  );

  if (isTransitioning && trans) {
    const p = clamp01(localT / trans.duration);
    const e = applyEase(p, 'inOutCubic');
    const prevLocalT = prevScene ? prevScene.duration : 0;
    const prevEnv = prevScene ? makeRenderEnv(project, prevScene, t) : undefined;

    const canFlyCamera = Boolean(
      prevScene &&
        prevScene.template === scene.template &&
        (scene.template === 'terra' || scene.template === 'map') &&
        (trans.type === 'zoom' || trans.type === 'fade'),
    );

    if (canFlyCamera && prevScene) {
      // Continuous Terra & Time / GeoLayers camera flight on one unified map surface (no ghosting coastlines)
      const camFrom = evalGeoCamera(prevScene, prevLocalT);
      const camTo = evalGeoCamera(scene, localT);
      if (camFrom && camTo) {
        const distDeg = Math.hypot(camTo.center[0] - camFrom.center[0], camTo.center[1] - camFrom.center[1]);
        const flyArc = Math.sin(Math.PI * p);
        const arcZoomDip =
          distDeg > 1.8 ? 1 - Math.min(0.24, distDeg * 0.014) * flyArc : 1;

        const flyCamera: { center: LonLat; zoom: number } = {
          center: [lerp(camFrom.center[0], camTo.center[0], e), lerp(camFrom.center[1], camTo.center[1], e)],
          zoom: lerpZoom(camFrom.zoom, camTo.zoom, e) * arcZoomDip,
        };

        drawRegisteredScene(
          ctx,
          scene,
          localT,
          makeRenderEnv(project, scene, t, {
            cameraOverride: flyCamera,
            layerMode: 'base',
          }),
        );

        const prevOverlayAlpha = clamp01(1 - e / 0.55);
        if (prevOverlayAlpha > 0.01) {
          drawRegisteredScene(
            ctx,
            prevScene,
            prevLocalT,
            makeRenderEnv(project, prevScene, t, {
              cameraOverride: flyCamera,
              layerMode: 'overlays',
              overlayAlpha: prevOverlayAlpha,
            }),
          );
        }

        const nextOverlayAlpha = clamp01((e - 0.25) / 0.75);
        if (nextOverlayAlpha > 0.01) {
          drawRegisteredScene(
            ctx,
            scene,
            localT,
            makeRenderEnv(project, scene, t, {
              cameraOverride: flyCamera,
              layerMode: 'overlays',
              overlayAlpha: nextOverlayAlpha,
            }),
          );
        }

        // Subtle documentary camera speed edge darkening at peak flight velocity
        if (flyArc > 0.05) {
          ctx.save();
          const rushGrad = ctx.createRadialGradient(
            LOGICAL_W / 2,
            LOGICAL_H / 2,
            LOGICAL_W * 0.3,
            LOGICAL_W / 2,
            LOGICAL_H / 2,
            LOGICAL_H * 0.72,
          );
          rushGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
          rushGrad.addColorStop(1, `rgba(4, 10, 24, ${(0.22 * flyArc).toFixed(3)})`);
          ctx.fillStyle = rushGrad;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
          ctx.restore();
        }
      }
    } else {
      const drawOutgoing = (offsetX = 0, zoomScale = 1, dimAlpha = 0, alpha = 1) => {
        if (!prevScene || !prevEnv) {
          ctx.fillStyle = '#0e0b09';
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
          return;
        }
        ctx.save();
        if (alpha < 1) {
          ctx.globalAlpha *= alpha;
        }
        if (offsetX !== 0) {
          ctx.translate(offsetX, 0);
        }
        if (zoomScale !== 1) {
          ctx.translate(LOGICAL_W / 2, LOGICAL_H / 2);
          ctx.scale(zoomScale, zoomScale);
          ctx.translate(-LOGICAL_W / 2, -LOGICAL_H / 2);
        }
        drawRegisteredScene(ctx, prevScene, prevLocalT, prevEnv);
        if (dimAlpha > 0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${dimAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        }
        ctx.restore();
      };

      if (trans.type === 'fade') {
        drawOutgoing(0, 1, 0);
        ctx.save();
        ctx.globalAlpha = e;
        drawRegisteredScene(ctx, scene, localT, env);
        ctx.restore();
      } else if (trans.type === 'wipe') {
        drawOutgoing(0, 1, 0.14 * e);
        const wipeX = LOGICAL_W * e;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, wipeX, LOGICAL_H);
        ctx.clip();
        drawRegisteredScene(ctx, scene, localT, env);
        ctx.restore();

        if (wipeX > 1 && wipeX < LOGICAL_W - 1) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 248, 230, 0.45)';
          ctx.fillRect(wipeX - 1.5, 0, 3, LOGICAL_H);
          ctx.restore();
        }
      } else if (trans.type === 'slide') {
        drawOutgoing(-LOGICAL_W * 0.34 * e, 1, 0.32 * e);
        ctx.save();
        ctx.translate(LOGICAL_W * (1 - e), 0);
        drawRegisteredScene(ctx, scene, localT, env);
        ctx.restore();
      } else if (trans.type === 'zoom') {
        // Directional Z-axis punch-in: outgoing zooms forward & dissolves, incoming settles smoothly in
        const inEase = applyEase(p, 'outCubic');
        const outZoom = lerpZoom(1, 1.42, inEase);
        const outAlpha = clamp01(1 - p / 0.68);
        if (outAlpha > 0.01) {
          drawOutgoing(0, outZoom, 0.35 * e, outAlpha);
        }
        const inScale = lerpZoom(0.8, 1.0, inEase);
        ctx.save();
        ctx.globalAlpha = clamp01((p - 0.08) / 0.72);
        ctx.translate(LOGICAL_W / 2, LOGICAL_H / 2);
        ctx.scale(inScale, inScale);
        ctx.translate(-LOGICAL_W / 2, -LOGICAL_H / 2);
        drawRegisteredScene(ctx, scene, localT, env);
        ctx.restore();
      }
    }

    // Smooth caption crossfade during transition
    const prevHasPunch =
      prevScene?.template === 'diorama' && Boolean(prevScene.data.punchSubtitle?.words.length);
    const nextHasPunch =
      scene.template === 'diorama' && Boolean(scene.data.punchSubtitle?.words.length);
    const prevCap = prevScene && !prevHasPunch ? (prevScene.caption ?? prevScene.narration.text) : '';
    const nextCap = !nextHasPunch ? (scene.caption ?? scene.narration.text) : '';
    const capOpts = {
      fontSize: project.subtitles.style.fontSize,
      bgColor: project.subtitles.style.bgColor,
      textColor: project.subtitles.style.textColor,
      fontFamily: project.style.fontFamily,
    };
    if (prevScene && e < 0.45 && prevCap.trim()) {
      ctx.save();
      ctx.globalAlpha = clamp01(1 - e / 0.45);
      drawCaption(ctx, prevCap, capOpts);
      ctx.restore();
    } else if (e >= 0.45 && nextCap.trim()) {
      ctx.save();
      ctx.globalAlpha = clamp01((e - 0.45) / 0.55);
      drawCaption(ctx, nextCap, capOpts);
      ctx.restore();
    }
  } else {
    ctx.save();
    drawRegisteredScene(ctx, scene, localT, env);
    ctx.restore();

    const hasPunch =
      scene.template === 'diorama' && Boolean(scene.data.punchSubtitle?.words.length);
    const captionText = hasPunch ? '' : (scene.caption ?? scene.narration.text);
    drawCaption(ctx, captionText, {
      fontSize: project.subtitles.style.fontSize,
      bgColor: project.subtitles.style.bgColor,
      textColor: project.subtitles.style.textColor,
      fontFamily: project.style.fontFamily,
    });
  }

  if (opts.overlays === 'safeArea') {
    drawSafeAreaOverlay(ctx);
  }
}
