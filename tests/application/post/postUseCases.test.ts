import {
  ApiClientError,
  type PageData,
  type PostDetail,
  type PostRepositoryPort,
  type PostSummary,
} from '@/application/ports';
import {
  createPost,
  deletePost,
  loadMyPosts,
  loadPostDetail,
  loadPublicPosts,
  updatePost,
  type PostUseCaseDeps,
} from '@/application/post';

const SAMPLE_SUMMARY: PostSummary = {
  id: 10,
  title: '산책에서 발견한 작은 봄',
  visibility: 'PUBLIC',
  authorId: 1,
  authorNickname: '초록하루',
  authorProfileImageUrl: null,
  createdAt: '2026-04-18T01:24:00Z',
  updatedAt: '2026-04-18T01:24:00Z',
};

const SAMPLE_DETAIL: PostDetail = {
  ...SAMPLE_SUMMARY,
  content: '오늘은 평소보다 조금 일찍 집을 나섰어요.',
};

const SAMPLE_PAGE: PageData<PostSummary> = {
  items: [SAMPLE_SUMMARY],
  page: 1,
  size: 20,
  totalElements: 24,
  totalPages: 2,
  hasNext: false,
};

function createDeps(): {
  deps: PostUseCaseDeps;
  postRepository: jest.Mocked<PostRepositoryPort>;
} {
  const postRepository: jest.Mocked<PostRepositoryPort> = {
    getPublicPosts: jest.fn(),
    getMyPosts: jest.fn(),
    getPostById: jest.fn(),
    createPost: jest.fn(),
    updatePost: jest.fn(),
    deletePost: jest.fn(),
  };

  return { deps: { postRepository }, postRepository };
}

describe('postUseCases', () => {
  describe('loadPublicPosts', () => {
    it('1-based UI 페이지를 0-based API 페이지로 변환해 조회하고 결과를 1-based로 반환한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.getPublicPosts.mockResolvedValueOnce(SAMPLE_PAGE);

      const result = await loadPublicPosts(deps, { uiPage: 2 });

      expect(postRepository.getPublicPosts).toHaveBeenCalledWith({ page: 1, size: 20 });
      expect(result).toEqual({
        ok: true,
        data: { ...SAMPLE_PAGE, page: 2 },
      });
    });

    it('조회 실패 시 ApiClientError 또는 기본 오류 문구를 반환한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.getPublicPosts.mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
      );
      expect(await loadPublicPosts(deps, { uiPage: 1, size: 5 })).toEqual({
        ok: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      postRepository.getPublicPosts.mockRejectedValueOnce(new Error('boom'));
      expect(await loadPublicPosts(deps, { uiPage: 1 })).toEqual({
        ok: false,
        errorMessage: '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('loadMyPosts', () => {
    it('필터(ALL/PUBLIC/PRIVATE)를 쿼리 파라미터로 변환해 내 게시물을 조회한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.getMyPosts.mockResolvedValueOnce({ ...SAMPLE_PAGE, page: 0 });

      const result = await loadMyPosts(deps, { uiPage: 1, size: 5, filter: 'PRIVATE' });

      expect(postRepository.getMyPosts).toHaveBeenCalledWith({
        page: 0,
        size: 5,
        visibility: 'PRIVATE',
      });
      expect(result).toEqual({
        ok: true,
        data: { ...SAMPLE_PAGE, page: 1 },
      });
    });

    it('ALL 필터는 visibility 파라미터를 생략하고 401 오류는 unauthorized=true로 반환한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.getMyPosts.mockRejectedValueOnce(
        new ApiClientError({
          status: 401,
          code: 'AUTHENTICATION_REQUIRED',
          userMessage: '로그인이 필요해요. 다시 로그인해 주세요.',
        }),
      );

      const unauthorized = await loadMyPosts(deps, { uiPage: 1, filter: 'ALL' });
      expect(postRepository.getMyPosts).toHaveBeenCalledWith({
        page: 0,
        size: 20,
        visibility: undefined,
      });
      expect(unauthorized).toEqual({
        ok: false,
        unauthorized: true,
        errorMessage: '로그인이 필요해요. 다시 로그인해 주세요.',
      });

      postRepository.getMyPosts.mockRejectedValueOnce(new Error('unknown'));
      expect(await loadMyPosts(deps, { uiPage: 1, filter: 'ALL' })).toEqual({
        ok: false,
        unauthorized: false,
        errorMessage: '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('loadPostDetail', () => {
    it('게시물 상세를 정상 조회한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.getPostById.mockResolvedValueOnce(SAMPLE_DETAIL);

      expect(await loadPostDetail(deps, 10)).toEqual({ ok: true, post: SAMPLE_DETAIL });
    });

    it('404 응답은 notFound=true로, 그 외 오류는 notFound=false로 구분한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.getPostById.mockRejectedValueOnce(
        new ApiClientError({
          status: 404,
          code: 'POST_NOT_FOUND',
          userMessage: '게시물을 찾을 수 없어요.',
        }),
      );
      expect(await loadPostDetail(deps, 999)).toEqual({
        ok: false,
        notFound: true,
        errorMessage: '게시물을 찾을 수 없어요.',
      });

      postRepository.getPostById.mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
      );
      expect(await loadPostDetail(deps, 10)).toEqual({
        ok: false,
        notFound: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      postRepository.getPostById.mockRejectedValueOnce(new Error('unknown'));
      expect(await loadPostDetail(deps, 10)).toEqual({
        ok: false,
        notFound: false,
        errorMessage: '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('createPost & updatePost', () => {
    it('제목은 트리밍하고 본문은 원문을 유지해 새 게시물을 생성한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.createPost.mockResolvedValueOnce(SAMPLE_DETAIL);

      const result = await createPost(deps, {
        title: '  산책에서 발견한 작은 봄  ',
        content: '  원문 본문\n둘째 줄  ',
        visibility: 'PUBLIC',
      });

      expect(result).toEqual({ ok: true, post: SAMPLE_DETAIL });
      expect(postRepository.createPost).toHaveBeenCalledWith({
        title: '산책에서 발견한 작은 봄',
        content: '  원문 본문\n둘째 줄  ',
        visibility: 'PUBLIC',
      });
    });

    it('제목이나 본문이 비어 있거나 길이를 초과하면 API를 호출하지 않고 필드 오류를 반환한다', async () => {
      const { deps, postRepository } = createDeps();

      const createFail = await createPost(deps, {
        title: '   ',
        content: '',
        visibility: 'PUBLIC',
      });
      expect(createFail).toEqual({
        ok: false,
        fieldErrors: {
          title: '제목은 1~100자로 입력해 주세요.',
          content: '본문은 1~10,000자로 입력해 주세요.',
        },
      });
      expect(postRepository.createPost).not.toHaveBeenCalled();

      const updateFail = await updatePost(deps, 10, {
        title: '가'.repeat(101),
        content: '가'.repeat(10_001),
        visibility: 'PRIVATE',
      });
      expect(updateFail).toEqual({
        ok: false,
        fieldErrors: {
          title: '제목은 1~100자로 입력해 주세요.',
          content: '본문은 1~10,000자로 입력해 주세요.',
        },
      });
      expect(postRepository.updatePost).not.toHaveBeenCalled();
    });

    it('게시물 수정 성공 시 갱신된 상세 정보를 반환한다', async () => {
      const { deps, postRepository } = createDeps();
      const updated = { ...SAMPLE_DETAIL, visibility: 'PRIVATE' as const };
      postRepository.updatePost.mockResolvedValueOnce(updated);

      const result = await updatePost(deps, 10, {
        title: '  수정 제목 ',
        content: '수정 본문',
        visibility: 'PRIVATE',
      });

      expect(result).toEqual({ ok: true, post: updated });
      expect(postRepository.updatePost).toHaveBeenCalledWith(10, {
        title: '수정 제목',
        content: '수정 본문',
        visibility: 'PRIVATE',
      });
    });

    it('저장 시 서버 오류(401, 403, 404, 필드 오류, 500, 알 수 없는 예외)를 정확히 분기한다', async () => {
      const { deps, postRepository } = createDeps();
      const validInput = { title: '제목', content: '본문', visibility: 'PUBLIC' as const };

      postRepository.createPost.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await createPost(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        unauthorized: true,
        formError: '만료',
      });

      postRepository.updatePost.mockRejectedValueOnce(
        new ApiClientError({ status: 403, code: 'POST_ACCESS_DENIED', userMessage: '권한 없음' }),
      );
      expect(await updatePost(deps, 10, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        forbiddenOrNotFound: true,
        formError: '권한 없음',
      });

      postRepository.updatePost.mockRejectedValueOnce(
        new ApiClientError({ status: 404, code: 'POST_NOT_FOUND', userMessage: '없음' }),
      );
      expect(await updatePost(deps, 10, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        forbiddenOrNotFound: true,
        formError: '없음',
      });

      postRepository.createPost.mockRejectedValueOnce(
        new ApiClientError({ status: 400, code: 'INVALID_POST_TITLE', userMessage: '제목 오류' }),
      );
      expect(await createPost(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: { title: '제목 오류' },
      });

      postRepository.createPost.mockRejectedValueOnce(
        new ApiClientError({ status: 400, code: 'INVALID_POST_CONTENT', userMessage: '본문 오류' }),
      );
      expect(await createPost(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: { content: '본문 오류' },
      });

      postRepository.createPost.mockRejectedValueOnce(
        new ApiClientError({ status: 500, code: null, userMessage: '서버 오류' }),
      );
      expect(await createPost(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '서버 오류',
      });

      postRepository.createPost.mockRejectedValueOnce(new Error('boom'));
      expect(await createPost(deps, validInput)).toEqual({
        ok: false,
        fieldErrors: {},
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('deletePost', () => {
    it('게시물 삭제 성공 및 실패(401, 403, 404, 일반 오류)를 정확히 반환한다', async () => {
      const { deps, postRepository } = createDeps();
      postRepository.deletePost.mockResolvedValueOnce(undefined);
      expect(await deletePost(deps, 10)).toEqual({ ok: true });

      postRepository.deletePost.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await deletePost(deps, 10)).toEqual({
        ok: false,
        unauthorized: true,
        forbiddenOrNotFound: false,
        errorMessage: '만료',
      });

      postRepository.deletePost.mockRejectedValueOnce(
        new ApiClientError({ status: 403, code: 'POST_ACCESS_DENIED', userMessage: '권한 없음' }),
      );
      expect(await deletePost(deps, 10)).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: true,
        errorMessage: '권한 없음',
      });

      postRepository.deletePost.mockRejectedValueOnce(
        new ApiClientError({ status: 404, code: 'POST_NOT_FOUND', userMessage: '없음' }),
      );
      expect(await deletePost(deps, 10)).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: true,
        errorMessage: '없음',
      });

      postRepository.deletePost.mockRejectedValueOnce(new Error('boom'));
      expect(await deletePost(deps, 10)).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });
});
