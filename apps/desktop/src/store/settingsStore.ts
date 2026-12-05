import { create } from 'zustand';

export type TtsProviderId = 'vieneu' | 'piper' | 'none';

export interface SettingsState {
  ttsProvider: TtsProviderId;
  ttsBaseUrl: string;
  ttsVoice: string;
  ttsApiKey: string;
  ffmpegPath: string;
  setSettings: (patch: Partial<Omit<SettingsState, 'setSettings'>>) => void;
}

const SETTINGS_STORAGE_KEY = 'histomap.settings.v1';

function loadInitialSettings(): Omit<SettingsState, 'setSettings'> {
  const defaults: Omit<SettingsState, 'setSettings'> = {
    ttsProvider: 'vieneu',
    ttsBaseUrl: 'http://127.0.0.1:8000',
    ttsVoice: 'Binh',
    ttsApiKey: '',
    ffmpegPath: '',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Omit<SettingsState, 'setSettings'>>;
    return {
      ttsProvider: parsed.ttsProvider ?? defaults.ttsProvider,
      ttsBaseUrl: parsed.ttsBaseUrl ?? defaults.ttsBaseUrl,
      ttsVoice: parsed.ttsVoice ?? defaults.ttsVoice,
      ttsApiKey: '', // Never persist API keys in plain-text localStorage
      ffmpegPath: parsed.ffmpegPath ?? defaults.ffmpegPath,
    };
  } catch {
    return defaults;
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...loadInitialSettings(),
  setSettings: (patch) => {
    set(patch);
    if (typeof window === 'undefined') return;
    try {
      const next = { ...get(), ...patch };
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          ttsProvider: next.ttsProvider,
          ttsBaseUrl: next.ttsBaseUrl,
          ttsVoice: next.ttsVoice,
          ffmpegPath: next.ffmpegPath,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  },
}));
