import type { AuthTokens, TokenStoragePort } from '@/application/ports';
import { ApiClient, CommentApiRepository, type FetchLike } from '@/infrastructure';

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

describe('CommentApiRepository', () => {
  it('댓글 목록·댓글 작성·답글 작성·수정·삭제 API를 호출하고 탈퇴 회원과 프로필 이미지 URL을 정규화한다', async () => {
    const fetchMock = jest
      .fn<ReturnType<FetchLike>, Parameters<FetchLike>>()
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          items: [
            {
              id: 100,
              postId: 10,
              authorId: 2,
              authorNickname: null,
              authorProfileImageUrl: '/api/v1/profile-images/parent.png',
              content: '최상위 댓글',
              createdAt: '2026-04-18T02:00:00Z',
              updatedAt: '2026-04-18T02:00:00Z',
              replies: [
                {
                  id: 101,
                  postId: 10,
                  parentId: 100,
                  authorId: 3,
                  authorNickname: '',
                  authorProfileImageUrl: '/api/v1/profile-images/reply.webp',
                  content: '첫 번째 답글',
                  createdAt: '2026-04-18T02:10:00Z',
                  updatedAt: '2026-04-18T02:10:00Z',
                },
              ],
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
        createJsonResponse(201, {
          id: 102,
          postId: 10,
          parentId: null,
          authorId: 1,
          authorNickname: '초록하루',
          authorProfileImageUrl: null,
          content: '새 댓글',
          createdAt: '2026-04-18T02:20:00Z',
          updatedAt: '2026-04-18T02:20:00Z',
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(201, {
          id: 103,
          postId: 10,
          parentId: 102,
          authorId: 1,
          authorNickname: '초록하루',
          authorProfileImageUrl: '/api/v1/profile-images/me.jpg',
          content: '새 답글',
          createdAt: '2026-04-18T02:25:00Z',
          updatedAt: '2026-04-18T02:25:00Z',
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          id: 103,
          postId: 10,
          parentId: 102,
          authorId: 1,
          authorNickname: '초록하루',
          authorProfileImageUrl: '/api/v1/profile-images/me.jpg',
          content: '수정된 답글',
          createdAt: '2026-04-18T02:25:00Z',
          updatedAt: '2026-04-18T02:30:00Z',
        }),
      )
      .mockResolvedValueOnce(createJsonResponse(204));

    const apiClient = new ApiClient({
      apiOrigin: 'http://localhost:8080',
      tokenStorage: createMemoryTokenStorage({ accessToken: 'acc', refreshToken: 'ref' }),
      fetchImpl: fetchMock,
    });
    const repository = new CommentApiRepository(apiClient, 'http://localhost:8080');

    const page = await repository.getComments(10, { page: 0, size: 20 });
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.parentId).toBeNull();
    expect(page.items[0]?.authorNickname).toBe('탈퇴한 회원');
    expect(page.items[0]?.authorProfileImageUrl).toBe(
      'http://localhost:8080/api/v1/profile-images/parent.png',
    );
    expect(page.items[0]?.replies[0]?.parentId).toBe(100);
    expect(page.items[0]?.replies[0]?.authorNickname).toBe('탈퇴한 회원');
    expect(page.items[0]?.replies[0]?.authorProfileImageUrl).toBe(
      'http://localhost:8080/api/v1/profile-images/reply.webp',
    );

    const createdRoot = await repository.createComment(10, {
      content: '새 댓글',
      parentId: null,
    });
    expect(createdRoot.id).toBe(102);
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({
      content: '새 댓글',
    });

    const createdReply = await repository.createComment(10, {
      content: '새 답글',
      parentId: 102,
    });
    expect(createdReply.parentId).toBe(102);
    expect(createdReply.authorProfileImageUrl).toBe(
      'http://localhost:8080/api/v1/profile-images/me.jpg',
    );
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body))).toEqual({
      content: '새 답글',
      parentId: 102,
    });

    const updated = await repository.updateComment(103, { content: '수정된 답글' });
    expect(updated.content).toBe('수정된 답글');
    expect(fetchMock.mock.calls[3]?.[0]).toBe('http://localhost:8080/api/v1/comments/103');
    expect(fetchMock.mock.calls[3]?.[1]?.method).toBe('PATCH');

    await repository.deleteComment(103);
    expect(fetchMock.mock.calls[4]?.[0]).toBe('http://localhost:8080/api/v1/comments/103');
    expect(fetchMock.mock.calls[4]?.[1]?.method).toBe('DELETE');
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });
});
