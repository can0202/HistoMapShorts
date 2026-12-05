import { MONGOL_SAMPLE_PROJECT } from '@histomap/core';
import { describe, expect, it, vi } from 'vitest';
import {
  MemoryVoiceCache,
  PIPER_DEFAULT_VOICES,
  PiperVoiceProvider,
  ProviderError,
  VIENEU_DEFAULT_VOICES,
  VieneuVoiceProvider,
  alignSceneNarration,
  buildFfmpegAudioMixArgs,
  computeVoiceCacheKey,
  parseWavDurationSec,
} from '../index.js';

function createSilentWavBytes(durationSec: number, sampleRate = 16000): Uint8Array {
  const numSamples = Math.round(durationSec * sampleRate);
  const dataSize = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  return new Uint8Array(buf);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

describe('@histomap/providers TTS & audio timing', () => {
  it('computes deterministic cache keys and parses WAV duration accurately', () => {
    const k1 = computeVoiceCacheKey('vieneu', 'Binh', 'Xin chào');
    const k2 = computeVoiceCacheKey('vieneu', 'Binh', '  Xin chào  ');
    const k3 = computeVoiceCacheKey('vieneu', 'Ngoc', 'Xin chào');
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);

    const wav = createSilentWavBytes(2.5);
    expect(parseWavDurationSec(wav)).toBeCloseTo(2.5, 3);
    expect(parseWavDurationSec(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it('synthesizes via VieneuVoiceProvider (mocked fetch) and handles retries/auth errors', async () => {
    const wav = createSilentWavBytes(1.5);
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(
        new Response(toArrayBuffer(wav), {
          status: 200,
          headers: { 'Content-Type': 'audio/wav' },
        }),
      );

    const provider = new VieneuVoiceProvider({
      baseUrl: 'http://127.0.0.1:8000',
      fetchImpl: mockFetch,
      maxRetries: 2,
    });

    const voices = await provider.listVoices();
    expect(voices).toEqual(VIENEU_DEFAULT_VOICES);

    const result = await provider.synthesize('Năm 1241, kỵ binh Mông Cổ tiến vào châu Âu.', 'Binh');
    expect(result.format).toBe('wav');
    expect(result.durationSec).toBeCloseTo(1.5, 3);
    expect(mockFetch).toHaveBeenCalledTimes(2);

    const unauthFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('unauthorized', { status: 401 }));
    const unauthProvider = new VieneuVoiceProvider({ fetchImpl: unauthFetch, maxRetries: 0 });
    await expect(unauthProvider.synthesize('Test', 'Binh')).rejects.toBeInstanceOf(ProviderError);
  });

  it('supports PiperVoiceProvider and MemoryVoiceCache', async () => {
    const wav = createSilentWavBytes(1.0);
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(new Response(toArrayBuffer(wav)));
    const piper = new PiperVoiceProvider({ fetchImpl: mockFetch });
    expect(await piper.listVoices()).toEqual(PIPER_DEFAULT_VOICES);

    const res = await piper.synthesize('Xin chào', 'vi_VN-vais1000-medium');
    expect(res.durationSec).toBeCloseTo(1.0, 3);

    const cache = new MemoryVoiceCache();
    cache.set(res.cacheKey, res);
    expect(cache.has(res.cacheKey)).toBe(true);
  });

  it('aligns scene narration, flags long voiceovers, and builds FFmpeg audio mix args', () => {
    const scenes = MONGOL_SAMPLE_PROJECT.scenes;
    const { timings, cues } = alignSceneNarration(scenes, {
      'scene-1-invasion': 7.2, // > 6.0 + 0.3 => exceedsScene = true
      'scene-2-split': 5.0,
      'scene-3-whatif-map': 4.5,
    });

    expect(timings[0]?.exceedsScene).toBe(true);
    expect(timings[1]?.exceedsScene).toBe(false);
    expect(cues).toHaveLength(3);
    expect(cues[1]?.startSec).toBe(6);

    const args = buildFfmpegAudioMixArgs(
      'silent.mp4',
      [
        { path: 'v0.wav', startSec: 0 },
        { path: 'v1.wav', startSec: 6 },
      ],
      { path: 'music.mp3', volume: 0.2, duckDb: -12 },
      20,
      'final.mp4',
    );
    expect(args).toContain('-filter_complex');
    const filterStr = args[args.indexOf('-filter_complex') + 1] ?? '';
    expect(filterStr).toContain('adelay=150|150');
    expect(filterStr).toContain('adelay=6150|6150');
    expect(filterStr).toContain('sidechaincompress');
    expect(args).toContain('aac');
  });
});
