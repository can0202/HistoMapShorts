import { LOGICAL_H, LOGICAL_W, SAFE_AREA_LOGICAL } from '@histomap/core';
import type { CanvasLike } from './canvas.js';

export interface DrawTextOptions {
  size: number;
  color: string;
  align?: 'left' | 'right' | 'center';
  maxWidth?: number;
  strokeColor?: string;
  fontWeight?: number;
  fontFamily?: string;
}

const DEFAULT_FONT_FAMILY = '"Be Vietnam Pro", Impact, sans-serif';

/**
 * Draws text with automatic width-fitting and optional rounded outline stroke.
 * Ported from `txt()` in reference/player.html.
 */
export function drawText(
  ctx: CanvasLike,
  text: string,
  x: number,
  y: number,
  opts: DrawTextOptions,
): void {
  const family = opts.fontFamily ?? DEFAULT_FONT_FAMILY;
  const weight = opts.fontWeight ?? 900;
  let size = opts.size;

  ctx.font = `${String(weight)} ${String(size)}px ${family}`;
  const measured = ctx.measureText(text).width;
  if (opts.maxWidth && measured > opts.maxWidth && measured > 0) {
    size *= opts.maxWidth / measured;
    ctx.font = `${String(weight)} ${String(size)}px ${family}`;
  }

  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = 'alphabetic';

  if (opts.strokeColor) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Soft deterministic shadow behind bold outlined map typography
    ctx.save();
    ctx.globalAlpha *= 0.42;
    ctx.lineWidth = size * 0.2;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(text, x, y + Math.max(1.5, size * 0.06));
    ctx.restore();

    ctx.lineWidth = size * 0.17;
    ctx.strokeStyle = opts.strokeColor;
    ctx.strokeText(text, x, y);
  }

  ctx.fillStyle = opts.color;
  ctx.fillText(text, x, y);
}

export interface CaptionStyleOptions {
  fontSize?: number;
  bgColor?: string;
  textColor?: string;
  fontFamily?: string;
}

/**
 * Draws the bottom subtitle pill inside the safe area.
 * Matches `caption()` in reference/player.html.
 */
export function drawCaption(ctx: CanvasLike, text: string, style: CaptionStyleOptions = {}): void {
  if (!text.trim()) return;
  const fontSize = style.fontSize ?? 21;
  const bgColor = style.bgColor ?? 'rgba(0,0,0,0.72)';
  const textColor = style.textColor ?? '#ffffff';
  const family = style.fontFamily ?? DEFAULT_FONT_FAMILY;

  ctx.font = `900 ${String(fontSize)}px ${family}`;
  const maxBoxW = Math.min(500, SAFE_AREA_LOGICAL.width + 68);
  const w = Math.min(maxBoxW, ctx.measureText(text).width + 36);
  const x = LOGICAL_W / 2 - w / 2;
  const y = 872;
  const h = 46;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();

  drawText(ctx, text, LOGICAL_W / 2, 903, {
    size: fontSize,
    color: textColor,
    align: 'center',
    maxWidth: w - 30,
    fontFamily: family,
  });
}

/**
 * Draws preview-only safe area guide overlay (TikTok / Shorts UI zones).
 */
export function drawSafeAreaOverlay(ctx: CanvasLike): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 70, 70, 0.14)';
  // Top 12%
  ctx.fillRect(0, 0, LOGICAL_W, SAFE_AREA_LOGICAL.y);
  // Bottom 20%
  const bottomY = SAFE_AREA_LOGICAL.y + SAFE_AREA_LOGICAL.height;
  ctx.fillRect(0, bottomY, LOGICAL_W, LOGICAL_H - bottomY);
  // Left 5%
  ctx.fillRect(0, SAFE_AREA_LOGICAL.y, SAFE_AREA_LOGICAL.x, SAFE_AREA_LOGICAL.height);
  // Right 15%
  const rightX = SAFE_AREA_LOGICAL.x + SAFE_AREA_LOGICAL.width;
  ctx.fillRect(rightX, SAFE_AREA_LOGICAL.y, LOGICAL_W - rightX, SAFE_AREA_LOGICAL.height);

  ctx.strokeStyle = 'rgba(255, 196, 64, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    SAFE_AREA_LOGICAL.x,
    SAFE_AREA_LOGICAL.y,
    SAFE_AREA_LOGICAL.width,
    SAFE_AREA_LOGICAL.height,
  );
  ctx.restore();
}
