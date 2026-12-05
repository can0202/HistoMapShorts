import {
  EXPORT_SCALE,
  LOGICAL_H,
  LOGICAL_W,
  getProjectDuration,
  type Project,
} from '@histomap/core';
import { renderFrame, type CanvasLike } from '@histomap/renderer';
import { invoke } from '@tauri-apps/api/core';

export interface ExportProgress {
  frame: number;
  totalFrames: number;
  percent: number;
  elapsedMs: number;
  etaMs: number;
}

export interface ExportVideoOptions {
  project: Project;
  outputPath: string;
  fps: 30 | 60;
  scale?: number;
  ffmpegPath?: string;
  signal?: AbortSignal;
  onProgress?: (progress: ExportProgress) => void;
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function canvasToJpegBytes(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  quality = 0.92,
): Promise<Uint8Array> {
  if ('convertToBlob' in canvas) {
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return new Uint8Array(await blob.arrayBuffer());
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode canvas frame to JPEG'));
      },
      'image/jpeg',
      quality,
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Renders every frame of `project` at `fps` and streams raw JPEG bytes to the Rust FFmpeg sidecar.
 */
export async function exportProjectToMp4(opts: ExportVideoOptions): Promise<string> {
  if (!isTauriRuntime()) {
    throw new Error('Video export requires the Tauri desktop runtime (pnpm dev).');
  }

  const { project, outputPath, fps, ffmpegPath, signal, onProgress } = opts;
  const scale = opts.scale ?? EXPORT_SCALE;
  const width = LOGICAL_W * scale;
  const height = LOGICAL_H * scale;
  const duration = getProjectDuration(project);
  const totalFrames = Math.max(1, Math.round(duration * fps));

  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(width, height)
      : Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context for export.');
  }

  await invoke('start_video_export', {
    outputPath,
    fps,
    ffmpegPath: ffmpegPath?.trim() ? ffmpegPath.trim() : null,
  });

  const startedAt = performance.now();

  try {
    for (let k = 0; k < totalFrames; k++) {
      if (signal?.aborted) {
        await invoke('cancel_video_export');
        throw new Error('Export cancelled.');
      }

      const t = k / fps;
      renderFrame(project, t, ctx as unknown as CanvasLike, {
        overlays: 'none',
        scale,
      });

      const jpegBytes = await canvasToJpegBytes(canvas, 0.92);
      await invoke('push_video_frame', jpegBytes);

      const elapsedMs = performance.now() - startedAt;
      const done = k + 1;
      const msPerFrame = elapsedMs / done;
      const etaMs = Math.max(0, msPerFrame * (totalFrames - done));
      onProgress?.({
        frame: done,
        totalFrames,
        percent: Math.round((done / totalFrames) * 100),
        elapsedMs,
        etaMs,
      });
    }

    return await invoke<string>('finish_video_export');
  } catch (err) {
    await invoke('cancel_video_export').catch(() => undefined);
    throw err;
  }
}
