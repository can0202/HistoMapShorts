import { ProviderError } from '../errors.js';
import {
  BaseLlmScriptProvider,
  MetaSuggestionSchema,
  bindFetch,
  fetchWithProviderTimeout,
  readHttpErrorDetail,
  type ChatMessage,
} from './base.js';
import type { ScriptGenerateOptions } from './types.js';

export { MetaSuggestionSchema };

export interface AnthropicConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

interface AnthropicResponseBody {
  content?: Array<{ type: string; text?: string }>;
}

export class AnthropicScriptProvider extends BaseLlmScriptProvider {
  readonly id = 'anthropic';
  readonly name = 'Anthropic Claude';

  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(config: AnthropicConfig) {
    super();
    this.apiKey = config.apiKey.trim();
    this.model = config.model ?? 'claude-sonnet-4-5';
    this.baseUrl = (config.baseUrl ?? 'https://api.anthropic.com').replace(/\/+$/, '');
    this.fetchFn = bindFetch(config.fetchImpl);
  }

  protected async callMessages(
    system: string,
    messages: ChatMessage[],
    opts: ScriptGenerateOptions = {},
  ): Promise<string> {
    if (!this.apiKey) {
      throw new ProviderError(
        'MISSING_API_KEY',
        this.id,
        'Anthropic API key is required. Configure it in Settings.',
      );
    }

    const res = await fetchWithProviderTimeout(
      this.fetchFn,
      this.id,
      this.name,
      `${this.baseUrl}/v1/messages`,
      {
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
      },
      opts,
    );

    if (res.status === 401 || res.status === 403) {
      const detail = await readHttpErrorDetail(res);
      throw new ProviderError('UNAUTHORIZED', this.id, detail || 'Invalid Anthropic API key.');
    }
    if (res.status === 429) {
      const detail = await readHttpErrorDetail(res);
      throw new ProviderError('RATE_LIMITED', this.id, detail || 'Anthropic rate limit exceeded.', {
        retryable: true,
      });
    }
    if (!res.ok) {
      const detail = await readHttpErrorDetail(res);
      throw new ProviderError(
        'NETWORK_ERROR',
        this.id,
        `Anthropic HTTP ${String(res.status)}${detail ? `: ${detail}` : ''}`,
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
  }
}
