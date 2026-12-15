import { isApiClientError, type AuthTokens, type TokenStoragePort } from '@/application/ports';
import { ApiClient, type FetchLike } from '@/infrastructure/api/apiClient';

function createMemoryTokenStorage(initial: AuthTokens | null = null): TokenStoragePort {
  let current: AuthTokens | null = initial;
  return {
    getTokens: jest.fn(async () => current),
    saveTokens: jest.fn(async (tokens: AuthTokens) => {
      current = tokens;
    }),
    clearTokens: jest.fn(async () => {
      current = null;
    }),
  };
}

function createJsonResponse(status: number, body?: unknown): Response {
  const textBody = body === undefined ? '' : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => textBody,
  } as Response;
}

describe('ApiClient', () => {
  it('공개 요청에 쿼리 파라미터를 직렬화하고 undefined 파라미터를 제외한다', async () => {
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(createJsonResponse(200, { items: [], totalElements: 0 }));

    const client = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage: createMemoryTokenStorage(),
      fetchImpl: fetchMock,
    });

    const result = await client.request<{ items: unknown[]; totalElements: number }>({
      method: 'GET',
      path: '/posts',
      query: { page: 0, size: 20, visibility: undefined },
    });

    expect(result.totalElements).toBe(0);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/posts?page=0&size=20',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('보호 요청에 Bearer 헤더를 첨부하고 204 No Content 응답을 정상 처리한다', async () => {
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(createJsonResponse(204));

    const client = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage: createMemoryTokenStorage({
        accessToken: 'token-abc',
        refreshToken: 'refresh-abc',
      }),
      fetchImpl: fetchMock,
    });

    const result = await client.request<void>({
      method: 'DELETE',
      path: '/posts/10',
      auth: 'required',
    });

    expect(result).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/posts/10',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer token-abc',
        }),
      }),
    );
  });

  it('보호 요청이 401을 받으면 리프레시 토큰으로 회전 갱신한 뒤 원래 요청을 1회 재시도한다', async () => {
    const tokenStorage = createMemoryTokenStorage({
      accessToken: 'expired-access',
      refreshToken: 'valid-refresh',
    });
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(
        createJsonResponse(401, { code: 'EXPIRED_TOKEN', message: '만료된 액세스 토큰입니다.' }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          accessToken: 'fresh-access',
          refreshToken: 'rotated-refresh',
        }),
      )
      .mockResolvedValueOnce(createJsonResponse(200, { id: 1, nickname: '초록하루' }));

    const client = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage,
      fetchImpl: fetchMock,
    });

    const me = await client.request<{ id: number; nickname: string }>({
      method: 'GET',
      path: '/members/me',
      auth: 'required',
    });

    expect(me).toEqual({ id: 1, nickname: '초록하루' });
    expect(await tokenStorage.getTokens()).toEqual({
      accessToken: 'fresh-access',
      refreshToken: 'rotated-refresh',
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('동시에 발생한 여러 401 요청에서 토큰 재발급 요청을 1회만 수행한다', async () => {
    const tokenStorage = createMemoryTokenStorage({
      accessToken: 'expired-access',
      refreshToken: 'valid-refresh',
    });
    let refreshCount = 0;

    const fetchMock = jest.fn<ReturnType<FetchLike>, Parameters<FetchLike>>(async (input, init) => {
      const url = String(input);
      const headers = init?.headers as Record<string, string>;

      if (url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        return createJsonResponse(200, {
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
        });
      }

      if (headers.Authorization === 'Bearer expired-access') {
        return createJsonResponse(401, { code: 'EXPIRED_TOKEN' });
      }

      return createJsonResponse(200, { ok: true });
    });

    const client = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage,
      fetchImpl: fetchMock,
    });

    const [first, second] = await Promise.all([
      client.request<{ ok: boolean }>({ method: 'GET', path: '/members/me', auth: 'required' }),
      client.request<{ ok: boolean }>({ method: 'GET', path: '/posts/me', auth: 'required' }),
    ]);

    expect(first).toEqual({ ok: true });
    expect(second).toEqual({ ok: true });
    expect(refreshCount).toBe(1);
  });

  it('리프레시 토큰 재발급이 401로 실패하면 토큰을 삭제하고 onSessionExpired를 호출한다', async () => {
    const tokenStorage = createMemoryTokenStorage({
      accessToken: 'expired-access',
      refreshToken: 'reused-refresh',
    });
    const onSessionExpired = jest.fn();

    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(createJsonResponse(401, { code: 'EXPIRED_TOKEN' }))
      .mockResolvedValueOnce(createJsonResponse(401, { code: 'REUSED_REFRESH_TOKEN' }));

    const client = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage,
      fetchImpl: fetchMock,
      onSessionExpired,
    });

    await expect(
      client.request({ method: 'GET', path: '/members/me', auth: 'required' }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'EXPIRED_TOKEN',
    });

    expect(await tokenStorage.getTokens()).toBeNull();
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('네트워크 예외 발생 시 ApiClientError(isNetworkError=true)를 던진다', async () => {
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockRejectedValueOnce(new Error('Network down'));

    const client = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage: createMemoryTokenStorage(),
      fetchImpl: fetchMock,
    });

    try {
      await client.request({ method: 'GET', path: '/posts' });
      throw new Error('should have failed');
    } catch (error) {
      expect(isApiClientError(error)).toBe(true);
      if (isApiClientError(error)) {
        expect(error.isNetworkError).toBe(true);
        expect(error.userMessage).toBe('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    }
  });
});
