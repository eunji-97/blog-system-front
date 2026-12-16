import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { PostDetail } from '@/application/ports';
import type { DeletePostResult, LoadPostDetailResult } from '@/application/post';
import { PostDetailScreen, type PostDetailScreenProps } from '@/presentation/screens/post';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|500|502|503)\b/;

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function createSamplePost(overrides: Partial<PostDetail> = {}): PostDetail {
  return {
    id: 101,
    title: '산책에서 발견한 작은 봄',
    content: '첫 번째 문단입니다.\n두 번째 문단입니다.',
    visibility: 'PUBLIC',
    authorId: 10,
    authorNickname: '초록하루',
    authorProfileImageUrl: null,
    createdAt: '2026-04-18T01:24:00Z',
    updatedAt: '2026-04-18T01:24:00Z',
    ...overrides,
  };
}

function renderDetailScreen(overrides: Partial<PostDetailScreenProps> = {}) {
  const props: PostDetailScreenProps = {
    postId: 101,
    currentMemberId: null,
    onLoadPost: jest.fn().mockResolvedValue({
      ok: true,
      post: createSamplePost(),
    } satisfies LoadPostDetailResult),
    onDeletePost: jest.fn().mockResolvedValue({ ok: true } satisfies DeletePostResult),
    onPressBack: jest.fn(),
    onPressGoPublicBoard: jest.fn(),
    onPressEdit: jest.fn(),
    onDeleteSuccess: jest.fn(),
    onUnauthorized: jest.fn(),
    ...overrides,
  };

  return { props, renderPromise: render(<PostDetailScreen {...props} />) };
}

describe('PostDetailScreen (AC-P08 ~ AC-P14, AC-P27 ~ AC-P29, AC-P34 ~ AC-P35)', () => {
  it('로딩 중 스켈레톤을 표시하고 완료 후 공개 범위·제목·작성자·작성 일시·본문을 렌더링한다 (AC-P08, AC-P12)', async () => {
    const deferred = createDeferred<LoadPostDetailResult>();
    const onLoadPost = jest.fn().mockReturnValueOnce(deferred.promise);
    const { props, renderPromise } = renderDetailScreen({ onLoadPost });
    await renderPromise;

    expect(screen.getByTestId('post-detail-skeleton')).toBeTruthy();

    deferred.resolve({
      ok: true,
      post: createSamplePost({
        visibility: 'PRIVATE',
        authorNickname: '탈퇴한 회원',
      }),
    });

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-card')).toBeTruthy();
    });

    expect(screen.getByTestId('post-detail-visibility')).toHaveTextContent('비공개');
    expect(screen.getByTestId('post-detail-title')).toHaveTextContent('산책에서 발견한 작은 봄');
    expect(screen.getByTestId('post-detail-author')).toHaveTextContent('탈퇴한 회원');
    expect(screen.getByTestId('post-detail-created-at')).toHaveTextContent('2026.04.18 10:24');
    expect(screen.queryByTestId('post-detail-updated-at')).toBeNull();
    expect(screen.getByTestId('post-detail-content')).toHaveTextContent(
      '첫 번째 문단입니다.\n두 번째 문단입니다.',
    );

    await fireEvent.press(screen.getByRole('button', { name: '목록으로' }));
    expect(props.onPressBack).toHaveBeenCalledTimes(1);
  });

  it('수정된 게시물은 작성 일시 아래에 수정 일시를 추가로 표시한다 (AC-P09)', async () => {
    const { renderPromise } = renderDetailScreen({
      onLoadPost: jest.fn().mockResolvedValueOnce({
        ok: true,
        post: createSamplePost({
          createdAt: '2026-04-18T01:24:00Z',
          updatedAt: '2026-04-18T03:05:00Z',
        }),
      }),
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-updated-at')).toBeTruthy();
    });

    expect(screen.getByTestId('post-detail-created-at')).toHaveTextContent('2026.04.18 10:24');
    expect(screen.getByTestId('post-detail-updated-at')).toHaveTextContent('수정 2026.04.18 12:05');
  });

  it('작성자 본인에게는 수정·삭제 버튼을 표시하고 수정 클릭 시 콜백을 호출한다 (AC-P10)', async () => {
    const { props, renderPromise } = renderDetailScreen({
      currentMemberId: 10,
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-edit-button')).toBeTruthy();
    });

    expect(screen.getByTestId('post-detail-delete-button')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '수정' }));
    expect(props.onPressEdit).toHaveBeenCalledWith(101);
  });

  it('비회원과 타인 회원에게는 수정·삭제 버튼을 표시하지 않는다 (AC-P11)', async () => {
    const guestRender = renderDetailScreen({ currentMemberId: null });
    await guestRender.renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-card')).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: '수정' })).toBeNull();
    expect(screen.queryByRole('button', { name: '삭제' })).toBeNull();

    const otherMemberRender = renderDetailScreen({ currentMemberId: 999 });
    await otherMemberRender.renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-card')).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: '수정' })).toBeNull();
    expect(screen.queryByRole('button', { name: '삭제' })).toBeNull();
  });

  it('404 미존재 응답 시 게시물 미존재 안내 화면을 표시하고 공개 게시판으로 이동한다 (AC-P13, AC-P14, AC-P35)', async () => {
    const { props, renderPromise } = renderDetailScreen({
      onLoadPost: jest.fn().mockResolvedValueOnce({
        ok: false,
        notFound: true,
        errorMessage: '게시물을 찾을 수 없어요.',
      }),
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
    });

    expect(screen.getByText('게시물을 찾을 수 없어요.')).toBeTruthy();
    expect(screen.getByText('삭제되었거나 볼 수 없는 게시물이에요.')).toBeTruthy();
    expect(screen.queryByText(HTTP_STATUS_NUMBER_PATTERN)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: '공개 게시판으로' }));
    expect(props.onPressGoPublicBoard).toHaveBeenCalledTimes(1);
  });

  it('postId가 null이면 API 호출 없이 즉시 게시물 미존재 안내 화면을 표시한다 (AC-P13)', async () => {
    const onLoadPost = jest.fn();
    const { renderPromise } = renderDetailScreen({ postId: null, onLoadPost });
    await renderPromise;

    expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
    expect(onLoadPost).not.toHaveBeenCalled();
  });

  it('조회 일반 오류 시 상태 코드 없는 오류 안내와 다시 시도 버튼을 표시한다 (AC-P35)', async () => {
    const onLoadPost = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        notFound: false,
        errorMessage: '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      })
      .mockResolvedValueOnce({
        ok: true,
        post: createSamplePost(),
      });

    const { renderPromise } = renderDetailScreen({ onLoadPost });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-error')).toBeTruthy();
    });

    const messageNode = screen.getByText('게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(String(messageNode.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);

    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-card')).toBeTruthy();
    });
    expect(onLoadPost).toHaveBeenCalledTimes(2);
  });

  it('삭제 확인 모달에서 취소를 선택하면 삭제 API를 호출하지 않고 모달을 닫는다 (AC-P27, AC-P28)', async () => {
    const onDeletePost = jest.fn();
    const { renderPromise } = renderDetailScreen({
      currentMemberId: 10,
      onDeletePost,
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-delete-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '삭제' }));

    expect(screen.getByTestId('confirm-bottom-sheet')).toBeTruthy();
    expect(screen.getByText('게시물을 삭제할까요?')).toBeTruthy();
    expect(screen.getByText('삭제한 게시물은 복구할 수 없어요.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '취소' }));

    expect(screen.queryByTestId('confirm-bottom-sheet')).toBeNull();
    expect(onDeletePost).not.toHaveBeenCalled();
  });

  it('삭제 확인 모달에서 게시물 삭제를 확정하면 삭제 후 완료 콜백을 호출한다 (AC-P29)', async () => {
    const onDeletePost = jest.fn().mockResolvedValueOnce({ ok: true });
    const onDeleteSuccess = jest.fn();
    const { renderPromise } = renderDetailScreen({
      currentMemberId: 10,
      onDeletePost,
      onDeleteSuccess,
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-delete-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '삭제' }));
    await fireEvent.press(screen.getByRole('button', { name: '게시물 삭제' }));

    await waitFor(() => {
      expect(onDeleteSuccess).toHaveBeenCalledTimes(1);
    });
    expect(onDeletePost).toHaveBeenCalledWith(101);
    expect(screen.queryByTestId('confirm-bottom-sheet')).toBeNull();
  });

  it('삭제 요청 실패 시 상태 코드 없는 오류 토스트를 표시하고 상세 화면을 유지한다 (AC-P34, AC-P35)', async () => {
    const onDeletePost = jest.fn().mockResolvedValueOnce({
      ok: false,
      unauthorized: false,
      forbiddenOrNotFound: false,
      errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
    } satisfies DeletePostResult);
    const onDeleteSuccess = jest.fn();

    const { renderPromise } = renderDetailScreen({
      currentMemberId: 10,
      onDeletePost,
      onDeleteSuccess,
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-delete-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '삭제' }));
    await fireEvent.press(screen.getByRole('button', { name: '게시물 삭제' }));

    await waitFor(() => {
      expect(screen.getByTestId('post-delete-error-toast')).toBeTruthy();
    });

    const toastText = screen.getByText('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(String(toastText.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    expect(screen.getByTestId('post-detail-card')).toBeTruthy();
    expect(onDeleteSuccess).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: '알림 닫기' }));
    expect(screen.queryByTestId('post-delete-error-toast')).toBeNull();
  });

  it('삭제 요청에서 인증 만료 응답 시 onUnauthorized 콜백을 호출한다', async () => {
    const onUnauthorized = jest.fn();
    const onDeletePost = jest.fn().mockResolvedValueOnce({
      ok: false,
      unauthorized: true,
      forbiddenOrNotFound: false,
      errorMessage: '로그인이 필요해요.',
    } satisfies DeletePostResult);

    const { renderPromise } = renderDetailScreen({
      currentMemberId: 10,
      onDeletePost,
      onUnauthorized,
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-delete-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '삭제' }));
    await fireEvent.press(screen.getByRole('button', { name: '게시물 삭제' }));

    await waitFor(() => {
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });
  });
});
