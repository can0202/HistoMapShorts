import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFfmpegAudioMixArgs } from './timing.js';

function resolveTool(name: 'ffmpeg' | 'ffprobe'): string {
  const localAppData = process.env.LOCALAPPDATA ?? '';
  const localWinGet = join(localAppData, 'Microsoft', 'WinGet', 'Links', `${name}.exe`);
  if (process.platform === 'win32' && existsSync(localWinGet)) {
    return localWinGet;
  }
  const pkgsDir = join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  if (process.platform === 'win32' && existsSync(pkgsDir)) {
    for (const pkg of readdirSync(pkgsDir)) {
      if (!pkg.startsWith('Gyan.FFmpeg')) continue;
      const pkgPath = join(pkgsDir, pkg);
      for (const sub of readdirSync(pkgPath)) {
        const candidate = join(pkgPath, sub, 'bin', `${name}.exe`);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  return name;
}

function createToneWav(durationSec: number, freqHz: number, sampleRate = 16000): Uint8Array {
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
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * 8000);
    view.setInt16(44 + i * 2, sample, true);
  }
  return new Uint8Array(buf);
}

describe('@histomap/providers FFmpeg audio mix integration', () => {
  it('mixes delayed voice tracks and ducked background music into MP4 verified by ffprobe', () => {
    const ffmpegBin = resolveTool('ffmpeg');
    const ffprobeBin = resolveTool('ffprobe');
    const dir = mkdtempSync(join(tmpdir(), 'histomap-m4-mix-'));

    try {
      const silentMp4 = join(dir, 'silent.mp4');
      const v0 = join(dir, 'v0.wav');
      const v1 = join(dir, 'v1.wav');
      const music = join(dir, 'music.wav');
      const finalMp4 = join(dir, 'final.mp4');

      execFileSync(ffmpegBin, [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=1080x1920:r=30',
        '-t',
        '2',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        silentMp4,
      ]);

      writeFileSync(v0, createToneWav(0.6, 440));
      writeFileSync(v1, createToneWav(0.6, 550));
      writeFileSync(music, createToneWav(2.0, 220));

      const mixArgs = buildFfmpegAudioMixArgs(
        silentMp4,
        [
          { path: v0, startSec: 0 },
          { path: v1, startSec: 1 },
        ],
        { path: music, volume: 0.25, duckDb: -12 },
        2.0,
        finalMp4,
      );

      execFileSync(ffmpegBin, mixArgs);

      const probeRaw = execFileSync(
        ffprobeBin,
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,codec_name,width,height',
          '-show_entries',
          'format=duration',
          '-of',
          'json',
          finalMp4,
        ],
        { encoding: 'utf8' },
      );

      const probe = JSON.parse(probeRaw) as {
        streams: Array<{ codec_type: string; codec_name: string; width?: number; height?: number }>;
        format: { duration: string };
      };

      const video = probe.streams.find((s) => s.codec_type === 'video');
      const audio = probe.streams.find((s) => s.codec_type === 'audio');
      expect(video?.codec_name).toBe('h264');
      expect(video?.width).toBe(1080);
      expect(video?.height).toBe(1920);
      expect(audio?.codec_name).toBe('aac');
      expect(Number(probe.format.duration)).toBeGreaterThanOrEqual(1.8);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
