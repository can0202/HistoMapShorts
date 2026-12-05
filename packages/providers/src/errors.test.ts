import { describe, expect, it } from 'vitest';
import { ProviderError } from './index.js';

describe('@histomap/providers errors', () => {
  it('constructs typed ProviderError with retryable metadata', () => {
    const err = new ProviderError('RATE_LIMITED', 'anthropic', 'Too many requests', {
      retryable: true,
    });
    expect(err.name).toBe('ProviderError');
    expect(err.code).toBe('RATE_LIMITED');
    expect(err.provider).toBe('anthropic');
    expect(err.retryable).toBe(true);
    expect(err.message).toBe('Too many requests');
  });
});
