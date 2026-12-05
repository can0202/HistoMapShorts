export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export interface VoiceInfo {
  id: string;
  name: string;
  lang: 'vi' | 'en';
  gender?: 'male' | 'female' | 'neutral';
}

export interface TtsSynthesizeOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface TtsSynthesizeResult {
  audioBytes: Uint8Array;
  format: 'wav' | 'mp3';
  durationSec: number;
  wordTimings?: WordTiming[];
  cacheKey: string;
}

export interface VoiceProvider {
  readonly id: string;
  readonly name: string;
  listVoices(): Promise<VoiceInfo[]>;
  synthesize(
    text: string,
    voice: string,
    opts?: TtsSynthesizeOptions,
  ): Promise<TtsSynthesizeResult>;
}
