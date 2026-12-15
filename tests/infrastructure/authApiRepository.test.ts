import type { AuthTokens, TokenStoragePort } from '@/application/ports';
import { ApiClient, AuthApiRepository, type FetchLike } from '@/infrastructure';

function createMemoryTokenStorage(initial: AuthTokens | null = null): TokenStoragePort {
  let current: AuthTokens | null = initial;
  return {
    getTokens: jest.fn(async () => current),
    saveTokens: jest.fn(async (tokens) => {
      current = tokens;
    }),
    clearTokens: jest.fn(async () => {
      current = null;
    }),
  };
}

function createJsonResponse(status: number, body?: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as Response;
}

describe('AuthApiRepository', () => {
  it('회원가입, 로그인, 내 정보 조회(상대 프로필 이미지 URL 결합), 로그아웃 엔드포인트를 호출한다', async () => {
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(
        createJsonResponse(201, {
          id: 1,
          email: 'hello@example.com',
          nickname: '초록하루',
          profileImageUrl: null,
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          accessToken: 'acc-1',
          tokenType: 'Bearer',
          expiresInSeconds: 1800,
          refreshToken: 'ref-1',
          refreshTokenExpiresInSeconds: 1209600,
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          id: 1,
          email: 'hello@example.com',
          nickname: '초록하루',
          profileImageUrl: '/api/v1/profile-images/avatar.png',
        }),
      )
      .mockResolvedValueOnce(createJsonResponse(204));

    const tokenStorage = createMemoryTokenStorage({
      accessToken: 'acc-1',
      refreshToken: 'ref-1',
    });
    const apiClient = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage,
      fetchImpl: fetchMock,
    });
    const repository = new AuthApiRepository(apiClient, 'http://localhost:8080');

    const registered = await repository.register({
      email: 'hello@example.com',
      rawPassword: 'Password1!',
      nickname: '초록하루',
    });
    expect(registered.profileImageUrl).toBeNull();

    const tokens = await repository.login({
      email: 'hello@example.com',
      rawPassword: 'Password1!',
    });
    expect(tokens.accessToken).toBe('acc-1');

    const me = await repository.getMe();
    expect(me.profileImageUrl).toBe('http://localhost:8080/api/v1/profile-images/avatar.png');

    await repository.logout('ref-1');
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
