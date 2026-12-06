import {
  LOGICAL_H,
  LOGICAL_W,
  applyEase,
  clamp01,
  evaluateKeyframes,
  lerp,
  lerpZoom,
  type LonLat,
  type MapTemplateData,
} from '@histomap/core';
import { getBasemapGeoJson } from '@histomap/data';
import {
  geoEquirectangular,
  geoMercator,
  geoNaturalEarth1,
  geoPath,
  type GeoPermissibleObjects,
  type GeoProjection,
} from 'd3-geo';
import { createSeededRng, type CanvasLike } from '../canvas.js';
import { drawActor, drawLine } from '../rig/stickman.js';
import { drawText } from '../text.js';
import type { RenderEnv, TemplateModule } from './types.js';

interface CachedProjection {
  projection: GeoProjection;
  landPaths: string[];
}

const PROJECTION_CACHE = new Map<string, CachedProjection>();

const SPECKLES: ReadonlyArray<readonly [number, number, number]> = (() => {
  const rng = createSeededRng(1241);
  return Array.from({ length: 70 }, () => [
    rng() * LOGICAL_W,
    rng() * LOGICAL_H,
    rng() * 2.5 + 0.5,
  ]);
})();

export function createMapProjection(
  kind: MapTemplateData['projection'],
  center: LonLat,
  zoom: number,
): GeoProjection {
  const baseScale = 520 * zoom;
  const proj =
    kind === 'naturalEarth1'
      ? geoNaturalEarth1()
      : kind === 'equirectangular'
        ? geoEquirectangular()
        : geoMercator();
  return proj
    .center(center)
    .scale(baseScale)
    .translate([LOGICAL_W / 2, LOGICAL_H * 0.48]);
}

function getCachedProjection(
  data: MapTemplateData,
  center: LonLat,
  zoom: number,
): CachedProjection {
  const basemapKey = typeof data.basemap === 'string' ? data.basemap : data.basemap.bbox.join(',');
  const key = `${basemapKey}|${data.projection}|${String(LOGICAL_W)}x${String(LOGICAL_H)}|${center[0].toFixed(2)},${center[1].toFixed(2)}|${zoom.toFixed(3)}`;

  const hit = PROJECTION_CACHE.get(key);
  if (hit) return hit;

  const projection = createMapProjection(data.projection, center, zoom);
  const pathGen = geoPath(projection);
  const fc = getBasemapGeoJson(data.basemap);
  const landPaths = fc.features
    .map((f) => pathGen(f.geometry as GeoPermissibleObjects))
    .filter((d): d is string => typeof d === 'string' && d.length > 0);

  const entry: CachedProjection = { projection, landPaths };
  PROJECTION_CACHE.set(key, entry);
  return entry;
}

function traceSvgPath(ctx: CanvasLike, svgPathData: string): void {
  const tokens = svgPathData.match(/[MLZ]|-?\d+(?:\.\d+)?/g);
  if (!tokens) return;
  let i = 0;
  let cmd = '';
  while (i < tokens.length) {
    const tok = tokens[i];
    if (!tok) break;
    if (tok === 'M' || tok === 'L' || tok === 'Z') {
      cmd = tok;
      i++;
      if (cmd === 'Z') {
        ctx.closePath();
      }
      continue;
    }
    const x = Number(tok);
    const y = Number(tokens[i + 1] ?? '0');
    i += 2;
    if (cmd === 'M') {
      ctx.moveTo(x, y);
      cmd = 'L';
    } else if (cmd === 'L') {
      ctx.lineTo(x, y);
    }
  }
}

function drawLandPath(ctx: CanvasLike, landPaths: readonly string[]): void {
  ctx.beginPath();
  for (const d of landPaths) {
    traceSvgPath(ctx, d);
  }
}

function drawMapArrow(
  ctx: CanvasLike,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = Math.atan2(dy, dx);
  const len = Math.hypot(dx, dy);
  if (len < 4) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const shaftEndX = x2 - Math.cos(angle) * 10;
  const shaftEndY = y2 - Math.sin(angle) * 10;
  drawLine(ctx, x1, y1, shaftEndX, shaftEndY);

  ctx.translate(x2, y2);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function applySkinBackdrop(ctx: CanvasLike, skin: RenderEnv['mapSkin']): void {
  if (skin === 'dark') {
    const g = ctx.createRadialGradient(270, 480, 120, 270, 480, 640);
    g.addColorStop(0, '#222731');
    g.addColorStop(1, '#0e1116');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    return;
  }
  if (skin === 'blueprint') {
    const g = ctx.createRadialGradient(270, 480, 120, 270, 480, 640);
    g.addColorStop(0, '#13315c');
    g.addColorStop(1, '#0b1d3a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    return;
  }
  // Parchment skin (default, matching reference/player.html)
  const g = ctx.createRadialGradient(270, 480, 120, 270, 480, 640);
  g.addColorStop(0, '#e6d3a6');
  g.addColorStop(1, '#a98a55');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.fillStyle = '#6b4d1f22';
  for (const [sx, sy, sr] of SPECKLES) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function evaluateMapSceneCamera(
  data: MapTemplateData,
  localT: number,
): { center: LonLat; zoom: number } {
  return evaluateKeyframes(
    data.camera,
    localT,
    (a, b, k) => ({
      center: [lerp(a.center[0], b.center[0], k), lerp(a.center[1], b.center[1], k)] as LonLat,
      zoom: lerpZoom(a.zoom, b.zoom, k),
    }),
    { center: [16, 48.5] as LonLat, zoom: 1 },
  );
}

export const mapTemplate: TemplateModule<MapTemplateData> = {
  draw(ctx, data, localT, env) {
    const layerMode = env.layerMode ?? 'full';
    const overlayAlpha = env.overlayAlpha ?? 1;

    const cam = env.cameraOverride ?? evaluateMapSceneCamera(data, localT);
    const { projection, landPaths } = getCachedProjection(data, cam.center, cam.zoom);

    if (layerMode !== 'overlays') {
      applySkinBackdrop(ctx, env.mapSkin);

      // Base landmass
      drawLandPath(ctx, landPaths);
      ctx.fillStyle =
        env.mapSkin === 'parchment' ? '#efe0b8' : env.mapSkin === 'dark' ? '#323a46' : '#1d4e89';
      ctx.fill();
    }

    if (layerMode === 'base') {
      drawLandPath(ctx, landPaths);
      ctx.strokeStyle = env.mapSkin === 'parchment' ? '#4a3315' : '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();
      return;
    }

    ctx.save();
    if (overlayAlpha < 1) {
      ctx.globalAlpha *= overlayAlpha;
    }

    // Clip overlays to base landmass
    ctx.save();
    drawLandPath(ctx, landPaths);
    ctx.clip();

    // Projected regions with sweep/fade/instant reveal
    const pathGen = geoPath(projection);
    for (const region of data.regions) {
      const span = Math.max(0.001, region.reveal.end - region.reveal.start);
      const rawProgress = clamp01((localT - region.reveal.start) / span);
      const progress = applyEase(rawProgress, 'inOut');

      if (region.reveal.mode !== 'instant' && localT < region.reveal.start) {
        continue;
      }

      let regionSvg: string | null = null;
      if ('coordinates' in region.geometry) {
        regionSvg = pathGen(region.geometry as GeoPermissibleObjects);
      }
      if (!regionSvg) continue;

      ctx.save();
      if (region.reveal.mode === 'fade') {
        ctx.globalAlpha = progress;
      } else if (region.reveal.mode === 'sweep') {
        const from = region.reveal.from;
        ctx.beginPath();
        if (from === 'east') {
          const edge = lerp(LOGICAL_W, 0, progress);
          ctx.rect(edge, 0, LOGICAL_W - edge + 4, LOGICAL_H);
        } else if (from === 'west') {
          const edge = lerp(0, LOGICAL_W, progress);
          ctx.rect(0, 0, edge, LOGICAL_H);
        } else if (from === 'north') {
          const edge = lerp(0, LOGICAL_H, progress);
          ctx.rect(0, 0, LOGICAL_W, edge);
        } else {
          const edge = lerp(LOGICAL_H, 0, progress);
          ctx.rect(0, edge, LOGICAL_W, LOGICAL_H - edge);
        }
        ctx.clip();
      }

      ctx.beginPath();
      traceSvgPath(ctx, regionSvg);
      ctx.fillStyle = region.fill;
      ctx.fill();
      if (region.stroke) {
        ctx.strokeStyle = region.stroke;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // Coastline ink border
    if (layerMode === 'full') {
      drawLandPath(ctx, landPaths);
      ctx.strokeStyle = env.mapSkin === 'parchment' ? '#4a3315' : '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Stylized Carpathian mountains + Danube river cues
    ctx.lineWidth = 2;
    ctx.strokeStyle = env.mapSkin === 'parchment' ? '#4a331588' : '#cbd5e166';
    for (let i = 0; i < 9; i++) {
      const mx = 310 + i * 14;
      const my = 505 - (i % 3) * 8;
      drawLine(ctx, mx, my, mx + 7, my - 12);
      drawLine(ctx, mx + 7, my - 12, mx + 14, my);
    }
    ctx.beginPath();
    ctx.moveTo(240, 445);
    ctx.bezierCurveTo(295, 475, 335, 435, 415, 475);
    ctx.stroke();

    // City & battle markers
    const labelColor = env.mapSkin === 'parchment' ? '#2b1d0a' : '#f8fafc';
    for (const marker of data.markers) {
      const pt = projection(marker.lonlat);
      if (!pt) continue;
      const [mx, my] = pt;
      ctx.fillStyle = marker.kind === 'battle' ? '#8f1010' : labelColor;
      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 13px ${env.fontFamily}`;
      ctx.textAlign = 'left';
      ctx.fillStyle = labelColor;
      ctx.fillText(marker.label, mx + 9, my + 4);
    }

    // Animated invasion/movement arrows
    for (const arrow of data.arrows) {
      const span = Math.max(0.001, arrow.end - arrow.start);
      const alpha = applyEase(clamp01((localT - arrow.start) / span), 'inOut');
      if (alpha <= 0) continue;
      const startPt = arrow.path[0] ? projection(arrow.path[0]) : null;
      const endPt = arrow.path[arrow.path.length - 1]
        ? projection(arrow.path[arrow.path.length - 1] ?? [0, 0])
        : null;
      if (!startPt || !endPt) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawMapArrow(ctx, startPt[0], startPt[1], endPt[0], endPt[1], arrow.color);
      ctx.restore();
    }

    // Marching / mounted actors + flag
    for (const actor of data.actors) {
      const state = evaluateKeyframes(
        actor.track,
        localT,
        (a, b, k) => ({
          x: lerp(a.x, b.x, k),
          y: lerp(a.y, b.y, k),
          pose: k < 0.5 ? a.pose : b.pose,
          flip: k < 0.5 ? a.flip : b.flip,
        }),
        { x: actor.x, y: actor.y, pose: actor.pose, flip: actor.flip },
      );

      drawActor(ctx, {
        kind: actor.kind,
        x: state.x,
        y: state.y,
        height: actor.height,
        phase: env.globalT * 8,
        pose: state.pose,
        color: actor.color,
        flip: state.flip,
      });

      if (actor.kind !== 'horse') {
        const flagDir = state.flip ? -1 : 1;
        const poleX = state.x + flagDir * (actor.kind === 'cavalry' ? 10 : 14);
        const poleBaseY = actor.kind === 'cavalry' ? state.y - actor.height * 0.35 : state.y;
        const poleTopY = poleBaseY - (actor.kind === 'cavalry' ? 76 : 105);
        ctx.strokeStyle = actor.color;
        ctx.lineWidth = 3;
        drawLine(ctx, poleX, poleBaseY, poleX, poleTopY);
        ctx.fillStyle = '#b3261e';
        ctx.beginPath();
        ctx.moveTo(poleX, poleTopY);
        for (let i = 0; i <= 10; i++) {
          ctx.lineTo(
            poleX + flagDir * i * 3.2,
            poleTopY + Math.sin(env.globalT * 6 + i * 0.7) * 4 + i * 0.2,
          );
        }
        ctx.lineTo(poleX + flagDir * 32, poleTopY + 27);
        ctx.lineTo(poleX, poleTopY + 23);
        ctx.fill();
      }
    }

    // Pop header + subtitle
    const pop = 1 + Math.max(0, 1 - localT * 3) * 0.4;
    ctx.save();
    ctx.translate(270, 125);
    ctx.scale(pop, pop);
    drawText(ctx, data.header.text, 0, 0, {
      size: 104,
      color: '#ffffff',
      align: 'center',
      maxWidth: 500,
      strokeColor: '#3a0b0b',
      fontFamily: env.fontFamily,
    });
    ctx.restore();

    if (data.header.sub) {
      drawText(ctx, data.header.sub, 270, 172, {
        size: 22,
        color: env.mapSkin === 'parchment' ? '#3a0b0b' : '#e2e8f0',
        align: 'center',
        maxWidth: 500,
        fontFamily: env.fontFamily,
      });
    }

    // Hypothetical disclosure stamp ("GIẢ ĐỊNH")
    const stampText =
      data.stamp?.text ?? (data.isHypothetical && env.whatIfLabel ? 'GIẢ ĐỊNH' : null);
    const stampDelay = data.stamp?.delay ?? 0.5;
    if (stampText && localT > stampDelay) {
      const a = Math.min(1, (localT - stampDelay) * 3);
      const sc = 1 + (1 - a) * 1.6;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(380, 800);
      ctx.rotate(-0.2);
      ctx.scale(sc, sc);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.strokeRect(-110, -36, 220, 64);
      drawText(ctx, stampText, 0, 17, {
        size: 46,
        color: '#ffffff',
        align: 'center',
        maxWidth: 200,
        strokeColor: '#3a0b0b',
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }

    ctx.restore();
  },
};
