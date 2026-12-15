import type { AuthTokens, TokenStoragePort } from '@/application/ports';

import { API_V1_PREFIX, resolveApiOrigin } from './apiConfig';
import { createApiError, createNetworkError, type ServerErrorPayload } from './apiErrorMapper';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type AuthMode = 'none' | 'optional' | 'required';

export interface ApiRequestOptions {
  readonly method: HttpMethod;
  readonly path: string;
  readonly query?: Readonly<Record<string, string | number | undefined>>;
  readonly body?: unknown;
  readonly formData?: FormData;
  readonly auth?: AuthMode;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ApiClientConfig {
  readonly apiOrigin?: string;
  readonly tokenStorage: TokenStoragePort;
  readonly fetchImpl?: FetchLike;
  readonly onSessionExpired?: () => void;
}

interface RefreshTokenResponseDto {
  readonly accessToken: string;
  readonly refreshToken: string;
}

const REFRESH_ENDPOINT = '/auth/refresh';
const NO_REFRESH_PATHS = new Set(['/auth/login', '/auth/refresh', '/auth/logout']);

function buildUrl(
  apiOrigin: string,
  path: string,
  query?: Readonly<Record<string, string | number | undefined>>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = `${apiOrigin}${API_V1_PREFIX}${normalizedPath}`;

  if (!query) {
    return base;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }
  const queryString = params.toString();
  return queryString.length > 0 ? `${base}?${queryString}` : base;
}

async function parseJsonSafely(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  const text = await response.text();
  if (text.trim().length === 0) {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export class ApiClient {
  private readonly apiOrigin: string;
  private readonly tokenStorage: TokenStoragePort;
  private readonly fetchImpl: FetchLike;
  private readonly onSessionExpired?: () => void;
  private inFlightRefresh: Promise<AuthTokens | null> | null = null;

  constructor(config: ApiClientConfig) {
    this.apiOrigin = resolveApiOrigin(config.apiOrigin);
    this.tokenStorage = config.tokenStorage;
    this.fetchImpl = config.fetchImpl ?? ((url, init) => fetch(url, init));
    this.onSessionExpired = config.onSessionExpired;
  }

  async request<T>(options: ApiRequestOptions): Promise<T> {
    return this.executeRequest<T>(options, false);
  }

  private async executeRequest<T>(options: ApiRequestOptions, isRetry: boolean): Promise<T> {
    const authMode = options.auth ?? 'none';
    const tokens = authMode === 'none' ? null : await this.tokenStorage.getTokens();
    const headers = this.buildHeaders(options, tokens?.accessToken ?? null);
    const url = buildUrl(this.apiOrigin, options.path, options.query);

    const response = await this.performFetch(url, options, headers);
    const parsed = await parseJsonSafely(response);

    if (response.ok) {
      return parsed as T;
    }

    const errorPayload = this.asErrorPayload(parsed);
    if (this.shouldAttemptRefresh(response.status, options.path, authMode, isRetry, tokens)) {
      const refreshed = await this.refreshTokensSingleFlight(tokens!.refreshToken);
      if (refreshed !== null) {
        return this.executeRequest<T>(options, true);
      }
    }

    throw createApiError(response.status, errorPayload);
  }

  private buildHeaders(
    options: ApiRequestOptions,
    accessToken: string | null,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (options.body !== undefined && options.formData === undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (accessToken !== null) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    return headers;
  }

  private async performFetch(
    url: string,
    options: ApiRequestOptions,
    headers: Record<string, string>,
  ): Promise<Response> {
    const requestBody =
      options.formData ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined);

    try {
      return await this.fetchImpl(url, {
        method: options.method,
        headers,
        body: requestBody,
      });
    } catch {
      throw createNetworkError();
    }
  }

  private asErrorPayload(parsed: unknown): ServerErrorPayload | null {
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    return parsed as ServerErrorPayload;
  }

  private shouldAttemptRefresh(
    status: number,
    path: string,
    authMode: AuthMode,
    isRetry: boolean,
    tokens: AuthTokens | null,
  ): boolean {
    if (status !== 401 || isRetry || authMode === 'none' || tokens === null) {
      return false;
    }
    return !NO_REFRESH_PATHS.has(path);
  }

  private async refreshTokensSingleFlight(refreshToken: string): Promise<AuthTokens | null> {
    if (this.inFlightRefresh !== null) {
      return this.inFlightRefresh;
    }

    const promise = this.performRefresh(refreshToken).finally(() => {
      this.inFlightRefresh = null;
    });
    this.inFlightRefresh = promise;
    return promise;
  }

  private async performRefresh(refreshToken: string): Promise<AuthTokens | null> {
    const url = buildUrl(this.apiOrigin, REFRESH_ENDPOINT);

    try {
      const response = await this.fetchImpl(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await this.handleExpiredSession();
        return null;
      }

      const data = (await parseJsonSafely(response)) as RefreshTokenResponseDto | null;
      if (!data?.accessToken || !data?.refreshToken) {
        await this.handleExpiredSession();
        return null;
      }

      const rotated: AuthTokens = {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      };
      await this.tokenStorage.saveTokens(rotated);
      return rotated;
    } catch {
      return null;
    }
  }

  private async handleExpiredSession(): Promise<void> {
    await this.tokenStorage.clearTokens();
    this.onSessionExpired?.();
  }
}
