import {
  LOGICAL_H,
  LOGICAL_W,
  applyEase,
  evaluateKeyframes,
  lerp,
  type SplitPanel,
  type SplitTemplateData,
} from '@histomap/core';
import type { CanvasLike } from '../canvas.js';
import { drawActor, drawLine } from '../rig/stickman.js';
import { drawText } from '../text.js';
import type { RenderEnv, TemplateModule } from './types.js';

interface ThemePalette {
  topBg: string;
  botBg: string;
  spot: string;
  accent: string;
  boulderFill: string;
}

const PALETTES: Record<SplitPanel['theme'], ThemePalette> = {
  red: {
    topBg: '#4a0c12',
    botBg: '#140406',
    spot: 'rgba(255, 60, 50, 0.35)',
    accent: '#ff4d3d',
    boulderFill: '#5b1a1a',
  },
  gold: {
    topBg: '#4a3410',
    botBg: '#140e04',
    spot: 'rgba(255, 200, 90, 0.30)',
    accent: '#ffc247',
    boulderFill: '#6b4a14',
  },
  blue: {
    topBg: '#0c234a',
    botBg: '#040a14',
    spot: 'rgba(80, 160, 255, 0.32)',
    accent: '#4da6ff',
    boulderFill: '#1a385b',
  },
};

function formatPropLabel(panel: SplitPanel, progress: number): string {
  if (panel.propLabel.mode === 'text') {
    return panel.propLabel.text ?? '';
  }
  const from = panel.propLabel.from ?? 0;
  const to = panel.propLabel.to ?? 0;
  const val = Math.round(lerp(from, to, applyEase(progress * 1.3, 'inOut')));
  const formatted =
    panel.propLabel.format === 'dot'
      ? val.toLocaleString('en').replace(/,/g, '.')
      : panel.propLabel.format === 'comma'
        ? val.toLocaleString('en')
        : String(val);
  return `${panel.propLabel.prefix ?? ''}${formatted}`;
}

function drawPanel(
  ctx: CanvasLike,
  y0: number,
  h: number,
  panel: SplitPanel,
  localT: number,
  env: RenderEnv,
): void {
  const pal = PALETTES[panel.theme];
  const progress = evaluateKeyframes(
    panel.progress,
    localT,
    lerp,
    Math.min(1, localT / Math.max(0.001, env.sceneDuration)),
  );

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, LOGICAL_W, h);
  ctx.clip();

  const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, pal.topBg);
  g.addColorStop(1, pal.botBg);
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, LOGICAL_W, h);

  // Spotlight
  const sg = ctx.createLinearGradient(0, y0, 0, y0 + h);
  sg.addColorStop(0, pal.spot);
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(150, y0);
  ctx.lineTo(400, y0);
  ctx.lineTo(540, y0 + h);
  ctx.lineTo(60, y0 + h);
  ctx.fill();

  // Inclined ramp + pushing stickmen + boulder
  ctx.save();
  ctx.translate(-20, y0 + h - 55);
  ctx.rotate(-0.3);
  ctx.fillStyle = '#0b0708';
  ctx.fillRect(-100, 0, 900, 400);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  drawLine(ctx, -100, 0, 800, 0);

  const radius = 52;
  const isRed = panel.theme === 'red';
  const u = isRed
    ? 70 + 60 * applyEase(progress, 'inOut') + Math.sin(env.globalT * 5) * 4
    : 70 + 250 * applyEase(progress, 'inOut');
  const bx = u + 70 + radius * 0.2;

  panel.actors.forEach((actor, idx) => {
    const offsetX = idx === 0 ? u : u - 42 * idx;
    drawActor(ctx, {
      kind: actor.kind,
      x: offsetX,
      y: 0,
      height: actor.height,
      phase: env.globalT * (isRed ? 4 : 7) + idx * 1.5,
      pose: actor.pose,
      color: actor.color,
      flip: actor.flip,
    });
  });

  if (panel.prop === 'boulder') {
    ctx.save();
    ctx.translate(bx, -radius);
    ctx.rotate(bx / radius);
    ctx.fillStyle = pal.boulderFill;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0008';
    ctx.lineWidth = 2;
    drawLine(ctx, -20, -30, 0, -5);
    drawLine(ctx, 0, -5, 22, -20);
    drawLine(ctx, 0, -5, -6, 28);
    ctx.restore();

    const label = formatPropLabel(panel, progress);
    if (label) {
      drawText(ctx, label, bx, -radius + 7, {
        size: isRed ? 20 : 26,
        color: pal.accent,
        align: 'center',
        maxWidth: radius * 1.9,
        strokeColor: '#000000',
        fontFamily: env.fontFamily,
      });
    }
  }
  ctx.restore();

  // Panel headings
  drawText(ctx, panel.heading, 14, y0 + 96, {
    size: 54,
    color: '#ffffff',
    align: 'left',
    maxWidth: 300,
    fontFamily: env.fontFamily,
  });
  if (panel.sub) {
    drawText(ctx, panel.sub, 16, y0 + 122, {
      size: 18,
      color: pal.accent,
      align: 'left',
      maxWidth: 300,
      fontFamily: env.fontFamily,
    });
  }

  ctx.restore();
}

export const splitTemplate: TemplateModule<SplitTemplateData> = {
  draw(ctx, data, localT, env) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    drawPanel(ctx, 0, 478, data.top, localT, env);
    drawPanel(ctx, 482, 478, data.bottom, localT, env);

    if (data.vsBadge) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(270, 480, 24, 0, Math.PI * 2);
      ctx.fill();
      drawText(ctx, 'VS', 270, 488, {
        size: 22,
        color: '#ffffff',
        align: 'center',
        fontFamily: env.fontFamily,
      });
    }

    if (data.banner) {
      drawText(ctx, data.banner, 270, 24, {
        size: 15,
        color: '#ffffff',
        align: 'center',
        maxWidth: 500,
        fontFamily: env.fontFamily,
      });
    }

    if (data.isHypothetical && env.whatIfLabel) {
      ctx.save();
      ctx.fillStyle = 'rgba(179, 38, 30, 0.9)';
      ctx.beginPath();
      ctx.roundRect(388, 36, 124, 28, 6);
      ctx.fill();
      drawText(ctx, 'GIẢ ĐỊNH', 450, 56, {
        size: 14,
        color: '#ffffff',
        align: 'center',
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }
  },
};
