import { useState } from 'react';
import type { Scene } from '@histomap/core';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';
import { useSettingsStore } from '../../store/settingsStore.js';
import { resolveConfiguredScriptProvider } from './scriptProviderFactory.js';

export function AssistantPanel() {
  const scenes = useEditorStore((s) => s.project.scenes);
  const selectedSceneId = useEditorStore((s) => s.selectedSceneId);
  const lang = useEditorStore((s) => s.lang);
  const replaceScene = useEditorStore((s) => s.replaceScene);

  const settings = useSettingsStore();

  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposedScene, setProposedScene] = useState<Scene | null>(null);

  const t = getMessages(lang);
  const currentScene = scenes.find((s) => s.id === selectedSceneId) ?? scenes[0];
  if (!currentScene) return null;

  const resolved = resolveConfiguredScriptProvider(settings);
  const missingGuide = resolved.missingKey ? t.ai[resolved.missingKey] : null;

  const handleRevise = async () => {
    if (!instruction.trim()) return;
    if (!resolved.provider) {
      setError(missingGuide ?? t.ai.missingKeyGuide);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const revised = await resolved.provider.reviseScene(currentScene, instruction, { lang });
      setProposedScene(revised);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
          {t.assistant.title}
        </div>
        <div className="text-[10px] text-neutral-500 mt-0.5">{resolved.label}</div>
      </div>

      {missingGuide && (
        <div className="rounded border border-amber-700/60 bg-amber-950/40 p-2 text-amber-200">
          {missingGuide}
        </div>
      )}

      <div className="space-y-2">
        <textarea
          rows={3}
          value={instruction}
          placeholder={t.assistant.placeholder}
          onChange={(e) => {
            setInstruction(e.target.value);
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 p-2 text-neutral-100 resize-y"
        />
        <button
          type="button"
          disabled={loading || !instruction.trim()}
          onClick={() => {
            void handleRevise();
          }}
          className="w-full rounded bg-amber-500 px-3 py-1.5 font-bold text-neutral-950 hover:bg-amber-400 disabled:opacity-40"
        >
          {loading ? t.ai.generating : t.assistant.reviseBtn}
        </button>
      </div>

      {error && (
        <div className="rounded border border-red-700/60 bg-red-950/60 p-2 text-red-200">
          {error}
        </div>
      )}

      {proposedScene && (
        <div className="rounded-lg border border-amber-500/50 bg-neutral-950 p-2.5 space-y-2">
          <div className="font-bold text-amber-300">{t.assistant.diffTitle}</div>

          <div className="space-y-1 text-[11px]">
            <div className="text-neutral-400">
              {t.inspector.duration}:{' '}
              <span className="line-through text-red-400">{currentScene.duration}s</span> →{' '}
              <span className="text-emerald-400 font-bold">{proposedScene.duration}s</span>
            </div>
            <div className="text-neutral-400">
              {t.inspector.caption}:{' '}
              <div className="line-through text-red-400">{currentScene.caption ?? '—'}</div>
              <div className="text-emerald-400">{proposedScene.caption ?? '—'}</div>
            </div>
            <div className="text-neutral-400">
              {t.inspector.narration}:{' '}
              <div className="line-through text-red-400">{currentScene.narration.text}</div>
              <div className="text-emerald-400">{proposedScene.narration.text}</div>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                replaceScene(currentScene.id, proposedScene);
                setProposedScene(null);
                setInstruction('');
              }}
              className="flex-1 rounded bg-emerald-500 px-2.5 py-1 font-bold text-neutral-950 hover:bg-emerald-400"
            >
              {t.assistant.apply}
            </button>
            <button
              type="button"
              onClick={() => {
                setProposedScene(null);
              }}
              className="rounded bg-neutral-800 px-2.5 py-1 font-semibold text-neutral-200 hover:bg-neutral-700"
            >
              {t.assistant.discard}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
