import {
  LOGICAL_H,
  LOGICAL_W,
  applyEase,
  clamp01,
  evaluateKeyframes,
  lerp,
  lerpZoom,
  type LonLat,
  type TerraTemplateData,
} from '@histomap/core';
import { getBasemapGeoJson } from '@histomap/data';
import { geoCentroid, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { createSeededRng, type CanvasLike } from '../canvas.js';
import { drawLine } from '../rig/stickman.js';
import { drawText } from '../text.js';
import { createMapProjection } from './map.js';
import type { TemplateModule } from './types.js';

const RELIEF_SPECKLES: ReadonlyArray<readonly [number, number, number]> = (() => {
  const rng = createSeededRng(7719);
  return Array.from({ length: 180 }, () => [
    rng() * LOGICAL_W,
    rng() * LOGICAL_H,
    rng() * 2.1 + 0.6,
  ]);
})();

const RIDGE_ARCS: ReadonlyArray<readonly [number, number, number, number]> = (() => {
  const rng = createSeededRng(9931);
  return Array.from({ length: 28 }, () => [
    rng() * LOGICAL_W,
    rng() * LOGICAL_H,
    24 + rng() * 55,
    (rng() - 0.5) * 0.9,
  ]);
})();

const TERRAIN_PALETTES = {
  slate: { land: '#32363c', landHi: '#4a5059', ridge: '#202328', coast: '#0f1216' },
  olive: { land: '#4e493f', landHi: '#686255', ridge: '#2f2b24', coast: '#13120e' },
  desert: { land: '#baa786', landHi: '#d4c3a3', ridge: '#867252', coast: '#2d2214' },
} as const;

export function evaluateTerraSceneCamera(
  data: TerraTemplateData,
  localT: number,
  sceneDuration: number,
): { center: LonLat; zoom: number } {
  const base = evaluateKeyframes(
    data.camera,
    localT,
    (a, b, k) => ({
      center: [lerp(a.center[0], b.center[0], k), lerp(a.center[1], b.center[1], k)] as LonLat,
      zoom: lerpZoom(a.zoom, b.zoom, k),
    }),
    { center: [32, 39] as LonLat, zoom: 1.25 },
  );

  // Subtle living Ken Burns drift when camera has <= 1 static keyframe
  if (data.camera.length <= 1) {
    const progress = applyEase(clamp01(localT / Math.max(1, sceneDuration)), 'inOutSine');
    return {
      center: [base.center[0] + progress * 0.35, base.center[1] - progress * 0.25],
      zoom: base.zoom * Math.pow(1.16, progress),
    };
  }
  return base;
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
      if (cmd === 'Z') ctx.closePath();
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

function drawCorridorPath(
  ctx: CanvasLike,
  pts: readonly [number, number][],
  progress: number,
  color: string,
): void {
  if (pts.length < 2 || progress <= 0) return;

  // Interpolate progressive polyline length
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (!a || !b) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segLens.push(len);
    totalLen += len;
  }
  if (totalLen < 2) return;

  const targetLen = totalLen * progress;
  const partial: [number, number][] = [];
  const first = pts[0];
  if (!first) return;
  partial.push([first[0], first[1]]);

  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    const seg = segLens[i] ?? 0;
    const a = pts[i];
    const b = pts[i + 1];
    if (!a || !b) continue;
    if (acc + seg <= targetLen) {
      partial.push([b[0], b[1]]);
      acc += seg;
    } else {
      const rem = (targetLen - acc) / Math.max(0.001, seg);
      partial.push([lerp(a[0], b[0], rem), lerp(a[1], b[1], rem)]);
      break;
    }
  }

  if (partial.length < 2) return;

  // Outer glow pass
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 14;
  ctx.beginPath();
  partial.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  });
  ctx.stroke();

  // Core vibrant stroke
  ctx.globalAlpha = 1;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Arrowhead at tip
  const tip = partial[partial.length - 1];
  const prev = partial[partial.length - 2];
  if (tip && prev) {
    const angle = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
    ctx.translate(tip[0], tip[1]);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-9, -9);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export const terraTemplate: TemplateModule<TerraTemplateData> = {
  draw(ctx, data, localT, env) {
    const layerMode = env.layerMode ?? 'full';
    const overlayAlpha = env.overlayAlpha ?? 1;

    // 1. Virtual camera (supports shared fly-to override & exponential zoom)
    const cam = env.cameraOverride ?? evaluateTerraSceneCamera(data, localT, env.sceneDuration);

    const projection = createMapProjection(data.projection, cam.center, cam.zoom);
    const pathGen = geoPath(projection);
    const fc = getBasemapGeoJson(data.basemap);
    const landPaths = fc.features
      .map((f) => pathGen(f.geometry as GeoPermissibleObjects))
      .filter((d): d is string => typeof d === 'string' && d.length > 0);

    const pal = TERRAIN_PALETTES[data.terrainStyle];

    if (layerMode !== 'overlays') {
      // Deep saturated Terra & Time ocean gradient
      const oceanGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      oceanGrad.addColorStop(0, '#1762b4');
      oceanGrad.addColorStop(0.55, '#124991');
      oceanGrad.addColorStop(1, '#0b2e66');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle ocean bathymetry grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 45; x < LOGICAL_W; x += 90) {
        drawLine(ctx, x, 0, x, LOGICAL_H);
      }
      for (let y = 80; y < LOGICAL_H; y += 90) {
        drawLine(ctx, 0, y, LOGICAL_W, y);
      }

      // Luminous shallow-water coastal shelf halo (signature Terra & Time ocean glow)
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const d of landPaths) traceSvgPath(ctx, d);
      ctx.strokeStyle = 'rgba(52, 202, 255, 0.13)';
      ctx.lineWidth = 28;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(72, 218, 255, 0.22)';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130, 236, 255, 0.34)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();

      // 2.5D Continental shelf drop shadow
      ctx.save();
      ctx.translate(3, 5);
      ctx.beginPath();
      for (const d of landPaths) traceSvgPath(ctx, d);
      ctx.fillStyle = 'rgba(4, 12, 28, 0.5)';
      ctx.fill();
      ctx.restore();

      // Shaded topographic relief base landmass
      ctx.save();
      ctx.beginPath();
      for (const d of landPaths) traceSvgPath(ctx, d);
      const landGrad = ctx.createLinearGradient(0, 140, LOGICAL_W, 820);
      landGrad.addColorStop(0, pal.landHi);
      landGrad.addColorStop(0.55, pal.land);
      landGrad.addColorStop(1, pal.ridge);
      ctx.fillStyle = landGrad;
      ctx.fill();
      ctx.clip();

      // Subtle directional hillshade ridge lines & grain inside landmass
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.lineWidth = 2;
      for (const [rx, ry, rlen, rrot] of RIDGE_ARCS) {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(rrot);
        ctx.beginPath();
        ctx.moveTo(-rlen / 2, 0);
        ctx.bezierCurveTo(-rlen * 0.15, -6, rlen * 0.15, 6, rlen / 2, 0);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      for (const [sx, sy, sr] of RELIEF_SPECKLES) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (layerMode === 'base') {
      // Crisp coastline border for base-only pass
      ctx.beginPath();
      for (const d of landPaths) traceSvgPath(ctx, d);
      ctx.strokeStyle = pal.coast;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      return;
    }

    ctx.save();
    if (overlayAlpha < 1) {
      ctx.globalAlpha *= overlayAlpha;
    }

    // Regions clipped to landmass with outer glow bloom, animated stripes, and crisp #111111 borders
    ctx.save();
    ctx.beginPath();
    for (const d of landPaths) traceSvgPath(ctx, d);
    ctx.clip();

    for (const region of data.regions) {
      if (region.reveal.mode !== 'instant' && localT < region.reveal.start) continue;
      if (!('coordinates' in region.geometry)) continue;
      const svg = pathGen(region.geometry as GeoPermissibleObjects);
      if (!svg) continue;

      const span = Math.max(0.001, region.reveal.end - region.reveal.start);
      const progress = applyEase(clamp01((localT - region.reveal.start) / span), 'inOutCubic');

      ctx.save();
      if (region.reveal.mode === 'fade') {
        ctx.globalAlpha *= progress;
      } else if (region.reveal.mode === 'sweep') {
        ctx.beginPath();
        if (region.reveal.from === 'west') {
          ctx.rect(0, 0, lerp(0, LOGICAL_W, progress), LOGICAL_H);
        } else if (region.reveal.from === 'north') {
          ctx.rect(0, 0, LOGICAL_W, lerp(0, LOGICAL_H, progress));
        } else if (region.reveal.from === 'south') {
          const edge = lerp(LOGICAL_H, 0, progress);
          ctx.rect(0, edge, LOGICAL_W, LOGICAL_H - edge);
        } else {
          const edge = lerp(LOGICAL_W, 0, progress);
          ctx.rect(edge, 0, LOGICAL_W - edge + 4, LOGICAL_H);
        }
        ctx.clip();
      }

      if (region.glow) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.beginPath();
        traceSvgPath(ctx, svg);
        ctx.strokeStyle = region.fill;
        ctx.globalAlpha *= 0.2;
        ctx.lineWidth = 24;
        ctx.stroke();
        ctx.globalAlpha *= 1.8;
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      traceSvgPath(ctx, svg);
      ctx.fillStyle = region.fill;
      ctx.fill();

      if (region.hatched) {
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.lineWidth = 3;
        const offset = (localT * 22) % 16;
        for (let d = -LOGICAL_H; d < LOGICAL_W + LOGICAL_H; d += 16) {
          drawLine(ctx, d + offset, 0, d - LOGICAL_H + offset, LOGICAL_H);
        }
        ctx.restore();
      }

      ctx.beginPath();
      traceSvgPath(ctx, svg);
      ctx.strokeStyle = region.stroke ?? '#111111';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Coastline crisp dark border (only in full mode so overlays pass stays lightweight over base)
    if (layerMode === 'full') {
      ctx.beginPath();
      for (const d of landPaths) traceSvgPath(ctx, d);
      ctx.strokeStyle = pal.coast;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // 5. Sea labels (italic yellow with black outline)
    const seaPop = applyEase(clamp01(localT / 0.35), 'outCubic');
    for (const sea of data.seaLabels) {
      const pt = projection(sea.lonlat);
      if (!pt) continue;
      ctx.save();
      ctx.globalAlpha *= seaPop;
      ctx.translate(pt[0], pt[1]);
      ctx.rotate(-0.08);
      drawText(ctx, sea.text, 0, 0, {
        size: 16,
        color: '#ffe600',
        align: 'center',
        strokeColor: '#000000',
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }

    // 6. Strategic corridor arrows
    for (const corridor of data.corridors) {
      const span = Math.max(0.001, corridor.end - corridor.start);
      const prog = applyEase(clamp01((localT - corridor.start) / span), 'inOutCubic');
      if (prog <= 0) continue;
      const projected = corridor.path
        .map((ll) => projection(ll))
        .filter((p): p is [number, number] => p !== null);
      drawCorridorPath(ctx, projected, prog, corridor.color);
      if (corridor.label && prog > 0.45 && projected[0]) {
        const mid = projected[Math.floor(projected.length / 2)] ?? projected[0];
        drawText(ctx, corridor.label, mid[0], mid[1] - 14, {
          size: 14,
          color: corridor.color,
          align: 'center',
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
      }
    }

    // 7. Bold uppercase country/region labels at centroids
    for (const region of data.regions) {
      if (!region.label || !('coordinates' in region.geometry)) continue;
      if (region.reveal.mode !== 'instant' && localT < region.reveal.start + 0.12) continue;
      const labelPop = applyEase(
        clamp01((localT - (region.reveal.mode === 'instant' ? 0 : region.reveal.start + 0.12)) / 0.35),
        'outBack',
      );
      const centroid = pathGen.centroid(region.geometry as GeoPermissibleObjects);
      let lx = centroid[0];
      let ly = centroid[1] + 6;
      if (!Number.isFinite(lx) || !Number.isFinite(ly)) {
        const ll = geoCentroid(region.geometry as GeoPermissibleObjects);
        const fallback = projection(ll);
        if (!fallback) continue;
        lx = fallback[0];
        ly = fallback[1];
      }
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(0.84 + 0.16 * labelPop, 0.84 + 0.16 * labelPop);
      drawText(ctx, region.label.toUpperCase(), 0, 0, {
        size: 22,
        color: '#ffffff',
        align: 'center',
        maxWidth: 180,
        strokeColor: '#000000',
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }

    // 8. Badges & rounded black pills with crisp outBack pop-in
    data.callouts.forEach((callout, cIdx) => {
      const delay = cIdx * 0.1;
      if (localT < delay) return;
      const cPop = applyEase(clamp01((localT - delay) / 0.32), 'outBack');
      const pt = projection(callout.lonlat);
      if (!pt) return;
      const [cx, cy] = pt;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.75 + 0.25 * cPop, 0.75 + 0.25 * cPop);
      if (callout.variant === 'badge') {
        ctx.fillStyle = '#eb2a24';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-56, -16, 112, 26, 4);
        ctx.fill();
        ctx.stroke();
        drawText(ctx, callout.text.toUpperCase(), 0, 2, {
          size: 13,
          color: '#ffffff',
          align: 'center',
          maxWidth: 102,
          fontFamily: env.fontFamily,
        });
      } else {
        drawLine(ctx, 0, 0, 18, -22);
        ctx.fillStyle = 'rgba(12, 14, 18, 0.92)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-40, -44, 120, 24, 12);
        ctx.fill();
        ctx.stroke();
        drawText(ctx, callout.text, 20, -27, {
          size: 12,
          color: '#ffffff',
          align: 'center',
          maxWidth: 108,
          fontFamily: env.fontFamily,
        });
      }
      ctx.restore();
    });

    // 9. Top/bottom soft documentary vignettes + tilted stacked hook title
    if (layerMode === 'full') {
      const botVig = ctx.createLinearGradient(0, LOGICAL_H - 180, 0, LOGICAL_H);
      botVig.addColorStop(0, 'rgba(6, 12, 24, 0)');
      botVig.addColorStop(1, 'rgba(6, 12, 24, 0.55)');
      ctx.fillStyle = botVig;
      ctx.fillRect(0, LOGICAL_H - 180, LOGICAL_W, 180);
    }

    if (data.hookLines.length > 0) {
      const topVig = ctx.createLinearGradient(0, 0, 0, 260);
      topVig.addColorStop(0, 'rgba(6, 12, 24, 0.68)');
      topVig.addColorStop(1, 'rgba(6, 12, 24, 0)');
      ctx.fillStyle = topVig;
      ctx.fillRect(0, 0, LOGICAL_W, 260);

      const exitFade =
        env.sceneDuration >= 3
          ? clamp01((env.sceneDuration - localT) / 0.55)
          : 1;

      data.hookLines.forEach((line, idx) => {
        const delay = idx * 0.12;
        if (localT < delay) return;
        const p = applyEase(clamp01((localT - delay) / 0.34), 'outBack');
        ctx.save();
        ctx.globalAlpha *= exitFade;
        ctx.translate(LOGICAL_W / 2, 138 + idx * 48);
        ctx.rotate(-0.045);
        ctx.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p);
        drawText(ctx, line.text.toUpperCase(), 0, 0, {
          size: 40,
          color: line.color,
          align: 'center',
          maxWidth: 460,
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
        ctx.restore();
      });
    }

    // 10. Animated bottom stat counter (above caption safe zone)
    if (data.counter && localT >= data.counter.start) {
      const p = clamp01((localT - data.counter.start) / 1.4);
      const eased = applyEase(p, 'inOutCubic');
      const val = Math.round(lerp(data.counter.from, data.counter.to, eased));
      const formatted = val.toLocaleString('en');
      const pop = applyEase(clamp01((localT - data.counter.start) / 0.3), 'outBack');
      ctx.save();
      ctx.translate(LOGICAL_W / 2, 760);
      ctx.scale(0.75 + 0.25 * pop, 0.75 + 0.25 * pop);
      drawText(ctx, `${formatted}${data.counter.suffix}`, 0, 0, {
        size: 52,
        color: '#ffe600',
        align: 'center',
        maxWidth: 460,
        strokeColor: '#000000',
        fontFamily: env.fontFamily,
      });
      if (data.counter.label) {
        drawText(ctx, data.counter.label.toUpperCase(), 0, 26, {
          size: 16,
          color: '#ffffff',
          align: 'center',
          maxWidth: 420,
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
      }
      ctx.restore();
    }

    if (data.isHypothetical && env.whatIfLabel) {
      ctx.save();
      ctx.fillStyle = 'rgba(235, 42, 36, 0.92)';
      ctx.beginPath();
      ctx.roundRect(388, 70, 124, 28, 6);
      ctx.fill();
      drawText(ctx, 'GIẢ ĐỊNH', 450, 90, {
        size: 14,
        color: '#ffffff',
        align: 'center',
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }

    ctx.restore();
  },
};
