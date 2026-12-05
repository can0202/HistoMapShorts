import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import {
  DEFAULT_FPS,
  EXPORT_H,
  EXPORT_W,
  MONGOL_SAMPLE_PROJECT,
  getProjectDuration,
} from '@histomap/core';
import { describe, expect, it } from 'vitest';
import { renderFrame, type CanvasLike } from './index.js';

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

describe('@histomap/renderer MP4 export integration', () => {
  it('exports 20s 1080x1920 30fps MP4 verified by ffprobe', async () => {
    const ffmpegBin = resolveTool('ffmpeg');
    const ffprobeBin = resolveTool('ffprobe');
    const tempDir = mkdtempSync(join(tmpdir(), 'histomap-m3-'));
    const outMp4 = join(tempDir, 'mongol-20s.mp4');

    try {
      const fps = DEFAULT_FPS;
      const duration = getProjectDuration(MONGOL_SAMPLE_PROJECT);
      const totalFrames = Math.round(duration * fps);
      const canvas = createCanvas(EXPORT_W, EXPORT_H);
      const ctx = canvas.getContext('2d') as unknown as CanvasLike;

      const startedAt = performance.now();

      await new Promise<void>((resolve, reject) => {
        const ff = spawn(
          ffmpegBin,
          [
            '-y',
            '-loglevel',
            'error',
            '-f',
            'image2pipe',
            '-framerate',
            String(fps),
            '-vcodec',
            'mjpeg',
            '-i',
            '-',
            '-c:v',
            'libx264',
            '-vf',
            'scale=in_range=full:out_range=tv,format=yuv420p',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            '+faststart',
            outMp4,
          ],
          { stdio: ['pipe', 'ignore', 'pipe'] },
        );

        let stderr = '';
        ff.stderr.on('data', (chunk: Buffer) => {
          stderr += chunk.toString('utf8');
        });
        ff.on('error', reject);
        ff.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`ffmpeg exited with code ${String(code)}: ${stderr}`));
        });

        const writeAll = async () => {
          for (let k = 0; k < totalFrames; k++) {
            renderFrame(MONGOL_SAMPLE_PROJECT, k / fps, ctx, { overlays: 'none' });
            const jpeg = canvas.toBuffer('image/jpeg', 92);
            if (!ff.stdin.write(jpeg)) {
              await new Promise<void>((r) => ff.stdin.once('drain', r));
            }
          }
          ff.stdin.end();
        };

        writeAll().catch(reject);
      });

      const elapsedSec = (performance.now() - startedAt) / 1000;
      console.info(`[M3 benchmark] 20s 1080x1920 30fps (600 frames): ${elapsedSec.toFixed(2)}s`);

      const probeRaw = execFileSync(
        ffprobeBin,
        [
          '-v',
          'error',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=codec_name,pix_fmt,width,height,r_frame_rate',
          '-show_entries',
          'format=duration',
          '-of',
          'json',
          outMp4,
        ],
        { encoding: 'utf8' },
      );

      const probe = JSON.parse(probeRaw) as {
        streams: Array<{
          codec_name: string;
          pix_fmt: string;
          width: number;
          height: number;
          r_frame_rate: string;
        }>;
        format: { duration: string };
      };

      const stream = probe.streams[0];
      expect(stream).toBeDefined();
      expect(stream?.codec_name).toBe('h264');
      expect(stream?.pix_fmt).toBe('yuv420p');
      expect(stream?.width).toBe(1080);
      expect(stream?.height).toBe(1920);
      expect(stream?.r_frame_rate).toBe('30/1');

      const probedDuration = Number(probe.format.duration);
      expect(probedDuration).toBeGreaterThanOrEqual(19.8);
      expect(probedDuration).toBeLessThanOrEqual(20.2);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }, 120_000);
});
