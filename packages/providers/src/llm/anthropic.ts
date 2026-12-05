import {
  ProjectSchema,
  SceneSchema,
  computeSceneStarts,
  type Project,
  type Scene,
} from '@histomap/core';
import { z } from 'zod';
import { ProviderError } from '../errors.js';
import systemPromptVi from './prompts/script.vi.md?raw';
import type { MetaSuggestion, ScriptGenerateOptions, ScriptProvider } from './types.js';

export const MetaSuggestionSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  hashtags: z.array(z.string().min(1)).min(1),
});

export interface AnthropicConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

interface AnthropicResponseBody {
  content?: Array<{ type: string; text?: string }>;
}

export class AnthropicScriptProvider implements ScriptProvider {
  readonly id = 'anthropic';
  readonly name = 'Anthropic Claude';

  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: AnthropicConfig) {
    this.apiKey = config.apiKey.trim();
    this.model = config.model ?? 'claude-sonnet-4-5';
    this.baseUrl = (config.baseUrl ?? 'https://api.anthropic.com').replace(/\/+$/, '');
    this.fetchFn = config.fetchImpl ?? fetch;
  }

  private async callMessages(
    system: string,
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    opts: ScriptGenerateOptions = {},
  ): Promise<string> {
    if (!this.apiKey) {
      throw new ProviderError(
        'MISSING_API_KEY',
        this.id,
        'Anthropic API key is required. Configure it in Settings.',
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort(new Error('Anthropic request timed out'));
    }, opts.timeoutMs ?? 45_000);

    const onExternalAbort = () => {
      controller.abort(opts.signal?.reason);
    };
    opts.signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const res = await this.fetchFn(`${this.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 4096,
          system,
          messages,
        }),
        signal: controller.signal,
      });

      if (res.status === 401 || res.status === 403) {
        throw new ProviderError('UNAUTHORIZED', this.id, 'Invalid Anthropic API key.');
      }
      if (res.status === 429) {
        throw new ProviderError('RATE_LIMITED', this.id, 'Anthropic rate limit exceeded.', {
          retryable: true,
        });
      }
      if (!res.ok) {
        throw new ProviderError(
          'NETWORK_ERROR',
          this.id,
          `Anthropic HTTP ${String(res.status)}: ${res.statusText}`,
          { retryable: res.status >= 500 },
        );
      }

      const body = (await res.json()) as AnthropicResponseBody;
      const text = body.content?.find((c) => c.type === 'text')?.text;
      if (!text) {
        throw new ProviderError(
          'INVALID_RESPONSE',
          this.id,
          'Anthropic returned an empty response.',
        );
      }
      return text;
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      if (opts.signal?.aborted) {
        throw new ProviderError('ABORTED', this.id, 'AI request aborted.', { cause: err });
      }
      if (controller.signal.aborted) {
        throw new ProviderError('TIMEOUT', this.id, 'Anthropic request timed out.', {
          retryable: true,
          cause: err,
        });
      }
      throw new ProviderError(
        'NETWORK_ERROR',
        this.id,
        err instanceof Error ? err.message : 'Anthropic network error.',
        { retryable: true, cause: err },
      );
    } finally {
      clearTimeout(timeoutId);
      opts.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  private async runWithAutoRepair<T>(
    system: string,
    userPrompt: string,
    schema: z.ZodType<T>,
    opts: ScriptGenerateOptions = {},
  ): Promise<T> {
    const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
      { role: 'user', content: userPrompt },
    ];

    let lastError = 'Unknown schema error';
    for (let attempt = 0; attempt < 3; attempt++) {
      const rawText = await this.callMessages(system, messages, opts);
      const jsonText = extractJsonText(rawText);

      try {
        const parsed: unknown = JSON.parse(jsonText);
        const validated = schema.safeParse(parsed);
        if (validated.success) {
          return validated.data;
        }
        lastError = validated.error.issues
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ');
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Invalid JSON syntax';
      }

      // Auto-repair up to 2 times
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
      `AI failed to produce valid schema JSON after 2 auto-repairs: ${lastError}`,
    );
  }

  async generateScript(topic: string, opts: ScriptGenerateOptions = {}): Promise<Project> {
    const lang = opts.lang ?? 'vi';
    const userPrompt = `Tạo Project JSON hoàn chỉnh (ngôn ngữ: ${lang}) cho chủ đề lịch sử sau: "${topic}".`;
    const project = await this.runWithAutoRepair(systemPromptVi, userPrompt, ProjectSchema, opts);
    return {
      ...project,
      scenes: computeSceneStarts(project.scenes),
    };
  }

  async reviseScene(
    scene: Scene,
    instruction: string,
    opts: ScriptGenerateOptions = {},
  ): Promise<Scene> {
    const userPrompt = [
      `Cảnh hiện tại (JSON):`,
      JSON.stringify(scene, null, 2),
      '',
      `Yêu cầu chỉnh sửa: "${instruction}"`,
      `Giữ nguyên template "${scene.template}" và id "${scene.id}". Chỉ trả về JSON của Scene đã sửa.`,
    ].join('\n');

    return this.runWithAutoRepair(systemPromptVi, userPrompt, SceneSchema, opts);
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
