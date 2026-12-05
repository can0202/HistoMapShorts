import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MONGOL_SAMPLE_PROJECT,
  SUPPORTED_LANGS,
  getProjectDuration,
  validateProject,
} from '@histomap/core';
import { DEFAULT_DISPUTED_AREAS } from '@histomap/data';
import { ExportDialog } from './features/export/ExportDialog.js';
import { PreviewStage } from './features/editor/PreviewStage.js';
import { TopicDialog } from './features/projects/TopicDialog.js';
import { WelcomeModal } from './features/projects/WelcomeModal.js';
import { SettingsDialog } from './features/settings/SettingsDialog.js';
import { SceneListPanel } from './features/editor/SceneListPanel.js';
import { ValidatorBanner } from './features/editor/ValidatorBanner.js';
import { InspectorPanel } from './features/inspector/InspectorPanel.js';
import {
  AUTOSAVE_STORAGE_KEY,
  parseHmproj,
  serializeHmproj,
} from './features/projects/projectIO.js';
import { TimelineBar } from './features/timeline/TimelineBar.js';
import { getMessages } from './i18n/index.js';
import { useEditorStore } from './store/editorStore.js';
import { useSettingsStore } from './store/settingsStore.js';

export function App() {
  const project = useEditorStore((s) => s.project);
  const lang = useEditorStore((s) => s.lang);
  const isDirty = useEditorStore((s) => s.isDirty);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);

  const mutateProject = useEditorStore((s) => s.mutateProject);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const loadProject = useEditorStore((s) => s.loadProject);
  const newProject = useEditorStore((s) => s.newProject);
  const markSaved = useEditorStore((s) => s.markSaved);
  const setLang = useEditorStore((s) => s.setLang);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [autosaveCandidate, setAutosaveCandidate] = useState<string | null>(null);
  const [ioError, setIoError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [topicOpen, setTopicOpen] = useState<boolean>(false);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(false);

  useEffect(() => {
    void useSettingsStore.getState().loadSecretsFromKeychain();
  }, []);

  const t = getMessages(lang);
  const issues = useMemo(() => validateProject(project, DEFAULT_DISPUTED_AREAS), [project]);

  // Check for autosaved recovery on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      if (saved) {
        setAutosaveCandidate(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Autosave every 30s and on page unload
  useEffect(() => {
    const persistAutosave = () => {
      try {
        const state = useEditorStore.getState();
        if (state.isDirty) {
          window.localStorage.setItem(AUTOSAVE_STORAGE_KEY, serializeHmproj(state.project));
        }
      } catch {
        // Ignore storage quota errors
      }
    };

    const timer = window.setInterval(persistAutosave, 30_000);
    window.addEventListener('beforeunload', persistAutosave);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('beforeunload', persistAutosave);
    };
  }, []);

  // Global keyboard shortcuts (Space, ArrowLeft/Right, J/K/L, Ctrl+Z, Ctrl+Y)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isEditingText) return;
        e.preventDefault();
        if (e.shiftKey) {
          useEditorStore.getState().redo();
        } else {
          useEditorStore.getState().undo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isEditingText) return;
        e.preventDefault();
        useEditorStore.getState().redo();
        return;
      }

      if (isEditingText) return;

      const store = useEditorStore.getState();
      const frameStep = 1 / Math.max(1, store.project.format.fps);
      const total = getProjectDuration(store.project);

      if (e.code === 'Space') {
        e.preventDefault();
        store.setPlaybackRate(1);
        store.togglePlaying();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        store.setPlaying(false);
        store.setCurrentTime(Math.max(0, store.currentTime - frameStep));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        store.setPlaying(false);
        store.setCurrentTime(Math.min(total, store.currentTime + frameStep));
      } else if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        store.setPlaybackRate(-2);
        store.setPlaying(true);
      } else if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        store.setPlaying(false);
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        store.setPlaybackRate(2);
        store.setPlaying(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSaveHmproj = () => {
    const json = serializeHmproj(project);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug = project.meta.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `${safeSlug || 'project'}.hmproj`;
    a.click();
    URL.revokeObjectURL(url);
    try {
      window.localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    markSaved();
  };

  const handleOpenHmprojFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseHmproj(text);
      setIoError(null);
      loadProject(parsed, true);
    } catch (err) {
      setIoError(err instanceof Error ? err.message : 'Invalid .hmproj file');
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-neutral-950 text-neutral-100 flex flex-col">
      {/* Top Toolbar */}
      <header className="border-b border-neutral-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-neutral-900/90">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-black tracking-tight">{t.app.name}</span>
          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 border border-amber-500/30">
            {t.app.milestone}
          </span>
          <input
            type="text"
            aria-label={t.toolbar.projectTitle}
            data-testid="project-title-input"
            value={project.meta.title}
            onChange={(e) => {
              const title = e.target.value;
              mutateProject((draft) => {
                draft.meta.title = title;
              });
            }}
            className="rounded bg-neutral-950 border border-neutral-700 px-2 py-1 text-xs text-neutral-100 w-48 focus-visible:outline-2 focus-visible:outline-amber-400"
          />
          <span
            className={`text-[11px] font-semibold ${
              isDirty ? 'text-amber-300' : 'text-emerald-400'
            }`}
          >
            {isDirty ? t.app.unsaved : t.app.saved}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setWelcomeOpen(true);
            }}
            className="rounded px-2.5 py-1 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
          >
            {t.toolbar.welcome}
          </button>

          <button
            type="button"
            data-testid="new-project-btn"
            onClick={() => {
              newProject();
            }}
            className="rounded px-2.5 py-1 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
          >
            {t.toolbar.newProject}
          </button>

          <button
            type="button"
            data-testid="ai-topic-btn"
            onClick={() => {
              setTopicOpen(true);
            }}
            className="rounded px-2.5 py-1 text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white"
          >
            {t.toolbar.aiTopic}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".hmproj,.json"
            data-testid="open-hmproj-input"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleOpenHmprojFile(file);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => {
              fileInputRef.current?.click();
            }}
            className="rounded px-2.5 py-1 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
          >
            {t.toolbar.openHmproj}
          </button>

          <button
            type="button"
            data-testid="save-hmproj-btn"
            onClick={handleSaveHmproj}
            className="rounded px-2.5 py-1 text-xs font-bold bg-amber-500 text-neutral-950 hover:bg-amber-400"
          >
            {t.toolbar.saveHmproj}
          </button>

          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={() => {
              setSettingsOpen(true);
            }}
            className="rounded px-2.5 py-1 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
          >
            {t.toolbar.settings}
          </button>

          <button
            type="button"
            data-testid="open-export-btn"
            onClick={() => {
              setExportOpen(true);
            }}
            className="rounded px-2.5 py-1 text-xs font-bold bg-emerald-500 text-neutral-950 hover:bg-emerald-400"
          >
            {t.toolbar.exportMp4}
          </button>

          <button
            type="button"
            onClick={() => {
              loadProject(structuredClone(MONGOL_SAMPLE_PROJECT), true);
            }}
            className="rounded px-2.5 py-1 text-xs font-semibold bg-neutral-950 border border-neutral-700 hover:bg-neutral-800 text-neutral-200"
          >
            {t.toolbar.loadSample}
          </button>

          <div className="h-4 w-px bg-neutral-700 mx-1" />

          <button
            type="button"
            data-testid="undo-btn"
            disabled={!canUndo}
            onClick={undo}
            className="rounded px-2 py-1 text-xs font-semibold bg-neutral-950 border border-neutral-700 disabled:opacity-35 hover:bg-neutral-800"
          >
            {t.toolbar.undo}
          </button>
          <button
            type="button"
            data-testid="redo-btn"
            disabled={!canRedo}
            onClick={redo}
            className="rounded px-2 py-1 text-xs font-semibold bg-neutral-950 border border-neutral-700 disabled:opacity-35 hover:bg-neutral-800"
          >
            {t.toolbar.redo}
          </button>

          <div className="h-4 w-px bg-neutral-700 mx-1" />

          {SUPPORTED_LANGS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setLang(code);
              }}
              className={`rounded px-2 py-1 text-[11px] font-bold ${
                lang === code
                  ? 'bg-amber-500 text-neutral-950'
                  : 'bg-neutral-950 text-neutral-300 border border-neutral-700'
              }`}
            >
              {t.nav[code]}
            </button>
          ))}
        </div>
      </header>

      {autosaveCandidate && (
        <div className="px-4 py-1.5 bg-amber-950/60 border-b border-amber-700/60 flex items-center justify-between text-xs text-amber-200">
          <span>{t.app.autosaveFound}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                try {
                  loadProject(parseHmproj(autosaveCandidate), false);
                } catch {
                  // Ignore corrupt autosave
                }
                setAutosaveCandidate(null);
              }}
              className="rounded bg-amber-500 px-2.5 py-0.5 font-bold text-neutral-950"
            >
              {t.app.restoreAutosave}
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
                } catch {
                  // Ignore
                }
                setAutosaveCandidate(null);
              }}
              className="rounded border border-amber-600 px-2 py-0.5"
            >
              {t.app.dismiss}
            </button>
          </div>
        </div>
      )}

      {ioError && (
        <div className="px-4 py-1.5 bg-red-950/70 border-b border-red-700 text-xs text-red-200 flex items-center justify-between">
          <span>{ioError}</span>
          <button
            type="button"
            onClick={() => {
              setIoError(null);
            }}
            className="underline"
          >
            {t.app.dismiss}
          </button>
        </div>
      )}

      {/* 3-Column Editor Body */}
      <div className="flex-1 min-h-0 grid grid-cols-[270px_1fr_320px]">
        <SceneListPanel issues={issues} />
        <PreviewStage />
        <InspectorPanel />
      </div>

      {/* Bottom Timeline & Validator */}
      <TimelineBar />
      <ValidatorBanner issues={issues} />
      <ExportDialog
        open={exportOpen}
        onClose={() => {
          setExportOpen(false);
        }}
      />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
        }}
      />
      <TopicDialog
        open={topicOpen}
        onClose={() => {
          setTopicOpen(false);
        }}
      />
      <WelcomeModal
        open={welcomeOpen}
        onClose={() => {
          setWelcomeOpen(false);
        }}
        onOpenAiTopic={() => {
          setTopicOpen(true);
        }}
        onOpenHmproj={() => {
          fileInputRef.current?.click();
        }}
      />
    </div>
  );
}
