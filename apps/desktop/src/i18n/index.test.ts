import { describe, expect, it } from 'vitest';
import { getMessages } from './index.js';

describe('desktop i18n', () => {
  it('returns Vietnamese messages by default and English messages when selected', () => {
    const vi = getMessages('vi');
    const en = getMessages('en');
    expect(vi.app.name).toBe('HistoMap Shorts');
    expect(vi.app.milestone).toContain('M1');
    expect(en.app.milestone).toContain('M1');
    expect(vi.nav.language).not.toBe(en.nav.language);
  });
});
