import type { ActorKind, ActorPose } from '@histomap/core';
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

export interface ActorDrawParams extends StickmanDrawParams {
  kind?: ActorKind;
}

/**
 * Draws a stylized historical horse or mounted cavalry actor anchored at hooves `(x, y)`.
 * Faces right (`+x`) by default and mirrors cleanly when `flip` is true.
 */
export function drawHorseActor(
  ctx: CanvasLike,
  params: StickmanDrawParams & { withRider: boolean },
): void {
  const { x, y, height: h, phase, pose, color, flip = false, withRider } = params;

  ctx.save();
  if (flip) {
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-x, 0);
  }

  const isGallop = pose === 'gallop' || pose === 'run';
  const isWalk = pose === 'walk' || pose === 'push';
  const isIdle = pose === 'idle' || pose === 'point';
  const isFall = pose === 'fall';

  // Scale horse body so total height matches `h` with or without rider
  const horseH = withRider ? h * 0.72 : h;
  const speedAmp = isGallop ? 1 : isWalk ? 0.58 : 0.08;
  const bob = isFall
    ? h * 0.14
    : isGallop
      ? -Math.abs(Math.sin(phase)) * horseH * 0.075
      : isWalk
        ? -Math.abs(Math.sin(phase)) * horseH * 0.025
        : Math.sin(phase * 0.4) * horseH * 0.008;
  const pitch = isFall ? 0.24 : isGallop ? Math.sin(phase) * 0.09 - 0.04 : 0;

  ctx.translate(x, y + bob);
  if (pitch !== 0) {
    ctx.rotate(pitch);
  }

  const bodyY = -horseH * 0.5;
  const barrelLen = horseH * 0.82;
  const hipX = -barrelLen * 0.44;
  const shX = barrelLen * 0.38;
  const legStroke = Math.max(2, horseH * 0.072);

  // Helper to draw an articulated 2-segment horse leg
  const drawHorseLeg = (
    originX: number,
    originY: number,
    swingAngle: number,
    kneeBend: number,
    alpha: number,
  ) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = legStroke;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const upperLen = horseH * 0.27;
    const lowerLen = horseH * 0.25;
    const kx = originX + Math.sin(swingAngle) * upperLen;
    const ky = originY + Math.cos(swingAngle) * upperLen;
    const fx = kx + Math.sin(swingAngle - kneeBend) * lowerLen;
    const fy = Math.min(0, ky + Math.cos(swingAngle - kneeBend) * lowerLen);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.restore();
  };

  // Far-side legs (drawn slightly translucent behind body for depth)
  const phFarFront = phase + (isGallop ? 0.65 : Math.PI);
  const phFarBack = phase + (isGallop ? Math.PI + 0.55 : 0);
  drawHorseLeg(
    hipX + horseH * 0.05,
    bodyY + horseH * 0.06,
    isIdle ? -0.06 : Math.sin(phFarBack) * 0.55 * speedAmp,
    isIdle ? 0.08 : Math.max(0, Math.cos(phFarBack)) * 0.5 * speedAmp,
    0.62,
  );
  drawHorseLeg(
    shX - horseH * 0.04,
    bodyY + horseH * 0.06,
    isIdle ? 0.08 : Math.sin(phFarFront) * 0.62 * speedAmp,
    isIdle ? 0.06 : Math.max(0, -Math.cos(phFarFront)) * 0.58 * speedAmp,
    0.62,
  );

  // Flowing tail
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, horseH * 0.075);
  ctx.lineCap = 'round';
  const tailWave = isIdle ? Math.sin(phase * 0.7) * horseH * 0.04 : Math.sin(phase * 1.4) * horseH * 0.08;
  ctx.beginPath();
  ctx.moveTo(hipX - horseH * 0.06, bodyY - horseH * 0.05);
  ctx.bezierCurveTo(
    hipX - horseH * 0.34,
    bodyY - horseH * 0.04 + tailWave * 0.4,
    hipX - horseH * 0.48,
    bodyY + horseH * 0.14 + tailWave,
    hipX - horseH * 0.54,
    bodyY + horseH * 0.28 + tailWave,
  );
  ctx.stroke();

  // Horse torso / barrel + chest + hindquarters
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(hipX - horseH * 0.08, bodyY - horseH * 0.11);
  ctx.bezierCurveTo(
    hipX + barrelLen * 0.25,
    bodyY - horseH * 0.08,
    shX - barrelLen * 0.2,
    bodyY - horseH * 0.12,
    shX + horseH * 0.08,
    bodyY - horseH * 0.14,
  );
  // Chest curve
  ctx.bezierCurveTo(
    shX + horseH * 0.22,
    bodyY - horseH * 0.04,
    shX + horseH * 0.18,
    bodyY + horseH * 0.14,
    shX - horseH * 0.02,
    bodyY + horseH * 0.13,
  );
  // Belly
  ctx.bezierCurveTo(
    0,
    bodyY + horseH * 0.15,
    hipX + horseH * 0.12,
    bodyY + horseH * 0.14,
    hipX - horseH * 0.06,
    bodyY + horseH * 0.1,
  );
  // Haunch
  ctx.bezierCurveTo(
    hipX - horseH * 0.18,
    bodyY + horseH * 0.03,
    hipX - horseH * 0.17,
    bodyY - horseH * 0.08,
    hipX - horseH * 0.08,
    bodyY - horseH * 0.11,
  );
  ctx.closePath();
  ctx.fill();

  // Neck + Head + Muzzle + Ears
  const headBob = isGallop ? Math.sin(phase) * horseH * 0.03 : isIdle ? Math.sin(phase * 0.5) * horseH * 0.015 : 0;
  const neckTopX = shX + horseH * 0.28;
  const neckTopY = bodyY - horseH * 0.39 + headBob;
  const muzzleX = neckTopX + horseH * 0.24;
  const muzzleY = neckTopY + horseH * 0.17;

  ctx.beginPath();
  ctx.moveTo(shX - horseH * 0.02, bodyY - horseH * 0.1);
  ctx.lineTo(neckTopX - horseH * 0.05, neckTopY - horseH * 0.04);
  // Ears
  ctx.lineTo(neckTopX + horseH * 0.01, neckTopY - horseH * 0.14);
  ctx.lineTo(neckTopX + horseH * 0.06, neckTopY - horseH * 0.04);
  // Bridge of nose to muzzle
  ctx.lineTo(muzzleX, muzzleY - horseH * 0.03);
  ctx.lineTo(muzzleX - horseH * 0.05, muzzleY + horseH * 0.06);
  // Jaw back to chest
  ctx.lineTo(neckTopX + horseH * 0.02, neckTopY + horseH * 0.11);
  ctx.lineTo(shX + horseH * 0.14, bodyY + horseH * 0.05);
  ctx.closePath();
  ctx.fill();

  // Mane strokes along neck crest
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, horseH * 0.055);
  ctx.beginPath();
  ctx.moveTo(shX - horseH * 0.04, bodyY - horseH * 0.13);
  ctx.lineTo(neckTopX - horseH * 0.09, neckTopY - horseH * 0.02);
  ctx.stroke();

  // Near-side legs
  const phNearFront = phase + (isGallop ? 0 : 0);
  const phNearBack = phase + (isGallop ? Math.PI : Math.PI);
  drawHorseLeg(
    hipX,
    bodyY + horseH * 0.07,
    isIdle ? 0.04 : Math.sin(phNearBack) * 0.58 * speedAmp,
    isIdle ? 0.05 : Math.max(0, Math.cos(phNearBack)) * 0.54 * speedAmp,
    1,
  );
  drawHorseLeg(
    shX,
    bodyY + horseH * 0.07,
    isIdle ? -0.04 : Math.sin(phNearFront) * 0.65 * speedAmp,
    isIdle ? 0.04 : Math.max(0, -Math.cos(phNearFront)) * 0.62 * speedAmp,
    1,
  );

  if (withRider) {
    // Saddle blanket
    const seatX = -horseH * 0.04;
    const seatY = bodyY - horseH * 0.09;
    ctx.fillStyle = '#b3261e';
    ctx.beginPath();
    ctx.roundRect(seatX - horseH * 0.14, seatY - horseH * 0.02, horseH * 0.28, horseH * 0.15, 3);
    ctx.fill();
    ctx.strokeStyle = '#e2b04a';
    ctx.lineWidth = Math.max(1, horseH * 0.022);
    ctx.stroke();

    // Rider (proportions scaled to h)
    const rScale = h * 0.54;
    const lean = isFall ? -rScale * 0.28 : isGallop ? rScale * 0.18 : rScale * 0.06;
    const rHipX = seatX;
    const rHipY = seatY - rScale * 0.02;
    const rNkX = rHipX + lean;
    const rNkY = rHipY - rScale * 0.44;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, rScale * 0.1);

    // Rider torso
    drawLine(ctx, rHipX, rHipY, rNkX, rNkY);
    // Rider leg gripping flank + stirrup
    const kneeX = rHipX + rScale * 0.14;
    const kneeY = rHipY + rScale * 0.2;
    drawLine(ctx, rHipX, rHipY, kneeX, kneeY);
    drawLine(ctx, kneeX, kneeY, kneeX - rScale * 0.06, kneeY + rScale * 0.18);

    // Rider arms: reins + spear/pointing lance
    const rShX = rNkX;
    const rShY = rNkY + rScale * 0.07;
    // Rein arm toward horse neck
    drawLine(ctx, rShX, rShY, neckTopX - horseH * 0.12, neckTopY + horseH * 0.18);
    // Rein line
    ctx.save();
    ctx.lineWidth = Math.max(1, rScale * 0.03);
    ctx.globalAlpha *= 0.75;
    drawLine(ctx, neckTopX - horseH * 0.12, neckTopY + horseH * 0.18, muzzleX - horseH * 0.08, muzzleY);
    ctx.restore();

    // Weapon / pointing arm + lance
    if (pose === 'point' || isGallop) {
      const handX = rShX + rScale * 0.26;
      const handY = rShY - (isGallop ? rScale * 0.06 : rScale * 0.12);
      drawLine(ctx, rShX, rShY, handX, handY);
      // Forward angled cavalry spear
      ctx.save();
      ctx.lineWidth = Math.max(1.5, rScale * 0.045);
      const tipX = handX + rScale * 0.55;
      const tipY = handY - rScale * 0.25;
      drawLine(ctx, handX - rScale * 0.35, handY + rScale * 0.16, tipX, tipY);
      ctx.restore();
    } else {
      const handX = rShX + rScale * 0.16;
      const handY = rShY + rScale * 0.1;
      drawLine(ctx, rShX, rShY, handX, handY);
    }

    // Rider head + helmet dome
    const headX = rNkX + (isGallop ? rScale * 0.03 : 0);
    const headY = rNkY - rScale * 0.12;
    const headR = rScale * 0.13;
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    // Subtle conical steppe helmet peak
    ctx.beginPath();
    ctx.moveTo(headX - headR * 1.15, headY - headR * 0.15);
    ctx.lineTo(headX, headY - headR * 1.55);
    ctx.lineTo(headX + headR * 1.15, headY - headR * 0.15);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws an actor (`stickman`, `cavalry`, or `horse`) anchored at feet/hooves `(x, y)`.
 */
export function drawActor(ctx: CanvasLike, params: ActorDrawParams): void {
  const kind = params.kind ?? 'stickman';
  if (kind === 'cavalry') {
    drawHorseActor(ctx, { ...params, withRider: true });
    return;
  }
  if (kind === 'horse') {
    drawHorseActor(ctx, { ...params, withRider: false });
    return;
  }
  drawStickman(ctx, params);
}

/**
 * Draws an articulated stickman anchored at feet `(x, y)` with total height `height`.
 * Ported from `man()` in reference/player.html and extended to all poses.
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
  const isRun = pose === 'run' || pose === 'gallop';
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
