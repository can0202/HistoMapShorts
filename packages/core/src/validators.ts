import type { BBox, LonLat, Project, Scene } from './schema.js';
import { getProjectDuration } from './schema.js';

export type ValidationSeverity = 'error' | 'warning';

export type ValidationCode =
  | 'DURATION_TOO_LONG'
  | 'DURATION_OVER_60S'
  | 'MISSING_HYPOTHETICAL_LABEL'
  | 'UNVERIFIED_CLAIM'
  | 'LOW_CONFIDENCE_CLAIM'
  | 'NARRATION_TOO_LONG'
  | 'DISPUTED_AREA_INTERSECTION';

export interface DisputedZoneCheckInput {
  id: string;
  name: string;
  bbox: BBox;
  note: string;
}

export interface ValidationIssue {
  code: ValidationCode;
  severity: ValidationSeverity;
  blockingExport: boolean;
  sceneId?: string;
  message: string;
}

/** Average Vietnamese speech rate in words per second (~3.3 wps). */
export const VI_WORDS_PER_SEC = 3.3;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function estimateNarrationDurationSec(text: string, wordsPerSec = VI_WORDS_PER_SEC): number {
  const words = countWords(text);
  if (words === 0) return 0;
  return words / wordsPerSec;
}

function pointInBBox(lonlat: LonLat, bbox: BBox): boolean {
  const [lon, lat] = lonlat;
  const [minLon, minLat, maxLon, maxLat] = bbox;
  return lon >= minLon && lon <= maxLon && lat >= minLat && lat <= maxLat;
}

function extractCoordinates(coords: unknown, out: LonLat[]): void {
  if (!Array.isArray(coords)) return;
  if (coords.length >= 2 && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    out.push([coords[0], coords[1]]);
    return;
  }
  for (const item of coords) {
    extractCoordinates(item, out);
  }
}

function collectSceneLonLats(scene: Scene): LonLat[] {
  if (scene.template !== 'map' && scene.template !== 'terra') return [];
  const pts: LonLat[] = [];
  if (scene.template === 'map') {
    for (const marker of scene.data.markers) {
      pts.push(marker.lonlat);
    }
    for (const arrow of scene.data.arrows) {
      pts.push(...arrow.path);
    }
  } else {
    for (const corridor of scene.data.corridors) {
      pts.push(...corridor.path);
    }
    for (const callout of scene.data.callouts) {
      pts.push(callout.lonlat);
    }
  }
  for (const region of scene.data.regions) {
    if ('coordinates' in region.geometry) {
      extractCoordinates(region.geometry.coordinates, pts);
    }
  }
  return pts;
}

export function validateProject(
  project: Project,
  disputedAreas: readonly DisputedZoneCheckInput[] = [],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const totalDuration = getProjectDuration(project);

  if (totalDuration > 90) {
    issues.push({
      code: 'DURATION_TOO_LONG',
      severity: 'error',
      blockingExport: true,
      message: `Total project duration (${totalDuration.toFixed(1)}s) exceeds 90s maximum.`,
    });
  } else if (totalDuration > 60) {
    issues.push({
      code: 'DURATION_OVER_60S',
      severity: 'warning',
      blockingExport: false,
      message: `Total project duration (${totalDuration.toFixed(1)}s) exceeds recommended 60s short limit.`,
    });
  }

  for (const scene of project.scenes) {
    const estimatedSec = estimateNarrationDurationSec(scene.narration.text);
    if (estimatedSec > scene.duration + 0.3) {
      issues.push({
        code: 'NARRATION_TOO_LONG',
        severity: 'warning',
        blockingExport: false,
        sceneId: scene.id,
        message: `Scene "${scene.id}" narration (~${estimatedSec.toFixed(1)}s) exceeds scene duration (${scene.duration.toFixed(1)}s).`,
      });
    }

    if (scene.data.isHypothetical) {
      const hasStamp = scene.template === 'map' && Boolean(scene.data.stamp?.text);
      if (!project.disclosures.whatIfLabel && !hasStamp) {
        issues.push({
          code: 'MISSING_HYPOTHETICAL_LABEL',
          severity: 'warning',
          blockingExport: true,
          sceneId: scene.id,
          message: `Hypothetical scene "${scene.id}" requires the "GIẢ ĐỊNH" disclosure label.`,
        });
      }
    }

    for (const claim of scene.narration.claims) {
      if (claim.confidence === 'low') {
        issues.push({
          code: 'LOW_CONFIDENCE_CLAIM',
          severity: 'warning',
          blockingExport: true,
          sceneId: scene.id,
          message: `Low-confidence claim in "${scene.id}": "${claim.text}"`,
        });
      }
      if (!claim.verifiedByUser) {
        issues.push({
          code: 'UNVERIFIED_CLAIM',
          severity: 'warning',
          blockingExport: true,
          sceneId: scene.id,
          message: `Unverified claim in "${scene.id}": "${claim.text}"`,
        });
      }
    }

    if (disputedAreas.length > 0) {
      const points = collectSceneLonLats(scene);
      for (const area of disputedAreas) {
        if (points.some((pt) => pointInBBox(pt, area.bbox))) {
          issues.push({
            code: 'DISPUTED_AREA_INTERSECTION',
            severity: 'warning',
            blockingExport: false,
            sceneId: scene.id,
            message: `Scene "${scene.id}" intersects disputed area "${area.name}": ${area.note}`,
          });
        }
      }
    }
  }

  return issues;
}
