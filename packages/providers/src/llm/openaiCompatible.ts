import { ProviderError } from '../errors.js';
import {
  BaseLlmScriptProvider,
  bindFetch,
  fetchWithProviderTimeout,
  readHttpErrorDetail,
  type ChatMessage,
} from './base.js';
import type { ScriptGenerateOptions } from './types.js';

export interface OpenAICompatibleConfig {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
  id?: string;
  name?: string;
  fetchImpl?: typeof fetch;
}

interface OpenAICompatibleResponseBody {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

interface OpenAIModelsListBody {
  data?: Array<{ id?: string }>;
}

/**
 * OpenAI-compatible Chat Completions provider (Ollama, LM Studio, vLLM, Groq, OpenAI, etc.).
 * Works 100% locally and free with Ollama (`http://127.0.0.1:11434/v1`) without an API key.
 */
export class OpenAICompatibleScriptProvider extends BaseLlmScriptProvider {
  readonly id: string;
  readonly name: string;

  private readonly baseUrl: string;
  private readonly model: string;
  private readonly apiKey: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: OpenAICompatibleConfig = {}) {
    super();
    this.id = config.id ?? 'ollama';
    this.name = config.name ?? 'Ollama / Local AI';
    this.baseUrl = (config.baseUrl ?? 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
    this.model = (config.model ?? 'qwen2.5:7b').trim() || 'qwen2.5:7b';
    this.apiKey = (config.apiKey ?? '').trim();
    this.fetchFn = bindFetch(config.fetchImpl);
  }

  static async listModels(
    baseUrl = 'http://127.0.0.1:11434/v1',
    apiKey = '',
    fetchImpl?: typeof fetch,
  ): Promise<string[]> {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const fetchFn = bindFetch(fetchImpl);
    const headers: Record<string, string> = {};
    if (apiKey.trim()) {
      headers.Authorization = `Bearer ${apiKey.trim()}`;
    }
    const res = await fetchWithProviderTimeout(
      fetchFn,
      'ollama',
      'Ollama / Local AI',
      `${cleanBase}/models`,
      { method: 'GET', headers },
      { timeoutMs: 8_000 },
    );
    if (!res.ok) {
      const detail = await readHttpErrorDetail(res);
      throw new ProviderError(
        'NETWORK_ERROR',
        'ollama',
        `HTTP ${String(res.status)}${detail ? `: ${detail}` : ''}`,
      );
    }
    const body = (await res.json()) as OpenAIModelsListBody;
    return (body.data ?? []).map((m) => m.id ?? '').filter((id) => id.length > 0);
  }

  private async postChat(
    system: string,
    messages: ChatMessage[],
    useJsonFormat: boolean,
    opts: ScriptGenerateOptions,
  ): Promise<Response> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }

    const payload: Record<string, unknown> = {
      model: this.model,
      messages: [{ role: 'system', content: system }, ...messages],
      temperature: 0.3,
      stream: false,
    };
    if (useJsonFormat) {
      payload.response_format = { type: 'json_object' };
    }

    try {
      return await fetchWithProviderTimeout(
        this.fetchFn,
        this.id,
        this.name,
        `${this.baseUrl}/chat/completions`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        },
        opts,
      );
    } catch (err) {
      if (
        err instanceof ProviderError &&
        err.code === 'NETWORK_ERROR' &&
        (this.baseUrl.includes('127.0.0.1') || this.baseUrl.includes('localhost'))
      ) {
        throw new ProviderError(
          'NETWORK_ERROR',
          this.id,
          `Cannot reach ${this.baseUrl}. Make sure Ollama (ollama.com) is installed and running (ollama serve + ollama pull ${this.model}).`,
          { retryable: true, cause: err },
        );
      }
      throw err;
    }
  }

  protected async callMessages(
    system: string,
    messages: ChatMessage[],
    opts: ScriptGenerateOptions = {},
  ): Promise<string> {
    let res = await this.postChat(system, messages, true, opts);
    // Some OpenAI-compatible servers reject `response_format: { type: 'json_object' }` with 400
    if (res.status === 400) {
      res = await this.postChat(system, messages, false, opts);
    }

    if (res.status === 401 || res.status === 403) {
      const detail = await readHttpErrorDetail(res);
      throw new ProviderError('UNAUTHORIZED', this.id, detail || `${this.name}: Invalid API key.`);
    }
    if (res.status === 429) {
      const detail = await readHttpErrorDetail(res);
      throw new ProviderError(
        'RATE_LIMITED',
        this.id,
        detail || `${this.name}: Rate limit exceeded.`,
        { retryable: true },
      );
    }
    if (!res.ok) {
      const detail = await readHttpErrorDetail(res);
      throw new ProviderError(
        'NETWORK_ERROR',
        this.id,
        `${this.name} (${this.model}) HTTP ${String(res.status)}${detail ? `: ${detail}` : ''}`,
        { retryable: res.status >= 500 },
      );
    }

    const body = (await res.json()) as OpenAICompatibleResponseBody;
    const text = body.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new ProviderError(
        'INVALID_RESPONSE',
        this.id,
        `${this.name} returned an empty response.`,
      );
    }
    return text;
  }
}
