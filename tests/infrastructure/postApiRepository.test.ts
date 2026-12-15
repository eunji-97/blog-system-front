import type { AuthTokens, TokenStoragePort } from '@/application/ports';
import { ApiClient, PostApiRepository, type FetchLike } from '@/infrastructure';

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

describe('PostApiRepository', () => {
  it('공개 목록, 내 게시물, 상세, 작성, 수정, 삭제 API를 호출하고 탈퇴 회원과 프로필 이미지 URL을 정규화한다', async () => {
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          items: [
            {
              id: 1,
              title: '공개 글',
              visibility: 'PUBLIC',
              authorId: 2,
              authorNickname: null,
              authorProfileImageUrl: '/api/v1/profile-images/p.png',
              createdAt: '2026-04-18T01:24:00Z',
              updatedAt: '2026-04-18T01:24:00Z',
            },
          ],
          page: 0,
          size: 20,
          totalElements: 1,
          totalPages: 1,
          hasNext: false,
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          items: [],
          page: 0,
          size: 10,
          totalElements: 0,
          totalPages: 0,
          hasNext: false,
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          id: 1,
          title: '공개 글',
          content: '본문',
          visibility: 'PUBLIC',
          authorId: 2,
          authorNickname: '초록하루',
          authorProfileImageUrl: null,
          createdAt: '2026-04-18T01:24:00Z',
          updatedAt: '2026-04-18T04:06:00Z',
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(201, {
          id: 2,
          title: '새 글',
          content: '내용',
          visibility: 'PRIVATE',
          authorId: 1,
          authorNickname: '초록하루',
          authorProfileImageUrl: null,
          createdAt: '2026-04-18T05:00:00Z',
          updatedAt: '2026-04-18T05:00:00Z',
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          id: 2,
          title: '수정 글',
          content: '수정 내용',
          visibility: 'PUBLIC',
          authorId: 1,
          authorNickname: '초록하루',
          authorProfileImageUrl: null,
          createdAt: '2026-04-18T05:00:00Z',
          updatedAt: '2026-04-18T06:00:00Z',
        }),
      )
      .mockResolvedValueOnce(createJsonResponse(204));

    const apiClient = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage: createMemoryTokenStorage({ accessToken: 'acc', refreshToken: 'ref' }),
      fetchImpl: fetchMock,
    });
    const repository = new PostApiRepository(apiClient, 'http://localhost:8080');

    const publicPage = await repository.getPublicPosts({ page: 0, size: 20 });
    expect(publicPage.items[0]?.authorNickname).toBe('탈퇴한 회원');
    expect(publicPage.items[0]?.authorProfileImageUrl).toBe(
      'http://localhost:8080/api/v1/profile-images/p.png',
    );

    const myPage = await repository.getMyPosts({ page: 0, size: 10, visibility: 'PRIVATE' });
    expect(myPage.totalElements).toBe(0);

    const detail = await repository.getPostById(1);
    expect(detail.content).toBe('본문');

    const created = await repository.createPost({
      title: '새 글',
      content: '내용',
      visibility: 'PRIVATE',
    });
    expect(created.id).toBe(2);

    const updated = await repository.updatePost(2, {
      title: '수정 글',
      content: '수정 내용',
      visibility: 'PUBLIC',
    });
    expect(updated.visibility).toBe('PUBLIC');

    await repository.deletePost(2);
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });
});
