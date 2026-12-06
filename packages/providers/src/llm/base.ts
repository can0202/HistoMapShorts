import {
  ProjectSchema,
  SceneSchema,
  computeSceneStarts,
  type Project,
  type Scene,
} from '@histomap/core';
import { z } from 'zod';
import { ProviderError } from '../errors.js';
import { normalizeLlmProject, normalizeLlmScene } from './normalize.js';
import systemPromptVi from './prompts/script.vi.md?raw';
import type { MetaSuggestion, ScriptGenerateOptions, ScriptProvider } from './types.js';

export const MetaSuggestionSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  hashtags: z.array(z.string().min(1)).min(1),
});

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

/**
 * Ensures generated AI scripts never exceed `maxTotalSec` (e.g. 60s),
 * proportionally compressing durations if needed while keeping scene starts exact.
 */
export function enforceMaxProjectDuration(project: Project, maxTotalSec = 60): Project {
  const total = project.scenes.reduce((sum, s) => sum + s.duration, 0);
  if (total <= maxTotalSec || project.scenes.length === 0) {
    return { ...project, scenes: computeSceneStarts(project.scenes) };
  }

  const ratio = maxTotalSec / total;
  const scaled = project.scenes.map((s) => ({
    ...s,
    duration: Math.max(2, Math.floor(s.duration * ratio * 2) / 2),
  }));

  // Trim any remaining excess from the longest scenes 0.5s at a time
  let currentTotal = scaled.reduce((sum, s) => sum + s.duration, 0);
  while (currentTotal > maxTotalSec) {
    let longestIdx = -1;
    let longestDur = 2;
    for (let i = 0; i < scaled.length; i++) {
      const d = scaled[i]?.duration ?? 0;
      if (d > longestDur) {
        longestDur = d;
        longestIdx = i;
      }
    }
    if (longestIdx === -1) break;
    const target = scaled[longestIdx];
    if (!target) break;
    target.duration = Math.max(1.5, target.duration - 0.5);
    currentTotal -= 0.5;
  }

  return {
    ...project,
    scenes: computeSceneStarts(scaled),
  };
}

export function bindFetch(fetchImpl?: typeof fetch): typeof fetch {
  return fetchImpl ? (...args) => fetchImpl(...args) : (...args) => globalThis.fetch(...args);
}

/**
 * Extracts a human-readable error message from a failed HTTP response body.
 */
export async function readHttpErrorDetail(res: Response): Promise<string> {
  try {
    const raw = (await res.text()).trim();
    if (!raw) return res.statusText;
    try {
      const parsed = JSON.parse(raw) as {
        error?: { message?: unknown } | string;
        message?: unknown;
      };
      if (typeof parsed.error === 'string' && parsed.error) return parsed.error;
      if (
        parsed.error &&
        typeof parsed.error === 'object' &&
        typeof parsed.error.message === 'string' &&
        parsed.error.message
      ) {
        return parsed.error.message;
      }
      if (typeof parsed.message === 'string' && parsed.message) return parsed.message;
    } catch {
      // Non-JSON body
    }
    return raw.slice(0, 240);
  } catch {
    return res.statusText;
  }
}

/**
 * Shared HTTP fetch wrapper with timeout, external AbortSignal forwarding, and typed ProviderError mapping.
 */
export async function fetchWithProviderTimeout(
  fetchFn: typeof fetch,
  providerId: string,
  providerLabel: string,
  input: string,
  init: Omit<RequestInit, 'signal'>,
  opts: ScriptGenerateOptions = {},
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort(new Error(`${providerLabel} request timed out`));
  }, opts.timeoutMs ?? 60_000);

  const onExternalAbort = () => {
    controller.abort(opts.signal?.reason);
  };
  opts.signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    return await fetchFn(input, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    if (opts.signal?.aborted) {
      throw new ProviderError('ABORTED', providerId, 'AI request aborted.', { cause: err });
    }
    if (controller.signal.aborted) {
      throw new ProviderError('TIMEOUT', providerId, `${providerLabel} request timed out.`, {
        retryable: true,
        cause: err,
      });
    }
    throw new ProviderError(
      'NETWORK_ERROR',
      providerId,
      err instanceof Error ? err.message : `${providerLabel} network error.`,
      { retryable: true, cause: err },
    );
  } finally {
    clearTimeout(timeoutId);
    opts.signal?.removeEventListener('abort', onExternalAbort);
  }
}

/**
 * Shared base class implementing Zod validation and 2-attempt JSON auto-repair across LLM providers.
 */
export abstract class BaseLlmScriptProvider implements ScriptProvider {
  abstract readonly id: string;
  abstract readonly name: string;

  protected abstract callMessages(
    system: string,
    messages: ChatMessage[],
    opts?: ScriptGenerateOptions,
  ): Promise<string>;

  protected async runWithAutoRepair<T>(
    system: string,
    userPrompt: string,
    schema: z.ZodType<T>,
    opts: ScriptGenerateOptions = {},
    preprocess?: (raw: unknown) => unknown,
  ): Promise<T> {
    const messages: ChatMessage[] = [{ role: 'user', content: userPrompt }];

    let lastError = 'Unknown schema error';
    for (let attempt = 0; attempt < 3; attempt++) {
      const rawText = await this.callMessages(system, messages, opts);
      const jsonText = extractJsonText(rawText);

      try {
        const parsed: unknown = JSON.parse(jsonText);
        const normalized = preprocess ? preprocess(parsed) : parsed;
        const validated = schema.safeParse(normalized);
        if (validated.success) {
          return validated.data;
        }
        lastError = validated.error.issues
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ');
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Invalid JSON syntax';
      }

      if (attempt < 2) {
        messages.push({ role: 'assistant', content: rawText });
        messages.push({
          role: 'user',
          content: `JSON không hợp lệ hoặc sai schema (${lastError}). Hãy sửa và chỉ trả về JSON hợp lệ.`,
        });
      }
    }

    throw new ProviderError(
      'INVALID_RESPONSE',
      this.id,
      `${this.name} failed to produce valid schema JSON after 2 auto-repairs: ${lastError}`,
    );
  }

  async generateScript(topic: string, opts: ScriptGenerateOptions = {}): Promise<Project> {
    const lang = opts.lang ?? 'vi';
    const preferred = opts.preferredTemplate ?? 'auto';
    const styleDirective =
      preferred === 'terra'
        ? ' BẮT BUỘC dùng template "terra" cho toàn bộ các cảnh (hoặc cảnh đầu "bigtext" ≤3s + các cảnh còn lại "terra"), mỗi cảnh phải có hookLines, terrainStyle, camera, regions/corridors/callouts riêng theo diễn biến từng cảnh.'
        : preferred === 'diorama'
          ? ' BẮT BUỘC dùng template "diorama" cho toàn bộ các cảnh, mỗi cảnh phải đổi backdrop, characters, props, tacticalLines và punchSubtitle riêng theo diễn biến.'
          : preferred === 'map'
            ? ' Ưu tiên dùng template "map" và "stickman" kết hợp "bigtext" hook mở đầu.'
            : '';

    const userPrompt = `Tạo Project JSON hoàn chỉnh (ngôn ngữ: ${lang}, tổng thời lượng TỐI ĐA 60 giây) cho chủ đề lịch sử sau: "${topic}".${styleDirective}`;
    const project = await this.runWithAutoRepair(
      systemPromptVi,
      userPrompt,
      ProjectSchema,
      opts,
      normalizeLlmProject,
    );
    return enforceMaxProjectDuration(project, 60);
  }

  async reviseScene(
    scene: Scene,
    instruction: string,
    opts: ScriptGenerateOptions = {},
  ): Promise<Scene> {
    const userPrompt = [
      'Cảnh hiện tại (JSON):',
      JSON.stringify(scene, null, 2),
      '',
      `Yêu cầu chỉnh sửa: "${instruction}"`,
      `Giữ nguyên template "${scene.template}" và id "${scene.id}". Chỉ trả về JSON của Scene đã sửa.`,
    ].join('\n');

    return this.runWithAutoRepair(
      systemPromptVi,
      userPrompt,
      SceneSchema,
      opts,
      (raw) => normalizeLlmScene(raw, 0),
    );
  }

  async suggestMeta(project: Project, opts: ScriptGenerateOptions = {}): Promise<MetaSuggestion> {
    const summary = project.scenes
      .map((s, i) => `Scene ${String(i + 1)}: ${s.narration.text}`)
      .join('\n');
    const userPrompt = [
      `Đề xuất tiêu đề, mô tả và danh sách hashtag cho video short (ngôn ngữ: ${project.meta.lang}):`,
      `Chủ đề: ${project.meta.topic}`,
      summary,
      'Trả về JSON: { "title": "...", "description": "...", "hashtags": ["#...", ...] }',
    ].join('\n');

    return this.runWithAutoRepair(
      'Bạn là chuyên gia tối ưu SEO YouTube Shorts / TikTok lịch sử. Chỉ trả về JSON hợp lệ.',
      userPrompt,
      MetaSuggestionSchema,
      opts,
    );
  }
}
