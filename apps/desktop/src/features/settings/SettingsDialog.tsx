import { PIPER_DEFAULT_VOICES, VIENEU_DEFAULT_VOICES } from '@histomap/providers';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';
import { useSettingsStore, type TtsProviderId } from '../../store/settingsStore.js';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const lang = useEditorStore((s) => s.lang);
  const t = getMessages(lang);

  const ttsProvider = useSettingsStore((s) => s.ttsProvider);
  const ttsBaseUrl = useSettingsStore((s) => s.ttsBaseUrl);
  const ttsVoice = useSettingsStore((s) => s.ttsVoice);
  const ttsApiKey = useSettingsStore((s) => s.ttsApiKey);
  const ffmpegPath = useSettingsStore((s) => s.ffmpegPath);
  const setSettings = useSettingsStore((s) => s.setSettings);

  if (!open) return null;

  const voices = ttsProvider === 'piper' ? PIPER_DEFAULT_VOICES : VIENEU_DEFAULT_VOICES;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.settings.title}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-neutral-700 bg-neutral-900 p-5 space-y-4 shadow-2xl text-xs">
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
          <label className="block space-y-1">
            <span className="text-neutral-300">{t.settings.ttsProvider}</span>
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

          <label className="block space-y-1">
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

        <div className="flex justify-end pt-2">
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
