import { z } from 'zod';

/** Logical canvas width in pixels (9:16 portrait). */
export const LOGICAL_W = 540;

/** Logical canvas height in pixels (9:16 portrait). */
export const LOGICAL_H = 960;

/** Export scale factor from logical canvas to 1080x1920 output. */
export const EXPORT_SCALE = 2;

/** Target output video width in pixels. */
export const EXPORT_W = LOGICAL_W * EXPORT_SCALE;

/** Target output video height in pixels. */
export const EXPORT_H = LOGICAL_H * EXPORT_SCALE;

/** Default output frame rate. */
export const DEFAULT_FPS = 30;

/**
 * Safe area inset ratios for 9:16 short-form platforms (TikTok / Shorts / Reels).
 * Keeps captions and key text clear of platform UI overlays.
 */
export const SAFE_AREA_RATIO = {
  top: 0.12,
  bottom: 0.2,
  right: 0.15,
  left: 0.05,
} as const;

/** Safe area bounding box in logical 540x960 coordinates. */
export const SAFE_AREA_LOGICAL = {
  x: Math.round(LOGICAL_W * SAFE_AREA_RATIO.left),
  y: Math.round(LOGICAL_H * SAFE_AREA_RATIO.top),
  width: Math.round(LOGICAL_W * (1 - SAFE_AREA_RATIO.left - SAFE_AREA_RATIO.right)),
  height: Math.round(LOGICAL_H * (1 - SAFE_AREA_RATIO.top - SAFE_AREA_RATIO.bottom)),
} as const;

export const AppLangSchema = z.enum(['vi', 'en']);
export type AppLang = z.infer<typeof AppLangSchema>;

export const SUPPORTED_LANGS: readonly AppLang[] = ['vi', 'en'];
