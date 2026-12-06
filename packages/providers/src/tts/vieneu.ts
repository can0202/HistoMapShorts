import { ProviderError } from '../errors.js';
import { computeVoiceCacheKey, parseWavDurationSec } from './cache.js';
import type {
  TtsSynthesizeOptions,
  TtsSynthesizeResult,
  VoiceInfo,
  VoiceProvider,
} from './types.js';

export interface VieneuProviderConfig {
  /** Base URL for VieNeu-TTS OpenAI-compatible server (local free server or api.vieneu.io). */
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
}

export const VIENEU_DEFAULT_VOICES: readonly VoiceInfo[] = [
  { id: 'Binh', name: 'Thanh Bình (Nam Bắc)', lang: 'vi', gender: 'male' },
  { id: 'Anh Khôi', name: 'Anh Khôi (Nam Bắc · Kể chuyện)', lang: 'vi', gender: 'male' },
  { id: 'Minh Quân Pro', name: 'Minh Quân Pro (Nam Bắc · Tự nhiên)', lang: 'vi', gender: 'male' },
  { id: 'Ngoc', name: 'Ngọc Huyền (Nữ Bắc)', lang: 'vi', gender: 'female' },
  { id: 'Trúc Ly', name: 'Trúc Ly (Nữ Bắc · Tự nhiên)', lang: 'vi', gender: 'female' },
  { id: 'Tuyen', name: 'Phạm Tuyên (Nam Nam)', lang: 'vi', gender: 'male' },
  { id: 'Doan', name: 'Thục Đoan (Nữ Nam)', lang: 'vi', gender: 'female' },
  { id: 'Thùy Dung', name: 'Thùy Dung (Nữ Nam · Tin tức)', lang: 'vi', gender: 'female' },
];

export class VieneuVoiceProvider implements VoiceProvider {
  readonly id = 'vieneu';
  readonly name = 'VieNeu-TTS (Apache-2.0 / Free)';

  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly maxRetries: number;
  private readonly fetchFn: typeof fetch;

  constructor(config: VieneuProviderConfig = {}) {
    this.baseUrl = (config.baseUrl ?? 'http://127.0.0.1:8000').replace(/\/+$/, '');
    this.apiKey = config.apiKey ?? '';
    this.model = config.model ?? 'vieneu-tts-v3-turbo';
    this.maxRetries = config.maxRetries ?? 2;
    const customFetch = config.fetchImpl;
    this.fetchFn = customFetch
      ? (...args) => customFetch(...args)
      : (...args) => globalThis.fetch(...args);
  }

  listVoices(): Promise<VoiceInfo[]> {
    return Promise.resolve([...VIENEU_DEFAULT_VOICES]);
  }

  async synthesize(
    text: string,
    voice: string,
    opts: TtsSynthesizeOptions = {},
  ): Promise<TtsSynthesizeResult> {
    const trimmed = text.trim();
    const cacheKey = computeVoiceCacheKey(this.id, voice, trimmed);
    const timeoutMs = opts.timeoutMs ?? 30_000;

    let attempt = 0;
    while (attempt <= this.maxRetries) {
      attempt++;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort(new Error('Request timed out'));
      }, timeoutMs);

      const onExternalAbort = () => {
        controller.abort(opts.signal?.reason);
      };
      opts.signal?.addEventListener('abort', onExternalAbort, { once: true });

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (this.apiKey) {
          headers.Authorization = `Bearer ${this.apiKey}`;
        }

        const res = await this.fetchFn(`${this.baseUrl}/v1/audio/speech`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: this.model,
            input: trimmed,
            voice,
            response_format: 'wav',
          }),
          signal: controller.signal,
        });

        if (res.status === 401 || res.status === 403) {
          throw new ProviderError('UNAUTHORIZED', this.id, 'Invalid or missing VieNeu API key.');
        }
        if (res.status === 429) {
          if (attempt <= this.maxRetries) {
            await delay(attempt * 500);
            continue;
          }
          throw new ProviderError('RATE_LIMITED', this.id, 'VieNeu rate limit exceeded.', {
            retryable: true,
          });
        }
        if (!res.ok) {
          throw new ProviderError(
            'NETWORK_ERROR',
            this.id,
            `VieNeu HTTP ${String(res.status)}: ${res.statusText}`,
            { retryable: res.status >= 500 },
          );
        }

        const audioBytes = new Uint8Array(await res.arrayBuffer());
        const wavSec = parseWavDurationSec(audioBytes);
        const estimatedSec = Math.max(0.5, trimmed.split(/\s+/).length / 3.3);

        return {
          audioBytes,
          format: wavSec !== null ? 'wav' : 'mp3',
          durationSec: wavSec ?? estimatedSec,
          cacheKey,
        };
      } catch (err) {
        if (err instanceof ProviderError) {
          if (err.retryable && attempt <= this.maxRetries) {
            await delay(attempt * 400);
            continue;
          }
          throw err;
        }
        if (opts.signal?.aborted) {
          throw new ProviderError('ABORTED', this.id, 'TTS synthesis aborted.', { cause: err });
        }
        if (controller.signal.aborted) {
          throw new ProviderError('TIMEOUT', this.id, 'VieNeu TTS request timed out.', {
            retryable: true,
            cause: err,
          });
        }
        if (attempt <= this.maxRetries) {
          await delay(attempt * 400);
          continue;
        }
        throw new ProviderError(
          'NETWORK_ERROR',
          this.id,
          err instanceof Error ? err.message : 'Failed to connect to VieNeu TTS server.',
          { retryable: true, cause: err },
        );
      } finally {
        clearTimeout(timeoutId);
        opts.signal?.removeEventListener('abort', onExternalAbort);
      }
    }

    throw new ProviderError('NETWORK_ERROR', this.id, 'Exhausted TTS retries.');
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
