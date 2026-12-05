import { useRef, useState } from 'react';
import { validateProject } from '@histomap/core';
import { DEFAULT_DISPUTED_AREAS } from '@histomap/data';
import {
  AnthropicScriptProvider,
  generateSourcesTxt,
  type MetaSuggestion,
} from '@histomap/providers';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';
import { useSettingsStore } from '../../store/settingsStore.js';
import { exportProjectToMp4, isTauriRuntime, type ExportProgress } from './exportLoop.js';

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
}

function formatMs(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m)}:${String(s).padStart(2, '0')}`;
}

export function ExportDialog({ open, onClose }: ExportDialogProps) {
  const project = useEditorStore((s) => s.project);
  const lang = useEditorStore((s) => s.lang);
  const t = getMessages(lang);

  const ttsProvider = useSettingsStore((s) => s.ttsProvider);
  const ttsBaseUrl = useSettingsStore((s) => s.ttsBaseUrl);
  const ttsVoice = useSettingsStore((s) => s.ttsVoice);
  const ttsApiKey = useSettingsStore((s) => s.ttsApiKey);
  const anthropicApiKey = useSettingsStore((s) => s.anthropicApiKey);
  const anthropicModel = useSettingsStore((s) => s.anthropicModel);
  const defaultFfmpeg = useSettingsStore((s) => s.ffmpegPath);

  const [fps, setFps] = useState<30 | 60>(30);
  const [scale, setScale] = useState<number>(2);
  const [outputPath, setOutputPath] = useState<string>('histomap-export.mp4');
  const [ffmpegPath, setFfmpegPath] = useState<string>(defaultFfmpeg);
  const [includeVoice, setIncludeVoice] = useState<boolean>(false);
  const [includeSubtitles, setIncludeSubtitles] = useState<boolean>(true);
  const [musicPath, setMusicPath] = useState<string>('');
  const [musicVolume, setMusicVolume] = useState<number>(0.2);
  const [overrideBlocking, setOverrideBlocking] = useState<boolean>(false);
  const [metaLoading, setMetaLoading] = useState<boolean>(false);
  const [metaSuggestion, setMetaSuggestion] = useState<MetaSuggestion | null>(null);

  const [exporting, setExporting] = useState<boolean>(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [donePath, setDonePath] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  if (!open) return null;

  const blockingIssues = validateProject(project, DEFAULT_DISPUTED_AREAS).filter(
    (i) => i.blockingExport,
  );
  const exportBlocked = blockingIssues.length > 0 && !overrideBlocking;

  const handleDownloadSources = () => {
    const txt = generateSourcesTxt(project);
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sources.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSuggestMeta = async () => {
    if (!anthropicApiKey.trim()) {
      setError(t.ai.missingKeyGuide);
      return;
    }
    setError(null);
    setMetaLoading(true);
    try {
      const provider = new AnthropicScriptProvider({
        apiKey: anthropicApiKey,
        model: anthropicModel,
      });
      setMetaSuggestion(await provider.suggestMeta(project, { lang }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setMetaLoading(false);
    }
  };

  const handleStart = async () => {
    setError(null);
    setDonePath(null);
    setExporting(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resultPath = await exportProjectToMp4({
        project,
        outputPath,
        fps,
        scale,
        ffmpegPath,
        includeVoice,
        includeSubtitles,
        musicPath,
        musicVolume,
        ttsProvider,
        ttsBaseUrl,
        ttsVoice,
        ttsApiKey,
        signal: controller.signal,
        onProgress: (p) => {
          setProgress(p);
        },
      });
      setDonePath(resultPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.export.title}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-neutral-700 bg-neutral-900 p-5 space-y-4 shadow-2xl text-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-neutral-100">{t.export.title}</h2>
          <button
            type="button"
            disabled={exporting}
            onClick={onClose}
            className="rounded px-2 py-1 text-neutral-400 hover:bg-neutral-800 disabled:opacity-40"
          >
            ×
          </button>
        </div>

        {!isTauriRuntime() && (
          <div className="rounded border border-amber-700/60 bg-amber-950/50 p-2.5 text-amber-200">
            {t.export.tauriRequired}
          </div>
        )}

        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-neutral-300">{t.export.outputPath}</span>
            <input
              type="text"
              disabled={exporting}
              value={outputPath}
              onChange={(e) => {
                setOutputPath(e.target.value);
              }}
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-neutral-300">{t.export.resolution}</span>
              <select
                disabled={exporting}
                value={scale}
                onChange={(e) => {
                  setScale(Number(e.target.value));
                }}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
              >
                <option value={2}>1080×1920 (Full HD 9:16)</option>
                <option value={1}>540×960 (Draft)</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-neutral-300">{t.export.fps}</span>
              <select
                disabled={exporting}
                value={fps}
                onChange={(e) => {
                  setFps(Number(e.target.value) === 60 ? 60 : 30);
                }}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
              >
                <option value={30}>30 fps</option>
                <option value={60}>60 fps</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-4 pt-1">
            <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                disabled={exporting || ttsProvider === 'none'}
                checked={includeVoice}
                onChange={(e) => {
                  setIncludeVoice(e.target.checked);
                }}
                className="accent-amber-500"
              />
              <span>
                {t.export.includeVoice} ({ttsProvider})
              </span>
            </label>

            <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                disabled={exporting}
                checked={includeSubtitles}
                onChange={(e) => {
                  setIncludeSubtitles(e.target.checked);
                }}
                className="accent-amber-500"
              />
              <span>{t.export.includeSubtitles}</span>
            </label>
          </div>

          <div className="grid grid-cols-[1fr_90px] gap-2">
            <label className="block space-y-1">
              <span className="text-neutral-300">{t.export.musicPath}</span>
              <input
                type="text"
                disabled={exporting}
                value={musicPath}
                placeholder="C:\music\epic.mp3"
                onChange={(e) => {
                  setMusicPath(e.target.value);
                }}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-neutral-300">{t.export.musicVolume}</span>
              <input
                type="number"
                min={0}
                max={1}
                step={0.05}
                disabled={exporting}
                value={musicVolume}
                onChange={(e) => {
                  setMusicVolume(Number(e.target.value) || 0.2);
                }}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-neutral-300">{t.export.ffmpegPath}</span>
            <input
              type="text"
              disabled={exporting}
              value={ffmpegPath}
              placeholder="ffmpeg (PATH)"
              onChange={(e) => {
                setFfmpegPath(e.target.value);
              }}
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
            />
          </label>
        </div>

        {progress && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-neutral-300 font-mono">
              <span>
                [{progress.phase}] {progress.frame}/{progress.totalFrames} ({progress.percent}%)
              </span>
              <span>ETA: {formatMs(progress.etaMs)}</span>
            </div>
            <div className="h-2 rounded-full bg-neutral-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${String(progress.percent)}%` }}
              />
            </div>
            {progress.warnings.length > 0 && (
              <div className="rounded border border-amber-700/60 bg-amber-950/40 p-2 text-amber-200 space-y-0.5">
                {progress.warnings.map((w, i) => (
                  <div key={i}>! {w}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded border border-red-700/60 bg-red-950/60 p-2.5 text-red-200">
            {error}
          </div>
        )}

        {donePath && (
          <div className="rounded border border-emerald-700/60 bg-emerald-950/60 p-2.5 text-emerald-200 break-all">
            {t.export.done}: {donePath}
          </div>
        )}

        {blockingIssues.length > 0 && (
          <div className="rounded border border-red-700/60 bg-red-950/50 p-2.5 text-red-200 space-y-1.5">
            <div className="font-bold">
              {t.export.blockingTitle} ({blockingIssues.length})
            </div>
            <label className="flex items-center gap-2 text-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={overrideBlocking}
                onChange={(e) => {
                  setOverrideBlocking(e.target.checked);
                }}
                className="accent-red-500"
              />
              <span>{t.export.overrideBlocking}</span>
            </label>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSources}
            className="rounded bg-neutral-800 px-2.5 py-1.5 font-semibold text-neutral-200 hover:bg-neutral-700"
          >
            {t.export.downloadSources}
          </button>
          <button
            type="button"
            disabled={metaLoading}
            onClick={() => {
              void handleSuggestMeta();
            }}
            className="rounded bg-neutral-800 px-2.5 py-1.5 font-semibold text-amber-300 hover:bg-neutral-700 disabled:opacity-40"
          >
            {metaLoading ? t.ai.generating : t.export.suggestMeta}
          </button>
        </div>

        {metaSuggestion && (
          <div className="rounded border border-neutral-700 bg-neutral-950 p-2.5 space-y-1">
            <div className="font-bold text-neutral-100">{metaSuggestion.title}</div>
            <div className="text-neutral-300">{metaSuggestion.description}</div>
            <div className="text-sky-300">{metaSuggestion.hashtags.join(' ')}</div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          {exporting ? (
            <button
              type="button"
              onClick={handleCancel}
              className="rounded bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-500"
            >
              {t.export.cancel}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded bg-neutral-800 px-3 py-1.5 font-semibold text-neutral-200 hover:bg-neutral-700"
              >
                {t.export.close}
              </button>
              <button
                type="button"
                disabled={exportBlocked}
                data-testid="start-export-btn"
                onClick={() => {
                  void handleStart();
                }}
                className="rounded bg-amber-500 px-3 py-1.5 font-bold text-neutral-950 hover:bg-amber-400 disabled:opacity-40"
              >
                {t.export.start}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
