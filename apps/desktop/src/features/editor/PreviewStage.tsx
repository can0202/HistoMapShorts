import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EXPORT_H,
  EXPORT_SCALE,
  EXPORT_W,
  LOGICAL_H,
  LOGICAL_W,
  getProjectDuration,
} from '@histomap/core';
import { renderFrame, type CanvasLike } from '@histomap/renderer';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';
import { useSettingsStore } from '../../store/settingsStore.js';
import { MapPolygonOverlay } from './MapPolygonOverlay.js';
import { usePreviewAudio } from './usePreviewAudio.js';

declare global {
  interface Window {
    __draw?: (t: number) => void;
  }
}

export function PreviewStage() {
  const project = useEditorStore((s) => s.project);
  const currentTime = useEditorStore((s) => s.currentTime);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const playbackRate = useEditorStore((s) => s.playbackRate);
  const showSafeArea = useEditorStore((s) => s.showSafeArea);
  const halfRes = useEditorStore((s) => s.halfResolutionPreview);
  const previewAudioEnabled = useEditorStore((s) => s.previewAudioEnabled);
  const previewMusicUrl = useEditorStore((s) => s.previewMusicUrl);
  const previewMusicName = useEditorStore((s) => s.previewMusicName);
  const lang = useEditorStore((s) => s.lang);

  const ttsProvider = useSettingsStore((s) => s.ttsProvider);
  const ttsBaseUrl = useSettingsStore((s) => s.ttsBaseUrl);
  const ttsVoice = useSettingsStore((s) => s.ttsVoice);
  const ttsApiKey = useSettingsStore((s) => s.ttsApiKey);

  const setCurrentTime = useEditorStore((s) => s.setCurrentTime);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const togglePlaying = useEditorStore((s) => s.togglePlaying);
  const setPlaybackRate = useEditorStore((s) => s.setPlaybackRate);
  const toggleSafeArea = useEditorStore((s) => s.toggleSafeArea);
  const toggleHalfResolution = useEditorStore((s) => s.toggleHalfResolution);
  const togglePreviewAudio = useEditorStore((s) => s.togglePreviewAudio);
  const setPreviewMusic = useEditorStore((s) => s.setPreviewMusic);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const [actualFps, setActualFps] = useState<number>(0);
  const [editRegions, setEditRegions] = useState<boolean>(false);
  const totalDuration = getProjectDuration(project);
  const t = getMessages(lang);
  const activeScene =
    project.scenes.find((s) => currentTime >= s.start && currentTime < s.start + s.duration) ??
    project.scenes[0];

  const { voiceSource } = usePreviewAudio({
    activeScene,
    currentTime,
    isPlaying,
    playbackRate,
    enabled: previewAudioEnabled,
    lang: project.meta.lang,
    ttsProvider,
    ttsBaseUrl,
    ttsVoice,
    ttsApiKey,
    musicUrl: previewMusicUrl,
  });

  const canvasW = halfRes ? LOGICAL_W : EXPORT_W;
  const canvasH = halfRes ? LOGICAL_H : EXPORT_H;
  const scale = halfRes ? 1 : EXPORT_SCALE;

  const drawAt = useCallback(
    (tt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderFrame(project, tt, ctx as unknown as CanvasLike, {
        overlays: showSafeArea ? 'safeArea' : 'none',
        scale,
      });
    },
    [project, scale, showSafeArea],
  );

  useEffect(() => {
    window.__draw = (tt: number) => {
      setCurrentTime(tt);
      drawAt(tt);
    };
    return () => {
      delete window.__draw;
    };
  }, [drawAt, setCurrentTime]);

  useEffect(() => {
    drawAt(currentTime);
  }, [currentTime, drawAt]);

  useEffect(() => {
    if (!isPlaying) {
      setActualFps(0);
      return;
    }

    let rafId = 0;
    let last = performance.now();
    let frameCount = 0;
    let fpsWindowStart = last;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      frameCount++;

      if (now - fpsWindowStart >= 500) {
        setActualFps(Math.round((frameCount * 1000) / (now - fpsWindowStart)));
        frameCount = 0;
        fpsWindowStart = now;
      }

      const state = useEditorStore.getState();
      const total = getProjectDuration(state.project);
      let next = state.currentTime + dt * state.playbackRate;
      if (next >= total) {
        next = 0;
      } else if (next < 0) {
        next = Math.max(0, total - 0.05);
      }
      state.setCurrentTime(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying]);

  return (
    <section
      aria-label="Preview"
      className="flex flex-col items-center justify-between bg-neutral-950 p-3 h-full min-h-0"
    >
      <div className="w-full flex items-center justify-between text-xs text-neutral-400">
        <span className="font-mono">
          {canvasW}×{canvasH} · {t.preview.fps}: {isPlaying ? actualFps : project.format.fps}
        </span>
        <div className="flex items-center gap-1.5">
          {activeScene?.template === 'map' && (
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setEditRegions((v) => !v);
              }}
              className={`rounded px-2 py-1 text-xs font-semibold border transition-colors ${
                editRegions
                  ? 'bg-sky-500/20 text-sky-300 border-sky-500'
                  : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:bg-neutral-800'
              }`}
            >
              {t.preview.editRegions}
            </button>
          )}
          <button
            type="button"
            onClick={toggleSafeArea}
            className={`rounded px-2 py-1 text-xs font-semibold border transition-colors ${
              showSafeArea
                ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:bg-neutral-800'
            }`}
          >
            {t.preview.safeArea}
          </button>
          <button
            type="button"
            onClick={togglePreviewAudio}
            className={`rounded px-2 py-1 text-xs font-semibold border transition-colors ${
              previewAudioEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500'
                : 'bg-neutral-900 text-neutral-400 border-neutral-700 hover:bg-neutral-800'
            }`}
          >
            {previewAudioEnabled ? t.preview.audioOn : t.preview.audioOff}
          </button>
          <input
            ref={musicInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setPreviewMusic(URL.createObjectURL(file), file.name);
              }
              e.target.value = '';
            }}
          />
          {previewMusicUrl ? (
            <button
              type="button"
              onClick={() => {
                setPreviewMusic(null, null);
              }}
              title={previewMusicName ?? t.preview.clearMusic}
              className="rounded px-2 py-1 text-xs font-semibold border bg-sky-500/20 text-sky-300 border-sky-500 max-w-28 truncate"
            >
              ♪ {previewMusicName ?? t.preview.clearMusic} ×
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                musicInputRef.current?.click();
              }}
              className="rounded px-2 py-1 text-xs font-semibold border bg-neutral-900 text-neutral-300 border-neutral-700 hover:bg-neutral-800"
            >
              {t.preview.pickMusic}
            </button>
          )}
          <button
            type="button"
            onClick={toggleHalfResolution}
            className={`rounded px-2 py-1 text-xs font-semibold border transition-colors ${
              halfRes
                ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:bg-neutral-800'
            }`}
          >
            {t.preview.halfRes}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 py-2 flex items-center justify-center w-full">
        <div className="relative h-full max-h-[62vh] aspect-[9/16] rounded-xl overflow-hidden border border-neutral-800 shadow-2xl bg-black">
          <canvas
            ref={canvasRef}
            width={canvasW}
            height={canvasH}
            data-testid="preview-canvas"
            aria-label={project.meta.title}
            className="w-full h-full block"
          />
          {editRegions && activeScene?.template === 'map' && (
            <MapPolygonOverlay
              sceneId={activeScene.id}
              data={activeScene.data}
              localT={Math.max(0, currentTime - activeScene.start)}
              onDone={() => {
                setEditRegions(false);
              }}
            />
          )}
        </div>
      </div>

      <div className="w-full max-w-md flex flex-col gap-1.5">
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaybackRate(-2);
              setPlaying(true);
            }}
            className="rounded px-2 py-1 text-xs font-mono bg-neutral-900 border border-neutral-700 text-neutral-300 hover:bg-neutral-800"
            title="J"
          >
            « J
          </button>
          <button
            type="button"
            data-testid="play-pause-btn"
            onClick={() => {
              setPlaybackRate(1);
              togglePlaying();
            }}
            className="rounded px-4 py-1 text-xs font-bold bg-amber-500 text-neutral-950 hover:bg-amber-400"
          >
            {isPlaying ? t.preview.pause : t.preview.play}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaybackRate(2);
              setPlaying(true);
            }}
            className="rounded px-2 py-1 text-xs font-mono bg-neutral-900 border border-neutral-700 text-neutral-300 hover:bg-neutral-800"
            title="L"
          >
            L »
          </button>
          <span className="text-xs font-mono text-neutral-300 ml-2">
            {currentTime.toFixed(2)}s / {totalDuration.toFixed(1)}s
          </span>
        </div>
        <p className="text-[11px] text-center text-neutral-500">
          {t.preview.shortcuts} ({playbackRate}x)
          {voiceSource === 'tts'
            ? ` · ${t.preview.voiceTts} (${ttsProvider})`
            : voiceSource === 'loading'
              ? ` · ${t.preview.voiceLoading}`
              : voiceSource === 'browser'
                ? ` · ${t.preview.voiceBrowser}`
                : voiceSource === 'no-vi-voice'
                  ? ` · ${t.preview.voiceNoVi}`
                  : ''}
        </p>
      </div>
    </section>
  );
}
