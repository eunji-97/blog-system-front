export class ApiClientError extends Error {
  readonly status: number | null;
  readonly code: string | null;
  readonly userMessage: string;
  readonly isNetworkError: boolean;

  constructor(params: {
    status: number | null;
    code: string | null;
    userMessage: string;
    isNetworkError?: boolean;
  }) {
    super(params.userMessage);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.code = params.code;
    this.userMessage = params.userMessage;
    this.isNetworkError = params.isNetworkError ?? false;
  }
}

export function isApiClientError(error: unknown): error is ApiClientError {
  return error instanceof ApiClientError;
}
