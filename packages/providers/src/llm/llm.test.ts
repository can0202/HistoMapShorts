import { MONGOL_SAMPLE_PROJECT } from '@histomap/core';
import { describe, expect, it, vi } from 'vitest';
import { AnthropicScriptProvider, ProviderError, generateSourcesTxt } from '../index.js';

function anthropicJsonResponse(text: string, status = 200): Response {
  return new Response(JSON.stringify({ content: [{ type: 'text', text }] }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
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
