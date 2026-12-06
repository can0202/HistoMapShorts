export { ProviderError } from './errors.js';
export type { ProviderErrorCode } from './errors.js';

export type {
  TtsSynthesizeOptions,
  TtsSynthesizeResult,
  VoiceInfo,
  VoiceProvider,
  WordTiming,
} from './tts/types.js';

export { MemoryVoiceCache, computeVoiceCacheKey, parseWavDurationSec } from './tts/cache.js';
export { VIENEU_DEFAULT_VOICES, VieneuVoiceProvider } from './tts/vieneu.js';
export type { VieneuProviderConfig } from './tts/vieneu.js';

export { PIPER_DEFAULT_VOICES, PiperVoiceProvider } from './tts/piper.js';
export type { PiperProviderConfig } from './tts/piper.js';

export type {
  MetaSuggestion,
  PreferredScriptTemplate,
  ScriptGenerateOptions,
  ScriptProvider,
} from './llm/types.js';
export { AnthropicScriptProvider, MetaSuggestionSchema } from './llm/anthropic.js';
export type { AnthropicConfig } from './llm/anthropic.js';
export { GeminiScriptProvider } from './llm/gemini.js';
export type { GeminiConfig } from './llm/gemini.js';
export { OpenAICompatibleScriptProvider } from './llm/openaiCompatible.js';
export type { OpenAICompatibleConfig } from './llm/openaiCompatible.js';
export { generateSourcesTxt } from './llm/sourcesExport.js';

export { alignSceneNarration, buildFfmpegAudioMixArgs } from './tts/timing.js';
export type {
  AudioMixMusicInput,
  AudioMixVoiceInput,
  SceneVoiceTiming,
  SubtitleCue,
} from './tts/timing.js';
