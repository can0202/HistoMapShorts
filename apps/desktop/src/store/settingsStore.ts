import { invoke } from '@tauri-apps/api/core';
import { create } from 'zustand';

export type TtsProviderId = 'vieneu' | 'piper' | 'none';
export type LlmProviderId = 'gemini' | 'ollama' | 'anthropic';

export interface SettingsState {
  ttsProvider: TtsProviderId;
  ttsBaseUrl: string;
  ttsVoice: string;
  ttsApiKey: string;
  llmProvider: LlmProviderId;
  geminiApiKey: string;
  geminiModel: string;
  ollamaBaseUrl: string;
  ollamaModel: string;
  ollamaApiKey: string;
  anthropicApiKey: string;
  anthropicModel: string;
  ffmpegPath: string;
  setSettings: (
    patch: Partial<Omit<SettingsState, 'setSettings' | 'loadSecretsFromKeychain'>>,
  ) => void;
  loadSecretsFromKeychain: () => Promise<void>;
}

const SETTINGS_STORAGE_KEY = 'histomap.settings.v1';

function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function loadInitialSettings(): Omit<SettingsState, 'setSettings' | 'loadSecretsFromKeychain'> {
  const defaults = {
    ttsProvider: 'vieneu' as TtsProviderId,
    ttsBaseUrl: 'http://127.0.0.1:8000',
    ttsVoice: 'Binh',
    ttsApiKey: '',
    llmProvider: 'gemini' as LlmProviderId,
    geminiApiKey: '',
    geminiModel: 'gemini-3.5-flash-lite',
    ollamaBaseUrl: 'http://127.0.0.1:11434/v1',
    ollamaModel: 'qwen2.5:7b',
    ollamaApiKey: '',
    anthropicApiKey: '',
    anthropicModel: 'claude-sonnet-4-5',
    ffmpegPath: '',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<typeof defaults>;
    const savedGeminiModel = parsed.geminiModel?.trim();
    const migratedGeminiModel =
      !savedGeminiModel ||
      savedGeminiModel === 'gemini-2.5-flash' ||
      savedGeminiModel === 'gemini-2.0-flash'
        ? defaults.geminiModel
        : savedGeminiModel;
    return {
      ttsProvider: parsed.ttsProvider ?? defaults.ttsProvider,
      ttsBaseUrl: parsed.ttsBaseUrl ?? defaults.ttsBaseUrl,
      ttsVoice: parsed.ttsVoice ?? defaults.ttsVoice,
      ttsApiKey: '', // Never store API keys in plain-text localStorage
      llmProvider: parsed.llmProvider ?? defaults.llmProvider,
      geminiApiKey: '',
      geminiModel: migratedGeminiModel,
      ollamaBaseUrl: parsed.ollamaBaseUrl ?? defaults.ollamaBaseUrl,
      ollamaModel: parsed.ollamaModel ?? defaults.ollamaModel,
      ollamaApiKey: '',
      anthropicApiKey: '',
      anthropicModel: parsed.anthropicModel ?? defaults.anthropicModel,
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
    if (isTauri()) {
      if (patch.anthropicApiKey !== undefined) {
        void invoke('set_secret', {
          key: 'anthropic_api_key',
          value: patch.anthropicApiKey,
        }).catch(() => undefined);
      }
      if (patch.geminiApiKey !== undefined) {
        void invoke('set_secret', {
          key: 'gemini_api_key',
          value: patch.geminiApiKey,
        }).catch(() => undefined);
      }
      if (patch.ollamaApiKey !== undefined) {
        void invoke('set_secret', {
          key: 'ollama_api_key',
          value: patch.ollamaApiKey,
        }).catch(() => undefined);
      }
      if (patch.ttsApiKey !== undefined) {
        void invoke('set_secret', {
          key: 'tts_api_key',
          value: patch.ttsApiKey,
        }).catch(() => undefined);
      }
    }

    if (typeof window === 'undefined') return;
    try {
      const next = { ...get(), ...patch };
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          ttsProvider: next.ttsProvider,
          ttsBaseUrl: next.ttsBaseUrl,
          ttsVoice: next.ttsVoice,
          llmProvider: next.llmProvider,
          geminiModel: next.geminiModel,
          ollamaBaseUrl: next.ollamaBaseUrl,
          ollamaModel: next.ollamaModel,
          anthropicModel: next.anthropicModel,
          ffmpegPath: next.ffmpegPath,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  },

  loadSecretsFromKeychain: async () => {
    if (!isTauri()) return;
    try {
      const [anthropicKey, geminiKey, ollamaKey, ttsKey] = await Promise.all([
        invoke<string | null>('get_secret', { key: 'anthropic_api_key' }),
        invoke<string | null>('get_secret', { key: 'gemini_api_key' }),
        invoke<string | null>('get_secret', { key: 'ollama_api_key' }),
        invoke<string | null>('get_secret', { key: 'tts_api_key' }),
      ]);
      set({
        anthropicApiKey: anthropicKey ?? '',
        geminiApiKey: geminiKey ?? '',
        ollamaApiKey: ollamaKey ?? '',
        ttsApiKey: ttsKey ?? '',
      });
    } catch {
      // Ignore keychain read errors
    }
  },
}));
