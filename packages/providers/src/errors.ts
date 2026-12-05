export type ProviderErrorCode =
  | 'MISSING_API_KEY'
  | 'UNAUTHORIZED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly provider: string;
  readonly retryable: boolean;

  constructor(
    code: ProviderErrorCode,
    provider: string,
    message: string,
    opts?: { retryable?: boolean; cause?: unknown },
  ) {
    super(message, { cause: opts?.cause });
    this.name = 'ProviderError';
    this.code = code;
    this.provider = provider;
    this.retryable = opts?.retryable ?? false;
  }
}
