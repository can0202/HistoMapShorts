import { MONGOL_SAMPLE_PROJECT, getProjectDuration } from '@histomap/core';
import { describe, expect, it, vi } from 'vitest';
import {
  AnthropicScriptProvider,
  GeminiScriptProvider,
  OpenAICompatibleScriptProvider,
  ProviderError,
  generateSourcesTxt,
} from '../index.js';
import { enforceMaxProjectDuration } from './base.js';

function anthropicJsonResponse(text: string, status = 200): Response {
  return new Response(JSON.stringify({ content: [{ type: 'text', text }] }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function geminiJsonResponse(text: string, status = 200): Response {
  return new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  );
}

function openAiJsonResponse(text: string, status = 200): Response {
  return new Response(
    JSON.stringify({ choices: [{ message: { content: text } }] }),
    {
      status,
      headers: { 'Content-Type': 'application/json' },
    },
  );
}

describe('@histomap/providers AnthropicScriptProvider & sources.txt', () => {
  it('throws MISSING_API_KEY without calling network when apiKey is empty', async () => {
    const mockFetch = vi.fn<typeof fetch>();
    const provider = new AnthropicScriptProvider({ apiKey: '', fetchImpl: mockFetch });
    await expect(provider.generateScript('Trận Bạch Đằng')).rejects.toMatchObject({
      code: 'MISSING_API_KEY',
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('auto-repairs broken JSON up to 2 times and succeeds when repaired', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(anthropicJsonResponse('{ broken json'))
      .mockResolvedValueOnce(anthropicJsonResponse(JSON.stringify({ invalid: 'schema' })))
      .mockResolvedValueOnce(anthropicJsonResponse(JSON.stringify(MONGOL_SAMPLE_PROJECT)));

    const provider = new AnthropicScriptProvider({
      apiKey: 'sk-ant-test',
      fetchImpl: mockFetch,
    });

    const project = await provider.generateScript('Nếu Mông Cổ không rút quân');
    expect(project.scenes).toHaveLength(3);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('fails with INVALID_RESPONSE if JSON stays broken after 2 auto-repairs', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockImplementation(() => Promise.resolve(anthropicJsonResponse('not json at all')));

    const provider = new AnthropicScriptProvider({
      apiKey: 'sk-ant-test',
      fetchImpl: mockFetch,
    });

    await expect(provider.generateScript('Test')).rejects.toBeInstanceOf(ProviderError);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('revises a single scene and suggests metadata', async () => {
    const revised = structuredClone(MONGOL_SAMPLE_PROJECT.scenes[0]);
    if (!revised) throw new Error('Expected sample scene');
    revised.duration = 4;
    revised.caption = 'Cảnh rút gọn';

    const meta = {
      title: 'Nếu Mông Cổ không rút quân năm 1241?',
      description: 'Giả định lịch sử về cuộc tiến công châu Âu.',
      hashtags: ['#lichsu', '#histomap', '#whatif'],
    };

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        anthropicJsonResponse(`\`\`\`json\n${JSON.stringify(revised)}\n\`\`\``),
      )
      .mockResolvedValueOnce(anthropicJsonResponse(JSON.stringify(meta)));

    const provider = new AnthropicScriptProvider({
      apiKey: 'sk-ant-test',
      fetchImpl: mockFetch,
    });

    const outScene = await provider.reviseScene(revised, 'Rút ngắn còn 4 giây');
    expect(outScene.duration).toBe(4);
    expect(outScene.caption).toBe('Cảnh rút gọn');

    const outMeta = await provider.suggestMeta(MONGOL_SAMPLE_PROJECT);
    expect(outMeta.hashtags).toContain('#histomap');
  });

  it('exports sources.txt with claim verification status and illustration note', () => {
    const txt = generateSourcesTxt(MONGOL_SAMPLE_PROJECT);
    expect(txt).toContain('=== SOURCES & CLAIMS ===');
    expect(txt).toContain('Britannica');
    expect(txt).toContain('VERIFIED');
    expect(txt).toContain('illustrative visualizations');
  });
});

describe('@histomap/providers GeminiScriptProvider & OpenAICompatibleScriptProvider', () => {
  it('Gemini throws MISSING_API_KEY without network call when key is empty', async () => {
    const mockFetch = vi.fn<typeof fetch>();
    const provider = new GeminiScriptProvider({ apiKey: '', fetchImpl: mockFetch });
    await expect(provider.generateScript('Trận Bạch Đằng')).rejects.toMatchObject({
      code: 'MISSING_API_KEY',
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('Gemini generates script with auto-repair and maps 429 rate limits', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(geminiJsonResponse('{ bad json'))
      .mockResolvedValueOnce(geminiJsonResponse(JSON.stringify(MONGOL_SAMPLE_PROJECT)))
      .mockResolvedValue(new Response('Quota', { status: 429, statusText: 'Too Many Requests' }));

    const provider = new GeminiScriptProvider({
      apiKey: 'AIza-test',
      model: 'gemini-2.5-flash',
      fetchImpl: mockFetch,
    });

    const project = await provider.generateScript('Mông Cổ 1241');
    expect(project.scenes).toHaveLength(3);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const firstUrl = mockFetch.mock.calls[0]?.[0];
    expect(typeof firstUrl === 'string' ? firstUrl : '').toContain(
      'gemini-2.5-flash:generateContent',
    );

    await expect(provider.suggestMeta(project)).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    });
  });

  it('Gemini auto-discovers an active model when configured model returns HTTP 404', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              message:
                'This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite.',
            },
          }),
          { status: 404 },
        ),
      )
      .mockResolvedValueOnce(geminiJsonResponse(JSON.stringify(MONGOL_SAMPLE_PROJECT)));

    const provider = new GeminiScriptProvider({
      apiKey: 'AIza-test',
      model: 'gemini-2.5-flash',
      fetchImpl: mockFetch,
    });

    const project = await provider.generateScript('Nước ta đổi tên bao nhiêu lần?');
    expect(project.scenes).toHaveLength(3);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const retriedUrl = mockFetch.mock.calls[1]?.[0];
    expect(typeof retriedUrl === 'string' ? retriedUrl : '').toContain(
      'gemini-3.5-flash-lite:generateContent',
    );
  });

  it('Ollama / OpenAI-compatible runs locally without an API key and falls back on 400 response_format', async () => {
    const revised = structuredClone(MONGOL_SAMPLE_PROJECT.scenes[0]);
    if (!revised) throw new Error('Expected sample scene');
    revised.duration = 5;

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Unsupported response_format', { status: 400 }))
      .mockResolvedValueOnce(openAiJsonResponse(JSON.stringify(revised)));

    const provider = new OpenAICompatibleScriptProvider({
      baseUrl: 'http://127.0.0.1:11434/v1',
      model: 'qwen2.5:7b',
      fetchImpl: mockFetch,
    });

    const out = await provider.reviseScene(revised, 'Đổi thời lượng thành 5s');
    expect(out.duration).toBe(5);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const firstHeaders = mockFetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(firstHeaders.Authorization).toBeUndefined();
  });

  it('normalizes shorthand LLM scene shapes (string bigtext lines, country basemap, missing boilerplate) and fails over on 503', async () => {
    const shorthandProject = {
      meta: { title: 'Tên nước Việt Nam' },
      scenes: [
        {
          template: 'bigtext',
          duration: 3,
          narration: { text: 'Nước ta đã đổi tên bao nhiêu lần?' },
          data: { lines: ['NƯỚC TA', 'ĐỔI TÊN BAO NHIÊU LẦN?'] },
        },
        {
          template: 'map',
          duration: 5,
          caption: 'Từ Văn Lang đến Đại Việt',
          narration: 'Khởi đầu từ nhà nước Văn Lang.',
          data: {
            basemap: 'vietnam',
            markers: [{ lonlat: [105.85, 21.03], label: 'Thăng Long', kind: 'capital' }],
          },
        },
      ],
    };

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { message: 'This model is currently experiencing high demand.' },
          }),
          { status: 503 },
        ),
      )
      .mockResolvedValueOnce(geminiJsonResponse(JSON.stringify(shorthandProject)));

    const provider = new GeminiScriptProvider({
      apiKey: 'AIza-test',
      model: 'gemini-4-hydrogen',
      fetchImpl: mockFetch,
    });

    const project = await provider.generateScript('Nước ta đã đổi tên bao nhiêu lần?');
    expect(project.scenes).toHaveLength(2);
    expect(project.scenes[0]?.template).toBe('bigtext');
    expect(project.scenes[1]?.template).toBe('map');
    const retryUrl = mockFetch.mock.calls[1]?.[0];
    expect(typeof retryUrl === 'string' ? retryUrl : '').toContain(
      'gemini-3.5-flash-lite:generateContent',
    );
  });

  it('enforces max 60s total duration across generated scenes', () => {
    const overlong = structuredClone(MONGOL_SAMPLE_PROJECT);
    overlong.scenes = Array.from({ length: 10 }, (_, idx) => {
      const base = structuredClone(MONGOL_SAMPLE_PROJECT.scenes[idx % 3]);
      if (!base) throw new Error('Missing sample scene');
      return {
        ...base,
        id: `over-${String(idx + 1)}`,
        duration: 9,
      };
    });

    expect(getProjectDuration(overlong)).toBe(90);
    const capped = enforceMaxProjectDuration(overlong, 60);
    expect(getProjectDuration(capped)).toBeLessThanOrEqual(60);
    expect(capped.scenes[0]?.start).toBe(0);
    expect(capped.scenes[1]?.start).toBe(capped.scenes[0]?.duration);
  });

  it('passes preferredTemplate=terra directive and populates animated camera & hookLines', async () => {
    const terraShorthand = {
      meta: { title: 'Việt Nam qua các tên gọi' },
      scenes: [
        {
          template: 'terra',
          duration: 6,
          caption: 'Văn Lang - Âu Lạc',
          narration: { text: 'Khởi đầu từ nhà nước Văn Lang.' },
          data: {
            basemap: 'vietnam',
            terrainStyle: 'olive',
            callouts: [{ lonlat: [105.85, 21.03], text: 'Cổ Loa' }],
          },
        },
      ],
    };

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(geminiJsonResponse(JSON.stringify(terraShorthand)));

    const provider = new GeminiScriptProvider({
      apiKey: 'AIza-test',
      model: 'gemini-3.5-flash-lite',
      fetchImpl: mockFetch,
    });

    const project = await provider.generateScript('Lịch sử tên nước', {
      preferredTemplate: 'terra',
    });

    const rawBody = mockFetch.mock.calls[0]?.[1]?.body;
    const reqBody = typeof rawBody === 'string' ? rawBody : '';
    expect(reqBody).toContain('terra');
    const firstScene = project.scenes[0];
    expect(firstScene?.template).toBe('terra');
    if (firstScene?.template === 'terra') {
      expect(firstScene.data.basemap).toEqual({ bbox: [100, 8, 112, 24] });
      expect(firstScene.data.hookLines[0]?.text).toBe('Văn Lang - Âu Lạc');
      expect(firstScene.data.camera.length).toBeGreaterThanOrEqual(2);
    }
  });
});
