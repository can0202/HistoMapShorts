import type { TtsSynthesizeResult } from './types.js';

/**
 * Deterministic browser- and Node-compatible cache key hash (two-pass 64-bit FNV-1a).
 */
export function computeVoiceCacheKey(provider: string, voice: string, text: string): string {
  const input = `${provider}::${voice}::${text.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Parses duration in seconds from a PCM RIFF/WAV byte buffer.
 * Falls back to `null` if the buffer is not a valid WAV header.
 */
export function parseWavDurationSec(bytes: Uint8Array): number | null {
  if (bytes.byteLength < 44) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const riff =
    String.fromCharCode(bytes[0] ?? 0, bytes[1] ?? 0, bytes[2] ?? 0, bytes[3] ?? 0) === 'RIFF';
  const wave =
    String.fromCharCode(bytes[8] ?? 0, bytes[9] ?? 0, bytes[10] ?? 0, bytes[11] ?? 0) === 'WAVE';
  if (!riff || !wave) return null;

  const byteRate = view.getUint32(28, true);
  if (byteRate === 0) return null;

  // Walk subchunks to locate "data" chunk size accurately
  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const id = String.fromCharCode(
      bytes[offset] ?? 0,
      bytes[offset + 1] ?? 0,
      bytes[offset + 2] ?? 0,
      bytes[offset + 3] ?? 0,
    );
    const chunkSize = view.getUint32(offset + 4, true);
    if (id === 'data') {
      return chunkSize / byteRate;
    }
    offset += 8 + chunkSize;
  }

  return (bytes.byteLength - 44) / byteRate;
}

export class MemoryVoiceCache {
  private readonly store = new Map<string, TtsSynthesizeResult>();

  get(key: string): TtsSynthesizeResult | undefined {
    return this.store.get(key);
  }

  set(key: string, value: TtsSynthesizeResult): void {
    this.store.set(key, value);
  }

  has(key: string): boolean {
    return this.store.has(key);
  }
}
