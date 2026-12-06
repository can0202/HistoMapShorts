import { ProviderError } from '../errors.js';
import {
  BaseLlmScriptProvider,
  bindFetch,
  fetchWithProviderTimeout,
  readHttpErrorDetail,
  type ChatMessage,
} from './base.js';
import type { ScriptGenerateOptions } from './types.js';

export interface GeminiConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

interface GeminiResponseBody {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: { message?: string };
}

interface GeminiModelsListBody {
  models?: Array<{
    name?: string;
    supportedGenerationMethods?: string[];
  }>;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function normalizeGeminiModelId(raw?: string): string {
  const cleaned = (raw ?? DEFAULT_GEMINI_MODEL).trim().replace(/^models\//i, '');
  return cleaned || DEFAULT_GEMINI_MODEL;
}

function isScriptCompatibleGeminiModel(id: string): boolean {
  const lower = id.toLowerCase();
  if (!lower.startsWith('gemini')) return false;
  const blocked = [
    'embedding',
    'imagen',
    'veo',
    'tts',
    'audio',
    'robotics',
    'computer-use',
    'aqa',
    '2.0',
    '1.5',
    '1.0',
  ];
  return !blocked.some((token) => lower.includes(token));
}

function scoreGeminiModel(id: string): number {
  const lower = id.toLowerCase();
  if (lower === DEFAULT_GEMINI_MODEL) return 10_000;
  // Prefer stable / Flash-Lite / Flash models over experimental codenames (e.g. gemini-4-hydrogen)
  const isFlash = lower.includes('flash');
  const isPro = lower.includes('pro');
  if (!isFlash && !isPro) return -1_000;

  const verMatch = /gemini-(\d+(?:\.\d+)?)/.exec(lower);
  const version = verMatch ? Number.parseFloat(verMatch[1] ?? '0') : 0;
  let score = version * 100;
  if (lower.includes('flash-lite')) score += 60;
  else if (isFlash) score += 45;
  else if (isPro) score += 20;
  if (lower.includes('preview') || lower.includes('exp') || lower.includes('latest')) score -= 10;
  return score;
}

function extractSuggestedModel(detail: string): string | null {
  const cleanId = (raw: string): string => raw.replace(/[.,;:]+$/, '');
  const useMatch = /use\s+models\/([a-zA-Z0-9._-]+)/i.exec(detail);
  if (useMatch?.[1]) return cleanId(useMatch[1]);

  const match = /models\/([a-zA-Z0-9._-]+)/g;
  const candidates: string[] = [];
  let m: RegExpExecArray | null = match.exec(detail);
  while (m) {
    if (m[1]) candidates.push(cleanId(m[1]));
    m = match.exec(detail);
  }
  return candidates.length > 1 ? (candidates[candidates.length - 1] ?? null) : null;
}

export async function listGeminiModels(
  apiKey: string,
  baseUrl = 'https://generativelanguage.googleapis.com',
  fetchImpl?: typeof fetch,
  opts: ScriptGenerateOptions = {},
): Promise<string[]> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new ProviderError(
      'MISSING_API_KEY',
      'gemini',
      'Gemini API key is required. Configure it in Settings.',
    );
  }
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const fetchFn = bindFetch(fetchImpl);
  const res = await fetchWithProviderTimeout(
    fetchFn,
    'gemini',
    'Google Gemini',
    `${cleanBase}/v1beta/models?pageSize=100`,
    {
      method: 'GET',
      headers: {
        'x-goog-api-key': trimmedKey,
      },
    },
    opts,
  );

  if (res.status === 401 || res.status === 403) {
    const detail = await readHttpErrorDetail(res);
    throw new ProviderError('UNAUTHORIZED', 'gemini', detail || 'Invalid Gemini API key.');
  }
  if (!res.ok) {
    const detail = await readHttpErrorDetail(res);
    throw new ProviderError(
      'NETWORK_ERROR',
      'gemini',
      `Gemini models HTTP ${String(res.status)}${detail ? `: ${detail}` : ''}`,
      { retryable: res.status >= 500 },
    );
  }

  const body = (await res.json()) as GeminiModelsListBody;
  const ids = (body.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => (m.name ?? '').replace(/^models\//i, ''))
    .filter((id) => id.length > 0 && isScriptCompatibleGeminiModel(id));

  return [...new Set(ids)].sort((a, b) => scoreGeminiModel(b) - scoreGeminiModel(a));
}

export class GeminiScriptProvider extends BaseLlmScriptProvider {
  readonly id = 'gemini';
  readonly name = 'Google Gemini';

  private readonly apiKey: string;
  private activeModel: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private fallbackAttempted = false;

  constructor(config: GeminiConfig) {
    super();
    this.apiKey = config.apiKey.trim();
    this.activeModel = normalizeGeminiModelId(config.model);
    this.baseUrl = (config.baseUrl ?? 'https://generativelanguage.googleapis.com').replace(
      /\/+$/,
      '',
    );
    this.fetchFn = bindFetch(config.fetchImpl);
  }

  static listModels(
    apiKey: string,
    baseUrl?: string,
    fetchImpl?: typeof fetch,
  ): Promise<string[]> {
    return listGeminiModels(apiKey, baseUrl, fetchImpl);
  }

  private postGenerateContent(
    modelId: string,
    system: string,
    messages: ChatMessage[],
    opts: ScriptGenerateOptions,
  ): Promise<Response> {
    const endpoint = `${this.baseUrl}/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
    return fetchWithProviderTimeout(
      this.fetchFn,
      this.id,
      this.name,
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.4,
            maxOutputTokens: 8192,
          },
        }),
      },
      opts,
    );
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
        'Gemini API key is required. Configure it in Settings (free tier at aistudio.google.com).',
      );
    }

    let res = await this.postGenerateContent(this.activeModel, system, messages, opts);
    let preReadDetail: string | null = null;

    const shouldTryFallback =
      (res.status === 404 || res.status === 503 || res.status === 429) && !this.fallbackAttempted;

    if (shouldTryFallback) {
      this.fallbackAttempted = true;
      preReadDetail = await readHttpErrorDetail(res);
      const tried = new Set<string>([this.activeModel]);

      const tryCandidate = async (candidate: string): Promise<boolean> => {
        if (tried.has(candidate)) return false;
        tried.add(candidate);
        const retryRes = await this.postGenerateContent(candidate, system, messages, opts);
        if (retryRes.status !== 404 && retryRes.status !== 503 && retryRes.status !== 429) {
          this.activeModel = candidate;
          res = retryRes;
          preReadDetail = null;
          return true;
        }
        preReadDetail = await readHttpErrorDetail(retryRes);
        return false;
      };

      const quickCandidates: string[] = [];
      const suggested = extractSuggestedModel(preReadDetail);
      if (suggested) quickCandidates.push(suggested);
      if (DEFAULT_GEMINI_MODEL !== suggested) quickCandidates.push(DEFAULT_GEMINI_MODEL);

      let recovered = false;
      for (const candidate of quickCandidates) {
        if (await tryCandidate(candidate)) {
          recovered = true;
          break;
        }
      }

      if (!recovered) {
        try {
          const available = await listGeminiModels(this.apiKey, this.baseUrl, this.fetchFn, opts);
          for (const candidate of available.slice(0, 4)) {
            if (await tryCandidate(candidate)) {
              break;
            }
          }
        } catch {
          // Keep last error response if listing fails
        }
      }
    }

    if (res.status === 401 || res.status === 403) {
      const detail = preReadDetail ?? (await readHttpErrorDetail(res));
      throw new ProviderError('UNAUTHORIZED', this.id, detail || 'Invalid Gemini API key.');
    }
    if (res.status === 429) {
      const detail = preReadDetail ?? (await readHttpErrorDetail(res));
      throw new ProviderError(
        'RATE_LIMITED',
        this.id,
        detail || 'Gemini free tier rate limit exceeded. Wait a moment and retry.',
        { retryable: true },
      );
    }
    if (!res.ok) {
      const detail = preReadDetail ?? (await readHttpErrorDetail(res));
      throw new ProviderError(
        'NETWORK_ERROR',
        this.id,
        `Gemini (${this.activeModel}) HTTP ${String(res.status)}${detail ? `: ${detail}` : ''}`,
        { retryable: res.status >= 500 },
      );
    }

    const body = (await res.json()) as GeminiResponseBody;
    const parts = body.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .map((p) => p.text ?? '')
      .join('')
      .trim();
    if (!text) {
      throw new ProviderError(
        'INVALID_RESPONSE',
        this.id,
        body.error?.message ?? 'Gemini returned an empty response.',
      );
    }
    return text;
  }
}
