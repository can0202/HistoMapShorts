import { ProviderError } from '../errors.js';
import { computeVoiceCacheKey, parseWavDurationSec } from './cache.js';
import type {
  TtsSynthesizeOptions,
  TtsSynthesizeResult,
  VoiceInfo,
  VoiceProvider,
} from './types.js';

export interface PiperProviderConfig {
  /** Optional HTTP wrapper URL for Piper TTS (e.g. local Piper HTTP server). */
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export const PIPER_DEFAULT_VOICES: readonly VoiceInfo[] = [
  { id: 'vi_VN-vais1000-medium', name: 'Piper VI (vais1000-medium)', lang: 'vi', gender: 'female' },
  { id: 'vi_VN-25hours_single-low', name: 'Piper VI (25hours-low)', lang: 'vi', gender: 'female' },
  { id: 'en_US-lessac-medium', name: 'Piper EN (Lessac)', lang: 'en', gender: 'female' },
];

/**
 * Open-source local Piper TTS provider (MIT license) via local Piper HTTP endpoint.
 */
export class PiperVoiceProvider implements VoiceProvider {
  readonly id = 'piper';
  readonly name = 'Piper TTS (MIT / Local)';

  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: PiperProviderConfig = {}) {
    this.baseUrl = (config.baseUrl ?? 'http://127.0.0.1:5000').replace(/\/+$/, '');
    const customFetch = config.fetchImpl;
    this.fetchFn = customFetch
      ? (...args) => customFetch(...args)
      : (...args) => globalThis.fetch(...args);
  }

  listVoices(): Promise<VoiceInfo[]> {
    return Promise.resolve([...PIPER_DEFAULT_VOICES]);
  }

  async synthesize(
    text: string,
    voice: string,
    opts: TtsSynthesizeOptions = {},
  ): Promise<TtsSynthesizeResult> {
    const trimmed = text.trim();
    const cacheKey = computeVoiceCacheKey(this.id, voice, trimmed);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort(new Error('Request timed out'));
    }, opts.timeoutMs ?? 30_000);

    const onExternalAbort = () => {
      controller.abort(opts.signal?.reason);
    };
    opts.signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const res = await this.fetchFn(this.baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, voice }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new ProviderError(
          'NETWORK_ERROR',
          this.id,
          `Piper HTTP ${String(res.status)}: ${res.statusText}`,
          { retryable: res.status >= 500 },
        );
      }

      const audioBytes = new Uint8Array(await res.arrayBuffer());
      const wavSec = parseWavDurationSec(audioBytes);
      const estimatedSec = Math.max(0.5, trimmed.split(/\s+/).length / 3.3);

      return {
        audioBytes,
        format: 'wav',
        durationSec: wavSec ?? estimatedSec,
        cacheKey,
      };
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      if (opts.signal?.aborted) {
        throw new ProviderError('ABORTED', this.id, 'Piper synthesis aborted.', { cause: err });
      }
      if (controller.signal.aborted) {
        throw new ProviderError('TIMEOUT', this.id, 'Piper TTS request timed out.', {
          retryable: true,
          cause: err,
        });
      }
      throw new ProviderError(
        'NETWORK_ERROR',
        this.id,
        err instanceof Error ? err.message : 'Failed to connect to local Piper TTS server.',
        { retryable: true, cause: err },
      );
    } finally {
      clearTimeout(timeoutId);
      opts.signal?.removeEventListener('abort', onExternalAbort);
    }
  }
}
