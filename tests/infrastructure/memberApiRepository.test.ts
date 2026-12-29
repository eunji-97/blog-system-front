import type { AuthTokens, PickedProfileImage, TokenStoragePort } from '@/application/ports';
import { ApiClient, MemberApiRepository, type FetchLike } from '@/infrastructure';

function createMemoryTokenStorage(initial: AuthTokens | null = null): TokenStoragePort {
  let current = initial;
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

describe('MemberApiRepository', () => {
  it('닉네임 변경·비밀번호 변경·회원 탈퇴·프로필 사진 업로드(네이티브/웹)·삭제 API를 호출한다', async () => {
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          id: 1,
          email: 'user@example.com',
          nickname: '새닉네임2',
          profileImageUrl: '/api/v1/profile-images/old.png',
        }),
      )
      .mockResolvedValueOnce(createJsonResponse(204))
      .mockResolvedValueOnce(createJsonResponse(204))
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          id: 1,
          email: 'user@example.com',
          nickname: '새닉네임2',
          profileImageUrl: '/api/v1/profile-images/new.png',
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          id: 1,
          email: 'user@example.com',
          nickname: '새닉네임2',
          profileImageUrl: '/api/v1/profile-images/web.webp',
        }),
      )
      .mockResolvedValueOnce(createJsonResponse(204));

    const apiClient = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage: createMemoryTokenStorage({ accessToken: 'acc', refreshToken: 'ref' }),
      fetchImpl: fetchMock,
    });
    const repository = new MemberApiRepository(apiClient, 'http://localhost:8080');

    const updatedMember = await repository.updateNickname('새닉네임2');
    expect(updatedMember.nickname).toBe('새닉네임2');
    expect(updatedMember.profileImageUrl).toBe(
      'http://localhost:8080/api/v1/profile-images/old.png',
    );
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://localhost:8080/api/v1/members/me/nickname');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PATCH');

    await repository.changePassword({
      currentRawPassword: 'OldPassword1!',
      newRawPassword: 'NewPassword1!',
    });
    expect(fetchMock.mock.calls[1]?.[0]).toBe('http://localhost:8080/api/v1/members/me/password');
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('PATCH');

    await repository.withdraw('CurrentPassword1!');
    expect(fetchMock.mock.calls[2]?.[0]).toBe('http://localhost:8080/api/v1/members/me');
    expect(fetchMock.mock.calls[2]?.[1]?.method).toBe('DELETE');
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body))).toEqual({
      currentRawPassword: 'CurrentPassword1!',
    });

    const nativeImage: PickedProfileImage = {
      uri: 'file:///new.png',
      fileName: 'new.png',
      mimeType: 'image/png',
      sizeBytes: 120_000,
      widthPx: 600,
      heightPx: 600,
    };
    const uploadedNative = await repository.uploadProfileImage(nativeImage);
    expect(uploadedNative.profileImageUrl).toBe(
      'http://localhost:8080/api/v1/profile-images/new.png',
    );
    expect(fetchMock.mock.calls[3]?.[0]).toBe(
      'http://localhost:8080/api/v1/members/me/profile-image',
    );
    expect(fetchMock.mock.calls[3]?.[1]?.method).toBe('PUT');
    expect(fetchMock.mock.calls[3]?.[1]?.body).toBeInstanceOf(FormData);

    const webFile = new Blob(['webp-bytes'], { type: 'image/webp' }) as unknown as File;
    const uploadedWeb = await repository.uploadProfileImage({
      ...nativeImage,
      fileName: 'web.webp',
      mimeType: 'image/webp',
      webFile,
    });
    expect(uploadedWeb.profileImageUrl).toBe(
      'http://localhost:8080/api/v1/profile-images/web.webp',
    );

    await repository.deleteProfileImage();
    expect(fetchMock.mock.calls[5]?.[0]).toBe(
      'http://localhost:8080/api/v1/members/me/profile-image',
    );
    expect(fetchMock.mock.calls[5]?.[1]?.method).toBe('DELETE');
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });
});
