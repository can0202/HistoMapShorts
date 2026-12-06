import {
  LOGICAL_H,
  LOGICAL_W,
  applyEase,
  clamp01,
  evaluateKeyframes,
  lerp,
  type DioramaCharacter,
  type DioramaTemplateData,
} from '@histomap/core';
import type { CanvasLike } from '../canvas.js';
import { drawLine } from '../rig/stickman.js';
import { drawText } from '../text.js';
import type { TemplateModule } from './types.js';

function drawCloud(ctx: CanvasLike, x: number, y: number, sc: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-20, 4, 18, 0, Math.PI * 2);
  ctx.arc(0, -6, 24, 0, Math.PI * 2);
  ctx.arc(22, 4, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoosterMascot(
  ctx: CanvasLike,
  x: number,
  y: number,
  sc: number,
  phase: number,
  flip: boolean,
): void {
  const bob = Math.sin(phase) * 3;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(sc, sc);

  // Ground drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.roundRect(-28, -5, 56, 10, 5);
  ctx.fill();

  ctx.translate(0, bob);

  // Orange legs
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 4;
  drawLine(ctx, -8, -14, -8, -2);
  drawLine(ctx, 8, -14, 8, -2);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 3;
  drawLine(ctx, -8, -14, -8, -2);
  drawLine(ctx, 8, -14, 8, -2);

  // Dark red tail feathers
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-18, -32);
  ctx.lineTo(-42, -52);
  ctx.lineTo(-34, -30);
  ctx.lineTo(-44, -22);
  ctx.lineTo(-18, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream rounded body + head
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(0, -34, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(4, -64, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Red rooster comb
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-4, -82, 7, 0, Math.PI * 2);
  ctx.arc(4, -85, 8, 0, Math.PI * 2);
  ctx.arc(12, -80, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wing
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(-6, -32, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Orange beak + red wattle
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(20, -66);
  ctx.lineTo(32, -62);
  ctx.lineTo(20, -57);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(18, -53, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive wide cartoon eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(11, -67, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(12, -67, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawChibiActor(
  ctx: CanvasLike,
  ch: DioramaCharacter,
  x: number,
  y: number,
  phase: number,
  flip: boolean,
): void {
  const bob = Math.sin(phase) * 2.5;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(ch.scale, ch.scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.beginPath();
  ctx.roundRect(-24, -5, 48, 9, 4);
  ctx.fill();

  ctx.translate(0, bob);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';

  // Stick legs
  drawLine(ctx, -6, -20, -8, 0);
  drawLine(ctx, 6, -20, 8, 0);

  // Outfit body
  const bodyColor =
    ch.avatar === 'chibi_soldier'
      ? '#b91c1c'
      : ch.avatar === 'chibi_scholar'
        ? '#1d4ed8'
        : '#f8fafc';
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-14, -48, 28, 30, 8);
  ctx.fill();
  ctx.stroke();

  // Arms
  drawLine(ctx, -14, -40, -22, -26);
  drawLine(ctx, 14, -40, 22, -26);

  // Oversized round chibi head
  ctx.fillStyle = '#fde2c8';
  ctx.beginPath();
  ctx.arc(0, -68, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheek blush
  ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.arc(-9, -63, 4, 0, Math.PI * 2);
  ctx.arc(11, -63, 4, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(-6, -69, 2.6, 0, Math.PI * 2);
  ctx.arc(8, -69, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Helmet / hair accent
  if (ch.avatar === 'chibi_soldier') {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -73, 22, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Red plume
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-5, -104, 10, 12, 4);
    ctx.fill();
    ctx.stroke();
  } else if (ch.avatar === 'chibi_scholar') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-18, -94, 36, 10, 3);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export const dioramaTemplate: TemplateModule<DioramaTemplateData> = {
  draw(ctx, data, localT, env) {
    // 1. Backdrop (meadow, twilight battlefield, or deep blueprint tech grid)
    if (data.backdrop === 'blueprint_grid') {
      const g = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      g.addColorStop(0, '#124ba8');
      g.addColorStop(1, '#0b2f70');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      ctx.strokeStyle = 'rgba(103, 232, 249, 0.2)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= LOGICAL_W; x += 36) {
        drawLine(ctx, x, 0, x, LOGICAL_H);
      }
      for (let y = 0; y <= LOGICAL_H; y += 36) {
        drawLine(ctx, 0, y, LOGICAL_W, y);
      }
    } else {
      const isTwilight = data.backdrop === 'twilight';
      const sky = ctx.createLinearGradient(0, 0, 0, 520);
      if (isTwilight) {
        sky.addColorStop(0, '#6d688a');
        sky.addColorStop(1, '#d99b78');
      } else {
        sky.addColorStop(0, '#78aad0');
        sky.addColorStop(1, '#b6d6eb');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGICAL_W, 520);

      // Distant mountains
      ctx.fillStyle = isTwilight ? '#5b5361' : '#69727d';
      ctx.beginPath();
      ctx.moveTo(0, 480);
      ctx.lineTo(95, 325);
      ctx.lineTo(205, 430);
      ctx.lineTo(340, 305);
      ctx.lineTo(465, 420);
      ctx.lineTo(LOGICAL_W, 345);
      ctx.lineTo(LOGICAL_W, 520);
      ctx.lineTo(0, 520);
      ctx.closePath();
      ctx.fill();

      // Foreground meadow / path diorama stage
      const ground = ctx.createLinearGradient(0, 480, 0, LOGICAL_H);
      ground.addColorStop(0, isTwilight ? '#7a9136' : '#66b833');
      ground.addColorStop(1, isTwilight ? '#4c5f1f' : '#3d7c1c');
      ctx.fillStyle = ground;
      ctx.fillRect(0, 480, LOGICAL_W, LOGICAL_H - 480);

      // Winding dirt path
      ctx.fillStyle = '#c7a579';
      ctx.beginPath();
      ctx.moveTo(0, 690);
      ctx.bezierCurveTo(180, 620, 340, 740, LOGICAL_W, 645);
      ctx.lineTo(LOGICAL_W, 745);
      ctx.bezierCurveTo(340, 835, 180, 710, 0, 775);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Diorama Props
    for (const prop of data.props) {
      ctx.save();
      if (prop.kind === 'cloud') {
        drawCloud(ctx, prop.x + Math.sin(env.globalT * 0.4) * 6, prop.y, prop.scale);
      } else if (prop.kind === 'tent') {
        ctx.translate(prop.x, prop.y);
        ctx.scale(prop.scale, prop.scale);
        ctx.fillStyle = '#efe0b8';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-30, 0);
        ctx.lineTo(0, -42);
        ctx.lineTo(30, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (prop.kind === 'fort') {
        ctx.translate(prop.x, prop.y);
        ctx.scale(prop.scale, prop.scale);
        ctx.fillStyle = '#9ca3af';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-38, -56, 76, 56);
        ctx.strokeRect(-38, -56, 76, 56);
        ctx.fillStyle = '#4b5563';
        ctx.fillRect(-12, -28, 24, 28);
      } else if (prop.kind === 'ship') {
        ctx.translate(prop.x, prop.y);
        ctx.scale(prop.scale, prop.scale);
        ctx.fillStyle = '#78350f';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-40, -14);
        ctx.lineTo(40, -14);
        ctx.lineTo(26, 4);
        ctx.lineTo(-26, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-4, -56, 28, 36);
        ctx.strokeRect(-4, -56, 28, 36);
      } else if (prop.kind === 'tree') {
        ctx.translate(prop.x, prop.y);
        ctx.scale(prop.scale, prop.scale);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-5, -26, 10, 26);
        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -38, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (prop.label) {
        drawText(ctx, prop.label, prop.x, prop.y + 18, {
          size: 13,
          color: '#ffffff',
          align: 'center',
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
      }
      ctx.restore();
    }

    // 3. Glowing yellow tactical lines along terrain
    for (const line of data.tacticalLines) {
      const span = Math.max(0.001, line.end - line.start);
      const prog = applyEase(clamp01((localT - line.start) / span), 'inOut');
      if (prog <= 0 || line.points.length < 2) continue;

      const count = Math.max(2, Math.ceil(line.points.length * prog));
      const slice = line.points.slice(0, count);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = line.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 12;
      ctx.beginPath();
      slice.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Characters (Nguyễn Văn Kê rooster mascot + chibi actors)
    for (const ch of data.characters) {
      const pos = evaluateKeyframes(
        ch.track,
        localT,
        (a, b, k) => ({
          x: lerp(a.x, b.x, k),
          y: lerp(a.y, b.y, k),
          flip: k < 0.5 ? a.flip : b.flip,
        }),
        { x: ch.x, y: ch.y, flip: ch.flip },
      );

      const phase = env.globalT * 6;
      if (ch.avatar === 'rooster') {
        drawRoosterMascot(ctx, pos.x, pos.y, ch.scale, phase, pos.flip);
      } else {
        drawChibiActor(ctx, ch, pos.x, pos.y, phase, pos.flip);
      }

      if (ch.bubble !== 'none') {
        const bx = pos.x + 28 * ch.scale;
        const by = pos.y - 98 * ch.scale;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawText(ctx, ch.bubble, bx, by + 6, {
          size: 16,
          color: '#dc2626',
          align: 'center',
          fontFamily: env.fontFamily,
        });
      }

      if (ch.label) {
        drawText(ctx, ch.label, pos.x, pos.y + 20, {
          size: 14,
          color: '#ffffff',
          align: 'center',
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
      }
    }

    // 5. Stamp badge (CÓ THẬT / GIẢ ĐỊNH)
    const stampText = data.stamp?.text ?? (data.isHypothetical && env.whatIfLabel ? 'GIẢ ĐỊNH' : null);
    const stampStart = data.stamp?.start ?? 0.6;
    if (stampText && localT >= stampStart) {
      const pop = applyEase(clamp01((localT - stampStart) / 0.25), 'outBack');
      ctx.save();
      ctx.translate(390, 170);
      ctx.rotate(-0.16);
      ctx.scale(0.8 + 0.2 * pop, 0.8 + 0.2 * pop);
      ctx.strokeStyle = data.stamp?.color ?? '#e11d38';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-84, -24, 168, 48, 8);
      ctx.fill();
      ctx.stroke();
      drawText(ctx, stampText.toUpperCase(), 0, 9, {
        size: 24,
        color: data.stamp?.color ?? '#e11d38',
        align: 'center',
        maxWidth: 150,
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }

    // 6. Green reward / tactic counter pill
    if (data.rewardPill && localT >= data.rewardPill.start) {
      const pop = applyEase(clamp01((localT - data.rewardPill.start) / 0.3), 'outBack');
      ctx.save();
      ctx.translate(LOGICAL_W / 2, 130);
      ctx.scale(0.75 + 0.25 * pop, 0.75 + 0.25 * pop);
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-95, -20, 190, 40, 20);
      ctx.fill();
      ctx.stroke();
      drawText(ctx, data.rewardPill.text, 0, 7, {
        size: 18,
        color: '#ffffff',
        align: 'center',
        maxWidth: 170,
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }

    // 7. Signature Nguyễn Văn Kê lower-center bold yellow/white outlined punch subtitle
    if (data.punchSubtitle && data.punchSubtitle.words.length > 0) {
      const words = data.punchSubtitle.words;
      let fontSize = 32;
      ctx.font = `900 ${String(fontSize)}px ${env.fontFamily}`;
      const fullText = words.map((w) => w.text).join(' ');
      const measuredTotal = ctx.measureText(fullText).width;
      if (measuredTotal > 450 && measuredTotal > 0) {
        fontSize *= 450 / measuredTotal;
        ctx.font = `900 ${String(fontSize)}px ${env.fontFamily}`;
      }
      const spaceW = ctx.measureText(' ').width;
      const wordWidths = words.map((w) => ctx.measureText(w.text).width);
      const totalW =
        wordWidths.reduce((sum, w) => sum + w, 0) + spaceW * Math.max(0, words.length - 1);
      let cursorX = LOGICAL_W / 2 - totalW / 2;

      words.forEach((w, idx) => {
        const wWidth = wordWidths[idx] ?? 0;
        drawText(ctx, w.text, cursorX, 768, {
          size: fontSize,
          color: w.highlight ? '#ffe042' : '#ffffff',
          align: 'left',
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
        cursorX += wWidth + spaceW;
      });
    }
  },
};
