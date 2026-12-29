import {
  createComment,
  createReply,
  deleteComment,
  loadComments,
  updateComment,
  type CommentUseCaseDeps,
} from '@/application/comment';
import {
  ApiClientError,
  type CommentItem,
  type CommentRepositoryPort,
  type CommentThread,
  type PageData,
} from '@/application/ports';

const SAMPLE_REPLY: CommentItem = {
  id: 101,
  postId: 10,
  parentId: 100,
  authorId: 2,
  authorNickname: '새벽물결',
  authorProfileImageUrl: null,
  content: '저도 동네 산책로 좋아해요.',
  createdAt: '2026-04-18T02:10:00Z',
  updatedAt: '2026-04-18T02:10:00Z',
};

const SAMPLE_THREAD: CommentThread = {
  id: 100,
  postId: 10,
  parentId: null,
  authorId: 1,
  authorNickname: '초록하루',
  authorProfileImageUrl: null,
  content: '공감 가는 글이네요.',
  createdAt: '2026-04-18T02:00:00Z',
  updatedAt: '2026-04-18T02:00:00Z',
  replies: [SAMPLE_REPLY],
};

const SAMPLE_COMMENT: CommentItem = {
  id: 102,
  postId: 10,
  parentId: null,
  authorId: 1,
  authorNickname: '초록하루',
  authorProfileImageUrl: null,
  content: '새 댓글입니다.',
  createdAt: '2026-04-18T02:20:00Z',
  updatedAt: '2026-04-18T02:20:00Z',
};

const SAMPLE_PAGE: PageData<CommentThread> = {
  items: [SAMPLE_THREAD],
  page: 1,
  size: 20,
  totalElements: 21,
  totalPages: 2,
  hasNext: false,
};

function createDeps(): {
  deps: CommentUseCaseDeps;
  commentRepository: jest.Mocked<CommentRepositoryPort>;
} {
  const commentRepository: jest.Mocked<CommentRepositoryPort> = {
    getComments: jest.fn(),
    createComment: jest.fn(),
    updateComment: jest.fn(),
    deleteComment: jest.fn(),
  };

  return { deps: { commentRepository }, commentRepository };
}

describe('commentUseCases', () => {
  describe('loadComments', () => {
    it('1-based UI 페이지를 0-based API 페이지로 변환해 조회하고 결과를 1-based로 반환한다', async () => {
      const { deps, commentRepository } = createDeps();
      commentRepository.getComments.mockResolvedValueOnce(SAMPLE_PAGE);

      const result = await loadComments(deps, { postId: 10, uiPage: 2 });

      expect(commentRepository.getComments).toHaveBeenCalledWith(10, { page: 1, size: 20 });
      expect(result).toEqual({
        ok: true,
        data: { ...SAMPLE_PAGE, page: 2 },
      });
    });

    it('지정한 size를 정규화해 전달하고 404·서버·알 수 없는 오류를 구분해 반환한다', async () => {
      const { deps, commentRepository } = createDeps();
      commentRepository.getComments.mockRejectedValueOnce(
        new ApiClientError({
          status: 404,
          code: 'POST_NOT_FOUND',
          userMessage: '게시물을 찾을 수 없어요.',
        }),
      );
      expect(await loadComments(deps, { postId: 999, uiPage: 1, size: 10 })).toEqual({
        ok: false,
        notFound: true,
        errorMessage: '게시물을 찾을 수 없어요.',
      });
      expect(commentRepository.getComments).toHaveBeenCalledWith(999, { page: 0, size: 10 });

      commentRepository.getComments.mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
      );
      expect(await loadComments(deps, { postId: 10, uiPage: 1 })).toEqual({
        ok: false,
        notFound: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      commentRepository.getComments.mockRejectedValueOnce(new Error('boom'));
      expect(await loadComments(deps, { postId: 10, uiPage: 1 })).toEqual({
        ok: false,
        notFound: false,
        errorMessage: '댓글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('createComment', () => {
    it('앞뒤 공백을 제거한 본문으로 최상위 댓글을 등록한다', async () => {
      const { deps, commentRepository } = createDeps();
      commentRepository.createComment.mockResolvedValueOnce(SAMPLE_COMMENT);

      const result = await createComment(deps, {
        postId: 10,
        content: '  새 댓글입니다.  ',
      });

      expect(result).toEqual({ ok: true, comment: SAMPLE_COMMENT });
      expect(commentRepository.createComment).toHaveBeenCalledWith(10, {
        content: '새 댓글입니다.',
        parentId: null,
      });
    });

    it('공백 전용이거나 1,000자를 초과하면 API를 호출하지 않고 필드 오류를 반환한다', async () => {
      const { deps, commentRepository } = createDeps();

      expect(await createComment(deps, { postId: 10, content: '   ' })).toEqual({
        ok: false,
        fieldError: '댓글은 1~1,000자로 입력해 주세요.',
      });
      expect(await createComment(deps, { postId: 10, content: '가'.repeat(1_001) })).toEqual({
        ok: false,
        fieldError: '댓글은 1~1,000자로 입력해 주세요.',
      });
      expect(commentRepository.createComment).not.toHaveBeenCalled();
    });

    it('저장 시 서버 오류(401, 403, 404, 본문 오류, 깊이 오류, 500, 알 수 없는 예외)를 정확히 분기한다', async () => {
      const { deps, commentRepository } = createDeps();

      commentRepository.createComment.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await createComment(deps, { postId: 10, content: '댓글' })).toEqual({
        ok: false,
        unauthorized: true,
        formError: '만료',
      });

      commentRepository.createComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 403,
          code: 'COMMENT_ACCESS_DENIED',
          userMessage: '권한 없음',
        }),
      );
      expect(await createComment(deps, { postId: 10, content: '댓글' })).toEqual({
        ok: false,
        forbiddenOrNotFound: true,
        formError: '권한 없음',
      });

      commentRepository.createComment.mockRejectedValueOnce(
        new ApiClientError({ status: 404, code: 'POST_NOT_FOUND', userMessage: '없음' }),
      );
      expect(await createComment(deps, { postId: 10, content: '댓글' })).toEqual({
        ok: false,
        forbiddenOrNotFound: true,
        formError: '없음',
      });

      commentRepository.createComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'INVALID_COMMENT_CONTENT',
          userMessage: '댓글은 1~1,000자로 입력해 주세요.',
        }),
      );
      expect(await createComment(deps, { postId: 10, content: '댓글' })).toEqual({
        ok: false,
        fieldError: '댓글은 1~1,000자로 입력해 주세요.',
      });

      commentRepository.createComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'COMMENT_DEPTH_EXCEEDED',
          userMessage: '답글에는 추가 답글을 작성할 수 없어요.',
        }),
      );
      expect(await createComment(deps, { postId: 10, content: '댓글' })).toEqual({
        ok: false,
        depthExceeded: true,
        formError: '답글에는 추가 답글을 작성할 수 없어요.',
      });

      commentRepository.createComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
      );
      expect(await createComment(deps, { postId: 10, content: '댓글' })).toEqual({
        ok: false,
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      commentRepository.createComment.mockRejectedValueOnce(new Error('network fail'));
      expect(await createComment(deps, { postId: 10, content: '댓글' })).toEqual({
        ok: false,
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('createReply', () => {
    it('최상위 댓글(depth 0)에 대해 1단계 답글을 등록한다', async () => {
      const { deps, commentRepository } = createDeps();
      commentRepository.createComment.mockResolvedValueOnce(SAMPLE_REPLY);

      const result = await createReply(deps, {
        postId: 10,
        targetCommentId: 100,
        targetParentId: null,
        content: '  저도 동네 산책로 좋아해요.  ',
      });

      expect(result).toEqual({ ok: true, comment: SAMPLE_REPLY });
      expect(commentRepository.createComment).toHaveBeenCalledWith(10, {
        content: '저도 동네 산책로 좋아해요.',
        parentId: 100,
      });
    });

    it('이미 답글(depth 1)인 대상에는 API를 호출하지 않고 깊이 초과를 차단한다', async () => {
      const { deps, commentRepository } = createDeps();

      const result = await createReply(deps, {
        postId: 10,
        targetCommentId: 101,
        targetParentId: 100,
        content: '2단계 답글 시도',
      });

      expect(result).toEqual({
        ok: false,
        depthExceeded: true,
        formError: '답글에는 추가 답글을 작성할 수 없어요.',
      });
      expect(commentRepository.createComment).not.toHaveBeenCalled();
    });

    it('답글 본문이 비어 있거나 1,000자를 초과하면 API를 호출하지 않고 필드 오류를 반환한다', async () => {
      const { deps, commentRepository } = createDeps();

      expect(
        await createReply(deps, {
          postId: 10,
          targetCommentId: 100,
          targetParentId: null,
          content: '   ',
        }),
      ).toEqual({
        ok: false,
        fieldError: '댓글은 1~1,000자로 입력해 주세요.',
      });
      expect(
        await createReply(deps, {
          postId: 10,
          targetCommentId: 100,
          targetParentId: null,
          content: '나'.repeat(1_001),
        }),
      ).toEqual({
        ok: false,
        fieldError: '댓글은 1~1,000자로 입력해 주세요.',
      });
      expect(commentRepository.createComment).not.toHaveBeenCalled();
    });

    it('답글 저장 중 서버 오류를 공통 매퍼로 반환한다', async () => {
      const { deps, commentRepository } = createDeps();
      commentRepository.createComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 400,
          code: 'COMMENT_DEPTH_EXCEEDED',
          userMessage: '답글에는 추가 답글을 작성할 수 없어요.',
        }),
      );

      expect(
        await createReply(deps, {
          postId: 10,
          targetCommentId: 100,
          targetParentId: null,
          content: '답글 내용',
        }),
      ).toEqual({
        ok: false,
        depthExceeded: true,
        formError: '답글에는 추가 답글을 작성할 수 없어요.',
      });
    });
  });

  describe('updateComment', () => {
    it('작성자 본인이 유효한 본문으로 댓글을 수정하면 갱신된 댓글을 반환한다', async () => {
      const { deps, commentRepository } = createDeps();
      const updated = { ...SAMPLE_COMMENT, content: '수정된 댓글' };
      commentRepository.updateComment.mockResolvedValueOnce(updated);

      const result = await updateComment(deps, {
        commentId: 102,
        authorId: 1,
        currentMemberId: 1,
        content: '  수정된 댓글  ',
      });

      expect(result).toEqual({ ok: true, comment: updated });
      expect(commentRepository.updateComment).toHaveBeenCalledWith(102, {
        content: '수정된 댓글',
      });
    });

    it('비회원, 타인, 본문 길이 위반 시 API를 호출하지 않고 사전 차단한다', async () => {
      const { deps, commentRepository } = createDeps();

      expect(
        await updateComment(deps, {
          commentId: 102,
          authorId: 1,
          currentMemberId: null,
          content: '수정 시도',
        }),
      ).toEqual({
        ok: false,
        unauthorized: true,
        formError: '로그인이 필요해요. 다시 로그인해 주세요.',
      });

      expect(
        await updateComment(deps, {
          commentId: 102,
          authorId: 1,
          currentMemberId: 2,
          content: '타인 수정 시도',
        }),
      ).toEqual({
        ok: false,
        forbiddenOrNotFound: true,
        formError: '이 댓글을 수정하거나 삭제할 권한이 없어요.',
      });

      expect(
        await updateComment(deps, {
          commentId: 102,
          authorId: 1,
          currentMemberId: 1,
          content: '   ',
        }),
      ).toEqual({
        ok: false,
        fieldError: '댓글은 1~1,000자로 입력해 주세요.',
      });

      expect(commentRepository.updateComment).not.toHaveBeenCalled();
    });

    it('수정 요청 중 서버 오류를 정확히 반환한다', async () => {
      const { deps, commentRepository } = createDeps();
      commentRepository.updateComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 404,
          code: 'COMMENT_NOT_FOUND',
          userMessage: '삭제되었거나 찾을 수 없는 댓글이에요.',
        }),
      );

      expect(
        await updateComment(deps, {
          commentId: 102,
          authorId: 1,
          currentMemberId: 1,
          content: '수정 본문',
        }),
      ).toEqual({
        ok: false,
        forbiddenOrNotFound: true,
        formError: '삭제되었거나 찾을 수 없는 댓글이에요.',
      });
    });
  });

  describe('deleteComment', () => {
    it('비회원과 타인 삭제 시도를 API 호출 전에 차단한다', async () => {
      const { deps, commentRepository } = createDeps();

      expect(
        await deleteComment(deps, {
          commentId: 100,
          authorId: 1,
          currentMemberId: null,
        }),
      ).toEqual({
        ok: false,
        unauthorized: true,
        forbiddenOrNotFound: false,
        errorMessage: '로그인이 필요해요. 다시 로그인해 주세요.',
      });

      expect(
        await deleteComment(deps, {
          commentId: 100,
          authorId: 1,
          currentMemberId: 2,
        }),
      ).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: true,
        errorMessage: '이 댓글을 수정하거나 삭제할 권한이 없어요.',
      });

      expect(commentRepository.deleteComment).not.toHaveBeenCalled();
    });

    it('작성자 본인 삭제 성공 및 서버 오류(401, 403, 404, 500, 알 수 없는 예외)를 정확히 반환한다', async () => {
      const { deps, commentRepository } = createDeps();
      const ownerInput = { commentId: 100, authorId: 1, currentMemberId: 1 };

      commentRepository.deleteComment.mockResolvedValueOnce(undefined);
      expect(await deleteComment(deps, ownerInput)).toEqual({ ok: true });
      expect(commentRepository.deleteComment).toHaveBeenCalledWith(100);

      commentRepository.deleteComment.mockRejectedValueOnce(
        new ApiClientError({ status: 401, code: 'EXPIRED_TOKEN', userMessage: '만료' }),
      );
      expect(await deleteComment(deps, ownerInput)).toEqual({
        ok: false,
        unauthorized: true,
        forbiddenOrNotFound: false,
        errorMessage: '만료',
      });

      commentRepository.deleteComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 403,
          code: 'COMMENT_ACCESS_DENIED',
          userMessage: '권한 없음',
        }),
      );
      expect(await deleteComment(deps, ownerInput)).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: true,
        errorMessage: '권한 없음',
      });

      commentRepository.deleteComment.mockRejectedValueOnce(
        new ApiClientError({ status: 404, code: 'COMMENT_NOT_FOUND', userMessage: '없음' }),
      );
      expect(await deleteComment(deps, ownerInput)).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: true,
        errorMessage: '없음',
      });

      commentRepository.deleteComment.mockRejectedValueOnce(
        new ApiClientError({
          status: 500,
          code: null,
          userMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
        }),
      );
      expect(await deleteComment(deps, ownerInput)).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });

      commentRepository.deleteComment.mockRejectedValueOnce(new Error('network fail'));
      expect(await deleteComment(deps, ownerInput)).toEqual({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    });
  });

  describe('상태 코드 미노출 검증 (AC-C27)', () => {
    it('유스케이스가 생성하는 모든 오류 문구에 HTTP 상태 코드 번호가 포함되지 않는다', async () => {
      const { deps, commentRepository } = createDeps();
      commentRepository.getComments.mockRejectedValueOnce(new Error('boom'));
      commentRepository.createComment.mockRejectedValueOnce(new Error('boom'));
      commentRepository.deleteComment.mockRejectedValueOnce(new Error('boom'));

      const messages: string[] = [];
      const loadFail = await loadComments(deps, { postId: 10, uiPage: 1 });
      if (!loadFail.ok) {
        messages.push(loadFail.errorMessage);
      }

      const contentFail = await createComment(deps, { postId: 10, content: '' });
      if (!contentFail.ok && contentFail.fieldError) {
        messages.push(contentFail.fieldError);
      }

      const saveFail = await createComment(deps, { postId: 10, content: '정상 댓글' });
      if (!saveFail.ok && saveFail.formError) {
        messages.push(saveFail.formError);
      }

      const depthFail = await createReply(deps, {
        postId: 10,
        targetCommentId: 101,
        targetParentId: 100,
        content: '답글',
      });
      if (!depthFail.ok && depthFail.formError) {
        messages.push(depthFail.formError);
      }

      const authFail = await updateComment(deps, {
        commentId: 100,
        authorId: 1,
        currentMemberId: null,
        content: '수정',
      });
      if (!authFail.ok && authFail.formError) {
        messages.push(authFail.formError);
      }

      const ownerFail = await updateComment(deps, {
        commentId: 100,
        authorId: 1,
        currentMemberId: 2,
        content: '수정',
      });
      if (!ownerFail.ok && ownerFail.formError) {
        messages.push(ownerFail.formError);
      }

      const deleteFail = await deleteComment(deps, {
        commentId: 100,
        authorId: 1,
        currentMemberId: 1,
      });
      if (!deleteFail.ok) {
        messages.push(deleteFail.errorMessage);
      }

      expect(messages).toHaveLength(7);
      for (const message of messages) {
        expect(message).not.toMatch(/\b(400|401|403|404|422|500|502|503)\b/);
      }
    });
  });
});
