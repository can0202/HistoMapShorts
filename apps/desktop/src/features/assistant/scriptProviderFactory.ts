import {
  AnthropicScriptProvider,
  GeminiScriptProvider,
  OpenAICompatibleScriptProvider,
  type ScriptProvider,
} from '@histomap/providers';
import type { SettingsState } from '../../store/settingsStore.js';

export type LlmMissingKey = 'missingGeminiKey' | 'missingAnthropicKey' | 'missingOllamaConfig' | null;

export interface ResolvedScriptProvider {
  provider: ScriptProvider | null;
  missingKey: LlmMissingKey;
  label: string;
}

type LlmSettingsSlice = Pick<
  SettingsState,
  | 'llmProvider'
  | 'geminiApiKey'
  | 'geminiModel'
  | 'ollamaBaseUrl'
  | 'ollamaModel'
  | 'ollamaApiKey'
  | 'anthropicApiKey'
  | 'anthropicModel'
>;

export function resolveConfiguredScriptProvider(settings: LlmSettingsSlice): ResolvedScriptProvider {
  if (settings.llmProvider === 'gemini') {
    if (!settings.geminiApiKey.trim()) {
      return {
        provider: null,
        missingKey: 'missingGeminiKey',
        label: `Google Gemini (${settings.geminiModel})`,
      };
    }
    return {
      provider: new GeminiScriptProvider({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
      }),
      missingKey: null,
      label: `Google Gemini (${settings.geminiModel})`,
    };
  }

  if (settings.llmProvider === 'ollama') {
    if (!settings.ollamaBaseUrl.trim() || !settings.ollamaModel.trim()) {
      return {
        provider: null,
        missingKey: 'missingOllamaConfig',
        label: `Ollama / Local (${settings.ollamaModel})`,
      };
    }
    return {
      provider: new OpenAICompatibleScriptProvider({
        baseUrl: settings.ollamaBaseUrl,
        model: settings.ollamaModel,
        apiKey: settings.ollamaApiKey,
      }),
      missingKey: null,
      label: `Ollama / Local (${settings.ollamaModel})`,
    };
  }

  if (!settings.anthropicApiKey.trim()) {
    return {
      provider: null,
      missingKey: 'missingAnthropicKey',
      label: `Anthropic Claude (${settings.anthropicModel})`,
    };
  }

  return {
    provider: new AnthropicScriptProvider({
      apiKey: settings.anthropicApiKey,
      model: settings.anthropicModel,
    }),
    missingKey: null,
    label: `Anthropic Claude (${settings.anthropicModel})`,
  };
}
