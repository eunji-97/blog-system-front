import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type {
  DeleteCommentResult,
  LoadCommentsResult,
  SaveCommentResult,
} from '@/application/comment';
import type { CommentItem, CommentThread, PageData } from '@/application/ports';
import { PostCommentSection, type PostCommentSectionProps } from '@/presentation/screens/post';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|422|500|502|503)\b/;

function createReply(overrides: Partial<CommentItem> = {}): CommentItem {
  return {
    id: 201,
    postId: 10,
    parentId: 101,
    authorId: 2,
    authorNickname: '새벽물결',
    authorProfileImageUrl: null,
    content: '저도 공감해요.',
    createdAt: '2026-04-18T02:15:00Z',
    updatedAt: '2026-04-18T02:15:00Z',
    ...overrides,
  };
}

function createThread(overrides: Partial<CommentThread> = {}): CommentThread {
  return {
    id: 101,
    postId: 10,
    parentId: null,
    authorId: 1,
    authorNickname: '초록하루',
    authorProfileImageUrl: null,
    content: '따뜻한 글 감사합니다.',
    createdAt: '2026-04-18T01:30:00Z',
    updatedAt: '2026-04-18T01:30:00Z',
    replies: [createReply()],
    ...overrides,
  };
}

function createPageData(overrides: Partial<PageData<CommentThread>> = {}): PageData<CommentThread> {
  return {
    items: [createThread()],
    page: 1,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    hasNext: false,
    ...overrides,
  };
}

function renderCommentSection(overrides: Partial<PostCommentSectionProps> = {}) {
  const props: PostCommentSectionProps = {
    postId: 10,
    currentMemberId: 1,
    onLoadComments: jest.fn().mockResolvedValue({
      ok: true,
      data: createPageData(),
    } satisfies LoadCommentsResult),
    onCreateComment: jest.fn().mockResolvedValue({
      ok: true,
      comment: createReply({ id: 300, parentId: null, authorId: 1, content: '새 댓글' }),
    } satisfies SaveCommentResult),
    onCreateReply: jest.fn().mockResolvedValue({
      ok: true,
      comment: createReply({ id: 301, parentId: 101, authorId: 1, content: '새 답글' }),
    } satisfies SaveCommentResult),
    onUpdateComment: jest.fn().mockResolvedValue({
      ok: true,
      comment: createReply({ id: 101, parentId: null, authorId: 1, content: '수정된 댓글' }),
    } satisfies SaveCommentResult),
    onDeleteComment: jest.fn().mockResolvedValue({ ok: true } satisfies DeleteCommentResult),
    onPressLogin: jest.fn(),
    onUnauthorized: jest.fn(),
    ...overrides,
  };

  return { props, renderPromise: render(<PostCommentSection {...props} />) };
}

describe('PostCommentSection (AC-C01 ~ AC-C27)', () => {
  it('댓글 N·등록순 헤더, 최상위 댓글(탈퇴 회원 포함), 들여쓰기 답글과 페이지네이션을 렌더링한다 (AC-C01 ~ AC-C04)', async () => {
    const page1 = createPageData({
      items: [
        createThread({
          id: 101,
          authorNickname: '탈퇴한 회원',
          replies: [createReply({ id: 201, authorNickname: '새벽물결' })],
        }),
      ],
      page: 1,
      totalElements: 22,
      totalPages: 2,
      hasNext: true,
    });
    const page2 = createPageData({
      items: [
        createThread({
          id: 102,
          authorId: 3,
          authorNickname: '구름산책',
          content: '2페이지 댓글',
          replies: [],
        }),
      ],
      page: 2,
      totalElements: 22,
      totalPages: 2,
      hasNext: false,
    });
    const onLoadComments = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, data: page1 } satisfies LoadCommentsResult)
      .mockResolvedValueOnce({ ok: true, data: page2 } satisfies LoadCommentsResult);

    const { renderPromise } = renderCommentSection({ onLoadComments });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('comment-total-count')).toHaveTextContent('댓글 22');
    });

    expect(screen.getByTestId('comment-sort-label')).toHaveTextContent('등록순');
    expect(screen.getByTestId('comment-author-101')).toHaveTextContent('탈퇴한 회원');
    expect(screen.getByTestId('comment-created-at-101')).toHaveTextContent('04.18 10:30');
    expect(screen.getByTestId('comment-content-101')).toHaveTextContent('따뜻한 글 감사합니다.');
    expect(screen.getByTestId('comment-replies-101')).toBeTruthy();
    expect(screen.getByTestId('comment-author-201')).toHaveTextContent('새벽물결');
    expect(screen.getByTestId('comment-created-at-201')).toHaveTextContent('04.18 11:15');

    await fireEvent.press(screen.getByRole('button', { name: '2페이지' }));

    await waitFor(() => {
      expect(screen.getByTestId('comment-content-102')).toHaveTextContent('2페이지 댓글');
    });
    expect(onLoadComments).toHaveBeenNthCalledWith(2, { postId: 10, uiPage: 2, size: 20 });
  });

  it('목록 조회 실패 시 상태 코드 없는 재시도 안내를 표시하고 다시 시도 시 재조회한다 (AC-C05, AC-C27)', async () => {
    const onLoadComments = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        notFound: false,
        errorMessage: '댓글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      } satisfies LoadCommentsResult)
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData(),
      } satisfies LoadCommentsResult);

    const { renderPromise } = renderCommentSection({ onLoadComments });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('comment-list-error')).toBeTruthy();
    });

    expect(screen.getByText('댓글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')).toBeTruthy();
    expect('댓글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.').not.toMatch(
      HTTP_STATUS_NUMBER_PATTERN,
    );

    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));

    await waitFor(() => {
      expect(screen.getByTestId('comment-content-101')).toBeTruthy();
    });
  });

  it('비회원에게는 비로그인 댓글 안내를 표시하고 로그인·답글 달기 클릭 시 로그인으로 유도한다 (AC-C06 ~ AC-C08)', async () => {
    const { props, renderPromise } = renderCommentSection({ currentMemberId: null });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('comment-content-101')).toBeTruthy();
    });

    expect(screen.queryByTestId('root-comment-input')).toBeNull();
    expect(screen.getByText('로그인하고 댓글을 남겨보세요.')).toBeTruthy();
    expect(screen.getByText('글은 계속 읽을 수 있어요.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('guest-comment-login-button'));
    expect(props.onPressLogin).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('comment-reply-button-101'));
    expect(screen.queryByTestId('reply-composer-form')).toBeNull();
    expect(props.onPressLogin).toHaveBeenCalledTimes(2);
  });

  it('댓글 작성 시 실시간 글자 수 카운터, 길이 오류 차단, 정상 등록 후 입력 초기화와 목록 갱신을 수행한다 (AC-C09 ~ AC-C11)', async () => {
    const onLoadComments = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, data: createPageData({ totalElements: 1 }) })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({
          items: [
            createThread(),
            createThread({ id: 300, content: '방금 남긴 댓글', replies: [] }),
          ],
          totalElements: 2,
        }),
      });

    const { props, renderPromise } = renderCommentSection({ onLoadComments });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('root-comment-input')).toBeTruthy();
    });

    expect(screen.getByPlaceholderText('이 글에 대한 생각을 남겨보세요.')).toBeTruthy();
    expect(screen.getByTestId('root-comment-counter')).toHaveTextContent('0 / 1,000');

    await fireEvent.changeText(screen.getByTestId('root-comment-input'), '   ');
    await fireEvent.press(screen.getByTestId('root-comment-submit-button'));
    expect(screen.getByTestId('root-comment-error')).toHaveTextContent(
      '댓글은 1~1,000자로 입력해 주세요.',
    );
    expect(props.onCreateComment).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('root-comment-input'), '가'.repeat(1_001));
    expect(screen.getByTestId('root-comment-counter')).toHaveTextContent('1,001 / 1,000');
    await fireEvent.press(screen.getByTestId('root-comment-submit-button'));
    expect(screen.getByTestId('root-comment-error')).toHaveTextContent(
      '댓글은 1~1,000자로 입력해 주세요.',
    );
    expect(props.onCreateComment).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('root-comment-input'), '방금 남긴 댓글');
    expect(screen.getByTestId('root-comment-counter')).toHaveTextContent('8 / 1,000');
    await fireEvent.press(screen.getByTestId('root-comment-submit-button'));

    await waitFor(() => {
      expect(screen.getByTestId('comment-total-count')).toHaveTextContent('댓글 2');
    });

    expect(props.onCreateComment).toHaveBeenCalledWith({ postId: 10, content: '방금 남긴 댓글' });
    expect(screen.getByTestId('root-comment-input').props.value).toBe('');
    expect(screen.getByTestId('comment-content-300')).toHaveTextContent('방금 남긴 댓글');
  });

  it('최상위 댓글에만 답글 달기를 노출하고 취소·길이 차단·1단계 답글 등록을 처리한다 (AC-C12 ~ AC-C17)', async () => {
    const onLoadComments = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, data: createPageData({ totalElements: 1 }) })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({
          items: [
            createThread({
              replies: [createReply(), createReply({ id: 301, authorId: 1, content: '새 답글' })],
            }),
          ],
          totalElements: 2,
        }),
      });

    const { props, renderPromise } = renderCommentSection({ onLoadComments });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('comment-reply-button-101')).toBeTruthy();
    });
    expect(screen.queryByTestId('comment-reply-button-201')).toBeNull();

    await fireEvent.press(screen.getByTestId('comment-reply-button-101'));
    expect(screen.getByTestId('reply-composer-header')).toHaveTextContent(
      '초록하루 님에게 답글 남기기',
    );
    expect(screen.getByTestId('reply-composer-counter')).toHaveTextContent('0 / 1,000');

    await fireEvent.press(screen.getByTestId('reply-composer-cancel-button'));
    expect(screen.queryByTestId('reply-composer-form')).toBeNull();
    expect(props.onCreateReply).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('comment-reply-button-101'));
    await fireEvent.changeText(screen.getByTestId('reply-composer-input'), '   ');
    await fireEvent.press(screen.getByTestId('reply-composer-submit-button'));
    expect(screen.getByTestId('reply-composer-error')).toHaveTextContent(
      '댓글은 1~1,000자로 입력해 주세요.',
    );
    expect(props.onCreateReply).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('reply-composer-input'), '새 답글');
    await fireEvent.press(screen.getByTestId('reply-composer-submit-button'));

    await waitFor(() => {
      expect(screen.queryByTestId('reply-composer-form')).toBeNull();
      expect(screen.getByTestId('comment-content-301')).toHaveTextContent('새 답글');
      expect(screen.getByTestId('comment-total-count')).toHaveTextContent('댓글 2');
    });

    expect(props.onCreateReply).toHaveBeenCalledWith({
      postId: 10,
      targetCommentId: 101,
      targetParentId: null,
      content: '새 답글',
    });
  });

  it('본인 댓글에만 수정·삭제를 노출하고 인라인 수정의 취소·길이 차단·저장을 처리한다 (AC-C18 ~ AC-C22)', async () => {
    const onLoadComments = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, data: createPageData() })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({
          items: [createThread({ content: '수정 완료 본문' })],
        }),
      });

    const { props, renderPromise } = renderCommentSection({
      currentMemberId: 1,
      onLoadComments,
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('comment-edit-button-101')).toBeTruthy();
    });
    expect(screen.getByTestId('comment-delete-button-101')).toBeTruthy();
    expect(screen.queryByTestId('comment-edit-button-201')).toBeNull();
    expect(screen.queryByTestId('comment-delete-button-201')).toBeNull();

    await fireEvent.press(screen.getByTestId('comment-edit-button-101'));
    expect(screen.getByTestId('comment-edit-101-input').props.value).toBe('따뜻한 글 감사합니다.');
    expect(screen.getByTestId('comment-edit-101-counter')).toHaveTextContent('12 / 1,000');

    await fireEvent.press(screen.getByTestId('comment-edit-101-cancel-button'));
    expect(screen.queryByTestId('comment-edit-101-form')).toBeNull();
    expect(screen.getByTestId('comment-content-101')).toHaveTextContent('따뜻한 글 감사합니다.');
    expect(props.onUpdateComment).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('comment-edit-button-101'));
    await fireEvent.changeText(screen.getByTestId('comment-edit-101-input'), '   ');
    await fireEvent.press(screen.getByTestId('comment-edit-101-submit-button'));
    expect(screen.getByTestId('comment-edit-101-error')).toHaveTextContent(
      '댓글은 1~1,000자로 입력해 주세요.',
    );
    expect(props.onUpdateComment).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('comment-edit-101-input'), '수정 완료 본문');
    await fireEvent.press(screen.getByTestId('comment-edit-101-submit-button'));

    await waitFor(() => {
      expect(screen.queryByTestId('comment-edit-101-form')).toBeNull();
      expect(screen.getByTestId('comment-content-101')).toHaveTextContent('수정 완료 본문');
    });

    expect(props.onUpdateComment).toHaveBeenCalledWith({
      commentId: 101,
      authorId: 1,
      currentMemberId: 1,
      content: '수정 완료 본문',
    });
  });

  it('삭제 확인 모달의 연쇄 삭제 안내, 취소 무변경, 확정 삭제 후 목록·개수 갱신을 처리한다 (AC-C23 ~ AC-C25)', async () => {
    const onLoadComments = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, data: createPageData({ totalElements: 1 }) })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({ items: [], totalElements: 0, totalPages: 0 }),
      });

    const { props, renderPromise } = renderCommentSection({ onLoadComments });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('comment-delete-button-101')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('comment-delete-button-101'));
    expect(screen.getByText('댓글을 삭제할까요?')).toBeTruthy();
    expect(screen.getByText('하위 대댓글도 함께 삭제됨')).toBeTruthy();
    expect(screen.getByText('삭제한 댓글은 복구할 수 없어요.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '취소' }));
    expect(screen.queryByText('댓글을 삭제할까요?')).toBeNull();
    expect(props.onDeleteComment).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('comment-delete-button-101'));
    await fireEvent.press(screen.getByRole('button', { name: '댓글 삭제' }));

    await waitFor(() => {
      expect(screen.queryByText('댓글을 삭제할까요?')).toBeNull();
      expect(screen.getByTestId('comment-total-count')).toHaveTextContent('댓글 0');
      expect(screen.getByTestId('comment-list-empty')).toBeTruthy();
    });

    expect(props.onDeleteComment).toHaveBeenCalledWith({
      commentId: 101,
      authorId: 1,
      currentMemberId: 1,
    });
  });

  it('등록·삭제 중 서버 오류가 발생하면 상태 코드 없는 오류 토스트를 표시하고 입력·목록을 유지한다 (AC-C26, AC-C27)', async () => {
    const { renderPromise } = renderCommentSection({
      onCreateComment: jest.fn().mockResolvedValueOnce({
        ok: false,
        formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      } satisfies SaveCommentResult),
      onDeleteComment: jest.fn().mockResolvedValueOnce({
        ok: false,
        unauthorized: false,
        forbiddenOrNotFound: false,
        errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      } satisfies DeleteCommentResult),
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('root-comment-input')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('root-comment-input'), '유지되어야 하는 댓글');
    await fireEvent.press(screen.getByTestId('root-comment-submit-button'));

    await waitFor(() => {
      expect(screen.getByTestId('comment-action-error-toast')).toBeTruthy();
    });

    const toastText = screen.getByText('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(toastText).toBeTruthy();
    expect('저장하지 못했어요. 잠시 후 다시 시도해 주세요.').not.toMatch(
      HTTP_STATUS_NUMBER_PATTERN,
    );
    expect(screen.getByTestId('root-comment-input').props.value).toBe('유지되어야 하는 댓글');

    await fireEvent.press(screen.getByTestId('comment-delete-button-101'));
    await fireEvent.press(screen.getByRole('button', { name: '댓글 삭제' }));

    await waitFor(() => {
      expect(screen.getByTestId('comment-action-error-toast')).toBeTruthy();
    });
    expect(screen.getByTestId('comment-content-101')).toHaveTextContent('따뜻한 글 감사합니다.');
  });
});
