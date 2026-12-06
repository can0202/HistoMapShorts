import { useState } from 'react';
import type { PreferredScriptTemplate } from '@histomap/providers';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';
import { useSettingsStore } from '../../store/settingsStore.js';
import { resolveConfiguredScriptProvider } from '../assistant/scriptProviderFactory.js';

interface TopicDialogProps {
  open: boolean;
  onClose: () => void;
}

export function TopicDialog({ open, onClose }: TopicDialogProps) {
  const lang = useEditorStore((s) => s.lang);
  const loadProject = useEditorStore((s) => s.loadProject);
  const settings = useSettingsStore();

  const [topic, setTopic] = useState('');
  const [preferredTemplate, setPreferredTemplate] = useState<PreferredScriptTemplate>('auto');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = getMessages(lang);

  if (!open) return null;

  const resolved = resolveConfiguredScriptProvider(settings);
  const missingGuide = resolved.missingKey ? t.ai[resolved.missingKey] : null;

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    if (!resolved.provider) {
      setError(missingGuide ?? t.ai.missingKeyGuide);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const generated = await resolved.provider.generateScript(topic.trim(), {
        lang,
        preferredTemplate,
      });
      loadProject(generated, false);
      setTopic('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.ai.topicTitle}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-neutral-700 bg-neutral-900 p-5 space-y-4 shadow-2xl text-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-neutral-100">{t.ai.topicTitle}</h2>
            <div className="text-[11px] text-neutral-400 mt-0.5">{resolved.label}</div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded px-2 py-1 text-neutral-400 hover:bg-neutral-800"
          >
            ×
          </button>
        </div>

        {missingGuide && (
          <div className="rounded border border-amber-700/60 bg-amber-950/40 p-2.5 text-amber-200">
            {missingGuide}
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-neutral-300">{t.ai.topicLabel}</span>
          <textarea
            rows={3}
            disabled={loading}
            value={topic}
            placeholder={t.ai.topicPlaceholder}
            onChange={(e) => {
              setTopic(e.target.value);
            }}
            className="w-full rounded bg-neutral-950 border border-neutral-700 p-2 text-neutral-100 resize-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-neutral-300">{t.ai.preferredTemplate}</span>
          <select
            disabled={loading}
            value={preferredTemplate}
            onChange={(e) => {
              setPreferredTemplate(e.target.value as PreferredScriptTemplate);
            }}
            className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
          >
            <option value="auto">{t.ai.templates.auto}</option>
            <option value="terra">{t.ai.templates.terra}</option>
            <option value="diorama">{t.ai.templates.diorama}</option>
            <option value="map">{t.ai.templates.map}</option>
          </select>
        </label>

        {error && (
          <div className="rounded border border-red-700/60 bg-red-950/60 p-2.5 text-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded bg-neutral-800 px-3 py-1.5 font-semibold text-neutral-200 hover:bg-neutral-700"
          >
            {t.export.close}
          </button>
          <button
            type="button"
            disabled={loading || !topic.trim()}
            onClick={() => {
              void handleGenerate();
            }}
            className="rounded bg-amber-500 px-3 py-1.5 font-bold text-neutral-950 hover:bg-amber-400 disabled:opacity-40"
          >
            {loading ? t.ai.generating : t.ai.generateBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
