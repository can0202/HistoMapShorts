import { computeSceneStarts, type Scene } from '@histomap/core';

export interface SceneVoiceTiming {
  sceneId: string;
  startSec: number;
  sceneDurationSec: number;
  voiceDurationSec: number;
  exceedsScene: boolean;
}

export interface SubtitleCue {
  sceneId: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface AudioMixVoiceInput {
  path: string;
  startSec: number;
}

export interface AudioMixMusicInput {
  path: string;
  volume: number;
  duckDb: number;
}

/**
 * Aligns voice clip durations against scene start/duration and builds sentence subtitle cues.
 */
export function alignSceneNarration(
  scenes: readonly Scene[],
  voiceDurationsBySceneId: Readonly<Record<string, number>>,
): {
  timings: SceneVoiceTiming[];
  cues: SubtitleCue[];
} {
  const normalized = computeSceneStarts(scenes);
  const timings: SceneVoiceTiming[] = [];
  const cues: SubtitleCue[] = [];

  for (const scene of normalized) {
    const voiceDurationSec = voiceDurationsBySceneId[scene.id] ?? 0;
    const exceedsScene = voiceDurationSec > scene.duration + 0.3;

    timings.push({
      sceneId: scene.id,
      startSec: scene.start,
      sceneDurationSec: scene.duration,
      voiceDurationSec,
      exceedsScene,
    });

    const text = (scene.caption ?? scene.narration.text).trim();
    if (text) {
      cues.push({
        sceneId: scene.id,
        startSec: scene.start,
        endSec: scene.start + scene.duration,
        text,
      });
    }
  }

  return { timings, cues };
}

/**
 * Builds deterministic FFmpeg arguments for mixing scene voiceovers (with `adelay`)
 * and optional background music (with `sidechaincompress` ducking when voice is present).
 */
export function buildFfmpegAudioMixArgs(
  silentVideoPath: string,
  voiceTracks: readonly AudioMixVoiceInput[],
  music: AudioMixMusicInput | undefined,
  durationSec: number,
  outputPath: string,
): string[] {
  if (voiceTracks.length === 0 && !music) {
    return [
      '-y',
      '-loglevel',
      'error',
      '-i',
      silentVideoPath,
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      outputPath,
    ];
  }

  const args: string[] = ['-y', '-loglevel', 'error', '-i', silentVideoPath];
  const filters: string[] = [];
  const voiceLabels: string[] = [];
  let inputIdx = 1;

  for (const track of voiceTracks) {
    args.push('-i', track.path);
    const delayMs = Math.max(0, Math.round(track.startSec * 1000) + 150);
    const label = `v${String(inputIdx)}`;
    filters.push(
      `[${String(inputIdx)}:a]adelay=${String(delayMs)}|${String(delayMs)},volume=1.0[${label}]`,
    );
    voiceLabels.push(`[${label}]`);
    inputIdx++;
  }

  let musicInputIdx: number | null = null;
  if (music) {
    args.push('-stream_loop', '-1', '-i', music.path);
    musicInputIdx = inputIdx;
    inputIdx++;
  }

  if (voiceLabels.length > 0 && musicInputIdx !== null && music) {
    const voiceBus =
      voiceLabels.length === 1
        ? `${voiceLabels[0] ?? '[v1]'}acopy[voicebus]`
        : `${voiceLabels.join('')}amix=inputs=${String(voiceLabels.length)}:normalize=0:duration=longest[voicebus]`;
    filters.push(voiceBus);
    filters.push('[voicebus]asplit=2[vsc][vmix]');
    filters.push(`[${String(musicInputIdx)}:a]volume=${String(music.volume)}[musicraw]`);
    filters.push(
      '[musicraw][vsc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=350[musicduck]',
    );
    filters.push('[vmix][musicduck]amix=inputs=2:normalize=0:duration=longest[aout]');
  } else if (voiceLabels.length > 0) {
    if (voiceLabels.length === 1) {
      filters.push(`${voiceLabels[0] ?? '[v1]'}acopy[aout]`);
    } else {
      filters.push(
        `${voiceLabels.join('')}amix=inputs=${String(voiceLabels.length)}:normalize=0:duration=longest[aout]`,
      );
    }
  } else if (musicInputIdx !== null && music) {
    filters.push(`[${String(musicInputIdx)}:a]volume=${String(music.volume)}[aout]`);
  }

  args.push(
    '-filter_complex',
    filters.join(';'),
    '-map',
    '0:v',
    '-map',
    '[aout]',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-t',
    durationSec.toFixed(3),
    '-movflags',
    '+faststart',
    outputPath,
  );

  return args;
}
