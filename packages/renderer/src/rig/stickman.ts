import type { ActorPose } from '@histomap/core';
import type { CanvasLike } from '../canvas.js';

export function drawLine(ctx: CanvasLike, x1: number, y1: number, x2: number, y2: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export interface StickmanDrawParams {
  x: number;
  y: number;
  height: number;
  phase: number;
  pose: ActorPose;
  color: string;
  flip?: boolean;
}

/**
 * Draws an articulated stickman anchored at feet `(x, y)` with total height `height`.
 * Ported from `man()` in reference/player.html and extended to all 6 poses.
 */
export function drawStickman(ctx: CanvasLike, params: StickmanDrawParams): void {
  const { x, y, height: h, phase, pose, color, flip = false } = params;

  ctx.save();
  if (flip) {
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-x, 0);
  }

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.075;

  const s = Math.sin(phase);

  if (pose === 'fall') {
    // Fallen / stumbling posture tilted forward
    const hipX = x - h * 0.1;
    const hipY = y - h * 0.25;
    const nkX = x + h * 0.35;
    const nkY = y - h * 0.38;
    drawLine(ctx, hipX, hipY, nkX, nkY);
    drawLine(ctx, hipX, hipY, x - h * 0.38, y - h * 0.05);
    drawLine(ctx, hipX, hipY, x - h * 0.22, y);
    drawLine(ctx, nkX, nkY + h * 0.03, x + h * 0.55, y - h * 0.12);
    drawLine(ctx, nkX, nkY + h * 0.03, x + h * 0.45, y - h * 0.05);
    ctx.beginPath();
    ctx.arc(nkX + h * 0.1, nkY - h * 0.06, h * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const isPush = pose === 'push';
  const isRun = pose === 'run';
  const isIdle = pose === 'idle';
  const isPoint = pose === 'point';

  const lean = isPush ? h * 0.16 : isRun ? h * 0.12 : 0;
  const hipX = x;
  const hipY = y - h * 0.45;
  const nkX = x + lean;
  const nkY = y - h * 0.78;

  // Torso
  drawLine(ctx, hipX, hipY, nkX, nkY);

  // Legs
  const stride = isIdle || isPoint ? 0.04 : isPush ? 0.12 : isRun ? 0.3 : 0.22;
  const legLift = isIdle || isPoint || isPush ? 0 : Math.max(0, -s) * h * (isRun ? 0.14 : 0.08);
  drawLine(ctx, hipX, hipY, x + s * h * stride + (isPush ? h * 0.1 : 0), y);
  drawLine(ctx, hipX, hipY, x - s * h * stride - (isPush ? h * 0.05 : 0), y - legLift);

  // Arms
  const shX = nkX;
  const shY = nkY + h * 0.05;
  if (isPush) {
    drawLine(ctx, shX, shY, x + h * 0.42, y - h * 0.6);
    drawLine(ctx, shX, shY + h * 0.03, x + h * 0.42, y - h * 0.52);
  } else if (isPoint) {
    drawLine(ctx, shX, shY, x + h * 0.36, y - h * 0.74);
    drawLine(ctx, shX, shY, x - h * 0.14, y - h * 0.48);
  } else if (isIdle) {
    const sway = Math.sin(phase * 0.5) * h * 0.03;
    drawLine(ctx, shX, shY, x - h * 0.14, y - h * 0.42 + sway);
    drawLine(ctx, shX, shY, x + h * 0.14, y - h * 0.42 - sway);
  } else {
    const armSwing = isRun ? 0.28 : 0.2;
    drawLine(ctx, shX, shY, x - s * h * armSwing, y - h * 0.4);
    drawLine(ctx, shX, shY, x + s * h * armSwing, y - h * 0.4);
  }

  // Head
  ctx.beginPath();
  ctx.arc(nkX + (isPush ? h * 0.04 : 0), nkY - h * 0.12, h * 0.11, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
