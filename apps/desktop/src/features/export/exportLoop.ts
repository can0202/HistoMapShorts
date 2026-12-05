import {
  EXPORT_SCALE,
  LOGICAL_H,
  LOGICAL_W,
  computeSceneStarts,
  getProjectDuration,
  type Project,
} from '@histomap/core';
import {
  MemoryVoiceCache,
  PiperVoiceProvider,
  VieneuVoiceProvider,
  alignSceneNarration,
  computeVoiceCacheKey,
  type VoiceProvider,
} from '@histomap/providers';
import { renderFrame, type CanvasLike } from '@histomap/renderer';
import { invoke } from '@tauri-apps/api/core';
import type { TtsProviderId } from '../../store/settingsStore.js';

export interface ExportProgress {
  phase: 'tts' | 'frames' | 'mixing';
  frame: number;
  totalFrames: number;
  percent: number;
  elapsedMs: number;
  etaMs: number;
  warnings: string[];
}

export interface ExportVideoOptions {
  project: Project;
  outputPath: string;
  fps: 30 | 60;
  scale?: number;
  ffmpegPath?: string;
  includeVoice?: boolean;
  includeSubtitles?: boolean;
  musicPath?: string;
  musicVolume?: number;
  ttsProvider?: TtsProviderId;
  ttsBaseUrl?: string;
  ttsVoice?: string;
  ttsApiKey?: string;
  signal?: AbortSignal;
  onProgress?: (progress: ExportProgress) => void;
}

const SESSION_VOICE_CACHE = new MemoryVoiceCache();

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function createVoiceProvider(opts: ExportVideoOptions): VoiceProvider | null {
  const kind = opts.ttsProvider ?? 'vieneu';
  if (kind === 'none') return null;
  if (kind === 'piper') {
    return new PiperVoiceProvider({ baseUrl: opts.ttsBaseUrl });
  }
  return new VieneuVoiceProvider({
    baseUrl: opts.ttsBaseUrl,
    apiKey: opts.ttsApiKey,
  });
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
 * Synthesizes optional TTS voiceover, renders frames to silent MP4, and mixes voice + music via FFmpeg.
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
  const warnings: string[] = [];

  const normalizedScenes = computeSceneStarts(project.scenes);
  const renderProject: Project =
    opts.includeSubtitles === false
      ? {
          ...project,
          scenes: normalizedScenes.map((s) => ({
            ...s,
            caption: '',
            narration: { ...s.narration, text: '' },
          })),
        }
      : { ...project, scenes: normalizedScenes };

  const voiceTracks: Array<{ path: string; start_sec: number }> = [];
  const voiceDurations: Record<string, number> = {};

  if (opts.includeVoice) {
    const provider = createVoiceProvider(opts);
    const voiceId = opts.ttsVoice ?? 'Binh';
    if (provider) {
      onProgress?.({
        phase: 'tts',
        frame: 0,
        totalFrames,
        percent: 0,
        elapsedMs: 0,
        etaMs: 0,
        warnings,
      });

      for (const scene of normalizedScenes) {
        if (signal?.aborted) throw new Error('Export cancelled.');
        const text = scene.narration.text.trim();
        if (!text) continue;

        const key = computeVoiceCacheKey(provider.id, voiceId, text);
        let synth = SESSION_VOICE_CACHE.get(key);
        if (!synth) {
          synth = await provider.synthesize(text, voiceId, { signal });
          SESSION_VOICE_CACHE.set(key, synth);
        }

        voiceDurations[scene.id] = synth.durationSec;
        const cachedPath = await invoke<string>('save_cached_audio', synth.audioBytes, {
          headers: {
            'x-cache-key': synth.cacheKey,
            'x-ext': synth.format,
          },
        }).catch(() => invoke<string>('save_cached_audio', synth.audioBytes));
        voiceTracks.push({ path: cachedPath, start_sec: scene.start });
      }

      const { timings } = alignSceneNarration(normalizedScenes, voiceDurations);
      for (const t of timings) {
        if (t.exceedsScene) {
          warnings.push(
            `Scene "${t.sceneId}" voice (${t.voiceDurationSec.toFixed(1)}s) > duration (${t.sceneDurationSec.toFixed(1)}s).`,
          );
        }
      }
    }
  }

  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(width, height)
      : Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context for export.');
  }

  const hasAudio = voiceTracks.length > 0 || Boolean(opts.musicPath?.trim());
  const silentTempPath = hasAudio ? `${outputPath}.silent.mp4` : outputPath;

  await invoke('start_video_export', {
    outputPath: silentTempPath,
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
      renderFrame(renderProject, t, ctx as unknown as CanvasLike, {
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
        phase: 'frames',
        frame: done,
        totalFrames,
        percent: Math.round((done / totalFrames) * 100),
        elapsedMs,
        etaMs,
        warnings,
      });
    }

    await invoke<string>('finish_video_export');

    if (!hasAudio) {
      return outputPath;
    }

    onProgress?.({
      phase: 'mixing',
      frame: totalFrames,
      totalFrames,
      percent: 99,
      elapsedMs: performance.now() - startedAt,
      etaMs: 1000,
      warnings,
    });

    return await invoke<string>('mix_video_audio', {
      silentVideoPath: silentTempPath,
      outputPath,
      voiceTracks,
      music: opts.musicPath?.trim()
        ? { path: opts.musicPath.trim(), volume: opts.musicVolume ?? 0.2 }
        : null,
      durationSec: duration,
      ffmpegPath: ffmpegPath?.trim() ? ffmpegPath.trim() : null,
    });
  } catch (err) {
    await invoke('cancel_video_export').catch(() => undefined);
    throw err;
  }
}
