import { useState } from 'react';
import {
  GeminiScriptProvider,
  OpenAICompatibleScriptProvider,
  PIPER_DEFAULT_VOICES,
  VIENEU_DEFAULT_VOICES,
} from '@histomap/providers';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';
import {
  useSettingsStore,
  type LlmProviderId,
  type TtsProviderId,
} from '../../store/settingsStore.js';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const lang = useEditorStore((s) => s.lang);
  const project = useEditorStore((s) => s.project);
  const t = getMessages(lang);

  const ttsProvider = useSettingsStore((s) => s.ttsProvider);
  const ttsBaseUrl = useSettingsStore((s) => s.ttsBaseUrl);
  const ttsVoice = useSettingsStore((s) => s.ttsVoice);
  const ttsApiKey = useSettingsStore((s) => s.ttsApiKey);
  const llmProvider = useSettingsStore((s) => s.llmProvider);
  const geminiApiKey = useSettingsStore((s) => s.geminiApiKey);
  const geminiModel = useSettingsStore((s) => s.geminiModel);
  const ollamaBaseUrl = useSettingsStore((s) => s.ollamaBaseUrl);
  const ollamaModel = useSettingsStore((s) => s.ollamaModel);
  const ollamaApiKey = useSettingsStore((s) => s.ollamaApiKey);
  const anthropicApiKey = useSettingsStore((s) => s.anthropicApiKey);
  const anthropicModel = useSettingsStore((s) => s.anthropicModel);
  const ffmpegPath = useSettingsStore((s) => s.ffmpegPath);
  const setSettings = useSettingsStore((s) => s.setSettings);

  const [copiedDiag, setCopiedDiag] = useState(false);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[]>([]);
  const [modelsMessage, setModelsMessage] = useState<string | null>(null);

  if (!open) return null;

  const handleFetchModels = async () => {
    setModelsLoading(true);
    setModelsMessage(null);
    try {
      const models =
        llmProvider === 'gemini'
          ? await GeminiScriptProvider.listModels(geminiApiKey)
          : await OpenAICompatibleScriptProvider.listModels(ollamaBaseUrl, ollamaApiKey);
      setFetchedModels(models);
      if (models.length === 0) {
        setModelsMessage(t.settings.noModelsFound);
      } else {
        setModelsMessage(`${t.settings.modelsLoaded} (${String(models.length)})`);
        const first = models[0];
        if (first) {
          if (llmProvider === 'gemini' && !models.includes(geminiModel)) {
            setSettings({ geminiModel: first });
          } else if (llmProvider === 'ollama' && !models.includes(ollamaModel)) {
            setSettings({ ollamaModel: first });
          }
        }
      }
    } catch (err) {
      setFetchedModels([]);
      setModelsMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setModelsLoading(false);
    }
  };

  const voices = ttsProvider === 'piper' ? PIPER_DEFAULT_VOICES : VIENEU_DEFAULT_VOICES;

  const handleCopyDiagnostics = async () => {
    const diag = {
      app: 'HistoMap Shorts',
      version: '0.1.0',
      lang,
      ttsProvider,
      ttsBaseUrl,
      llmProvider,
      geminiModel,
      ollamaBaseUrl,
      ollamaModel,
      anthropicModel,
      hasGeminiKey: Boolean(geminiApiKey),
      hasAnthropicKey: Boolean(anthropicApiKey),
      scenesCount: project.scenes.length,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(diag, null, 2));
      setCopiedDiag(true);
      window.setTimeout(() => {
        setCopiedDiag(false);
      }, 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.settings.title}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-neutral-700 bg-neutral-900 p-5 space-y-4 shadow-2xl text-xs max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-neutral-100">{t.settings.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-neutral-400 hover:bg-neutral-800"
          >
            ×
          </button>
        </div>

        <div className="space-y-3">
          <div className="font-bold text-neutral-400 uppercase tracking-wider text-[11px]">
            {t.settings.aiSection}
          </div>

          <label className="block space-y-1">
            <span className="text-neutral-300">{t.settings.llmProvider}</span>
            <select
              value={llmProvider}
              onChange={(e) => {
                setFetchedModels([]);
                setModelsMessage(null);
                setSettings({ llmProvider: e.target.value as LlmProviderId });
              }}
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
            >
              <option value="gemini">{t.settings.llmProviders.gemini}</option>
              <option value="ollama">{t.settings.llmProviders.ollama}</option>
              <option value="anthropic">{t.settings.llmProviders.anthropic}</option>
            </select>
          </label>

          {llmProvider === 'gemini' && (
            <>
              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.geminiApiKey}</span>
                <input
                  type="password"
                  value={geminiApiKey}
                  placeholder="AIza..."
                  onChange={(e) => {
                    setSettings({ geminiApiKey: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                />
                <span className="block text-[11px] text-neutral-400">
                  {t.settings.geminiFreeHint}
                </span>
              </label>

              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.geminiModel}</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={geminiModel}
                    onChange={(e) => {
                      setSettings({ geminiModel: e.target.value });
                    }}
                    className="flex-1 rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                  />
                  <button
                    type="button"
                    disabled={modelsLoading || !geminiApiKey.trim()}
                    onClick={() => {
                      void handleFetchModels();
                    }}
                    className="rounded bg-neutral-800 border border-neutral-700 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-neutral-700 disabled:opacity-40"
                  >
                    {modelsLoading ? '...' : t.settings.fetchModels}
                  </button>
                </div>
              </label>

              {fetchedModels.length > 0 && (
                <select
                  aria-label={t.settings.geminiModel}
                  value={fetchedModels.includes(geminiModel) ? geminiModel : ''}
                  onChange={(e) => {
                    if (e.target.value) setSettings({ geminiModel: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-emerald-700/60 px-2 py-1 text-emerald-200"
                >
                  {fetchedModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
              {modelsMessage && (
                <div className="text-[11px] text-amber-300 break-words">{modelsMessage}</div>
              )}
            </>
          )}

          {llmProvider === 'ollama' && (
            <>
              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.ollamaEndpoint}</span>
                <input
                  type="text"
                  value={ollamaBaseUrl}
                  placeholder="http://127.0.0.1:11434/v1"
                  onChange={(e) => {
                    setSettings({ ollamaBaseUrl: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                />
                <span className="block text-[11px] text-neutral-400">
                  {t.settings.ollamaHint}
                </span>
              </label>

              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.ollamaModel}</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={ollamaModel}
                    placeholder="qwen2.5:7b"
                    onChange={(e) => {
                      setSettings({ ollamaModel: e.target.value });
                    }}
                    className="flex-1 rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                  />
                  <button
                    type="button"
                    disabled={modelsLoading}
                    onClick={() => {
                      void handleFetchModels();
                    }}
                    className="rounded bg-neutral-800 border border-neutral-700 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-neutral-700 disabled:opacity-40"
                  >
                    {modelsLoading ? '...' : t.settings.fetchModels}
                  </button>
                </div>
              </label>

              {fetchedModels.length > 0 && (
                <select
                  aria-label={t.settings.ollamaModel}
                  value={fetchedModels.includes(ollamaModel) ? ollamaModel : ''}
                  onChange={(e) => {
                    if (e.target.value) setSettings({ ollamaModel: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-emerald-700/60 px-2 py-1 text-emerald-200"
                >
                  {fetchedModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
              {modelsMessage && (
                <div className="text-[11px] text-amber-300 break-words">{modelsMessage}</div>
              )}

              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.ollamaApiKey}</span>
                <input
                  type="password"
                  value={ollamaApiKey}
                  placeholder={t.settings.apiKeyPlaceholder}
                  onChange={(e) => {
                    setSettings({ ollamaApiKey: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                />
              </label>
            </>
          )}

          {llmProvider === 'anthropic' && (
            <>
              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.anthropicApiKey}</span>
                <input
                  type="password"
                  value={anthropicApiKey}
                  placeholder="sk-ant-..."
                  onChange={(e) => {
                    setSettings({ anthropicApiKey: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.anthropicModel}</span>
                <input
                  type="text"
                  value={anthropicModel}
                  onChange={(e) => {
                    setSettings({ anthropicModel: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                />
              </label>
            </>
          )}

          <div className="font-bold text-neutral-400 uppercase tracking-wider text-[11px] pt-2 border-t border-neutral-800">
            {t.settings.ttsProvider}
          </div>

          <label className="block space-y-1">
            <select
              value={ttsProvider}
              onChange={(e) => {
                const nextProvider = e.target.value as TtsProviderId;
                const defaultUrl =
                  nextProvider === 'piper' ? 'http://127.0.0.1:5000' : 'http://127.0.0.1:8000';
                const defaultVoice = nextProvider === 'piper' ? 'vi_VN-vais1000-medium' : 'Binh';
                setSettings({
                  ttsProvider: nextProvider,
                  ttsBaseUrl: defaultUrl,
                  ttsVoice: defaultVoice,
                });
              }}
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
            >
              <option value="vieneu">VieNeu-TTS (Apache-2.0 / Free Local or Cloud)</option>
              <option value="piper">Piper TTS (MIT / Local)</option>
              <option value="none">{t.settings.ttsDisabled}</option>
            </select>
          </label>

          {ttsProvider !== 'none' && (
            <>
              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.ttsEndpoint}</span>
                <input
                  type="text"
                  value={ttsBaseUrl}
                  onChange={(e) => {
                    setSettings({ ttsBaseUrl: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-neutral-300">{t.settings.ttsVoice}</span>
                <select
                  value={ttsVoice}
                  onChange={(e) => {
                    setSettings({ ttsVoice: e.target.value });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>

              {ttsProvider === 'vieneu' && (
                <label className="block space-y-1">
                  <span className="text-neutral-300">{t.settings.ttsApiKey}</span>
                  <input
                    type="password"
                    value={ttsApiKey}
                    placeholder={t.settings.apiKeyPlaceholder}
                    onChange={(e) => {
                      setSettings({ ttsApiKey: e.target.value });
                    }}
                    className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
                  />
                </label>
              )}
            </>
          )}

          <label className="block space-y-1 pt-2 border-t border-neutral-800">
            <span className="text-neutral-300">{t.export.ffmpegPath}</span>
            <input
              type="text"
              value={ffmpegPath}
              placeholder="ffmpeg (PATH)"
              onChange={(e) => {
                setSettings({ ffmpegPath: e.target.value });
              }}
              className="w-full rounded bg-neutral-950 border border-neutral-700 px-2.5 py-1.5 text-neutral-100"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-neutral-800">
          <button
            type="button"
            onClick={() => {
              void handleCopyDiagnostics();
            }}
            className="rounded bg-neutral-800 px-2.5 py-1.5 font-semibold text-neutral-200 hover:bg-neutral-700"
          >
            {copiedDiag ? t.settings.diagnosticsCopied : t.settings.copyDiagnostics}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded bg-amber-500 px-3 py-1.5 font-bold text-neutral-950 hover:bg-amber-400"
          >
            {t.export.close}
          </button>
        </div>
      </div>
    </div>
  );
}
