import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { PostDetail, PostRepositoryPort } from '@/application/ports';
import { updatePost, type LoadPostDetailResult, type SavePostResult } from '@/application/post';
import { PostEditScreen, type PostEditScreenProps } from '@/presentation/screens/post';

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
    title: '기존 제목',
    content: '기존 본문 내용',
    visibility: 'PRIVATE',
    authorId: 10,
    authorNickname: '초록하루',
    authorProfileImageUrl: null,
    createdAt: '2026-04-18T01:24:00Z',
    updatedAt: '2026-04-18T01:24:00Z',
    ...overrides,
  };
}

function renderEditScreen(overrides: Partial<PostEditScreenProps> = {}) {
  const props: PostEditScreenProps = {
    postId: 101,
    currentMemberId: 10,
    onLoadPost: jest.fn().mockResolvedValue({
      ok: true,
      post: createSamplePost(),
    } satisfies LoadPostDetailResult),
    onUpdatePost: jest.fn().mockResolvedValue({
      ok: true,
      post: createSamplePost({
        title: '수정된 제목',
        content: '수정된 본문',
        visibility: 'PUBLIC',
      }),
    } satisfies SavePostResult),
    onSaveSuccess: jest.fn(),
    onCancel: jest.fn(),
    onPressGoPublicBoard: jest.fn(),
    onUnauthorized: jest.fn(),
    ...overrides,
  };

  return { props, renderPromise: render(<PostEditScreen {...props} />) };
}

describe('PostEditScreen (AC-P21 ~ AC-P26, AC-P34 ~ AC-P35)', () => {
  it('로딩 스켈레톤 후 기존 제목·본문·공개 범위를 입력란에 미리 채우고 변경 사항 저장을 완료한다 (AC-P21, AC-P22)', async () => {
    const deferred = createDeferred<LoadPostDetailResult>();
    const onLoadPost = jest.fn().mockReturnValueOnce(deferred.promise);
    const updatedPost = createSamplePost({
      title: '수정된 제목',
      content: '수정된 본문',
      visibility: 'PUBLIC',
    });
    const onUpdatePost = jest.fn().mockResolvedValueOnce({
      ok: true,
      post: updatedPost,
    } satisfies SavePostResult);

    const { props, renderPromise } = renderEditScreen({ onLoadPost, onUpdatePost });
    await renderPromise;

    expect(screen.getByTestId('post-edit-skeleton')).toBeTruthy();

    deferred.resolve({
      ok: true,
      post: createSamplePost(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input').props.value).toBe('기존 제목');
    });
    expect(screen.getByTestId('post-content-input').props.value).toBe('기존 본문 내용');
    expect(screen.getByTestId('post-visibility-private').props.accessibilityState).toMatchObject({
      checked: true,
      selected: true,
    });

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '수정된 제목');
    await fireEvent.press(screen.getByTestId('post-visibility-public'));
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '수정된 본문');
    await fireEvent.press(screen.getByRole('button', { name: '변경 사항 저장' }));

    await waitFor(() => {
      expect(props.onSaveSuccess).toHaveBeenCalledWith(updatedPost);
    });
    expect(onUpdatePost).toHaveBeenCalledWith(101, {
      title: '수정된 제목',
      content: '수정된 본문',
      visibility: 'PUBLIC',
    });
  });

  it('취소 버튼 선택 시 저장하지 않고 취소 콜백을 호출한다 (AC-P23)', async () => {
    const onUpdatePost = jest.fn();
    const { props, renderPromise } = renderEditScreen({ onUpdatePost });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '수정하다가 취소');
    await fireEvent.press(screen.getByRole('button', { name: '취소' }));

    expect(onUpdatePost).not.toHaveBeenCalled();
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it('수정 제목 또는 본문이 길이 규칙을 위반하면 인라인 오류를 표시하고 저장을 차단한다 (AC-P24, AC-P35)', async () => {
    const postRepository: jest.Mocked<PostRepositoryPort> = {
      getPublicPosts: jest.fn(),
      getMyPosts: jest.fn(),
      getPostById: jest.fn(),
      createPost: jest.fn(),
      updatePost: jest.fn(),
      deletePost: jest.fn(),
    };

    const { renderPromise } = renderEditScreen({
      onUpdatePost: (id, input) => updatePost({ postRepository }, id, input),
    });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '   ');
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '');
    await fireEvent.press(screen.getByRole('button', { name: '변경 사항 저장' }));

    await waitFor(() => {
      expect(screen.getByText('제목은 1~100자로 입력해 주세요.')).toBeTruthy();
    });
    expect(screen.getByText('본문은 1~10,000자로 입력해 주세요.')).toBeTruthy();
    expect(screen.queryByText(HTTP_STATUS_NUMBER_PATTERN)).toBeNull();
    expect(postRepository.updatePost).not.toHaveBeenCalled();
  });

  it('수정 저장에서 서버 401 응답 시 로그인 전환 콜백을 호출한다 (AC-P25)', async () => {
    const onUpdatePost = jest.fn().mockResolvedValueOnce({
      ok: false,
      fieldErrors: {},
      unauthorized: true,
      formError: '로그인이 필요해요.',
    } satisfies SavePostResult);
    const { props, renderPromise } = renderEditScreen({ onUpdatePost });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '변경 사항 저장' }));

    await waitFor(() => {
      expect(props.onUnauthorized).toHaveBeenCalledTimes(1);
    });
  });

  it('타인 게시물 접근·조회 404·저장 403/404·잘못된 postId 시 게시물 미존재 안내 화면으로 전환한다 (AC-P26, AC-P35)', async () => {
    const otherOwnerRender = renderEditScreen({ currentMemberId: 999 });
    await otherOwnerRender.renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
    });
    expect(screen.queryByText(HTTP_STATUS_NUMBER_PATTERN)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: '공개 게시판으로' }));
    expect(otherOwnerRender.props.onPressGoPublicBoard).toHaveBeenCalledTimes(1);

    const notFoundLoadRender = renderEditScreen({
      onLoadPost: jest.fn().mockResolvedValueOnce({
        ok: false,
        notFound: true,
        errorMessage: '게시물을 찾을 수 없어요.',
      }),
    });
    await notFoundLoadRender.renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
    });

    const forbiddenSubmitRender = renderEditScreen({
      onUpdatePost: jest.fn().mockResolvedValueOnce({
        ok: false,
        fieldErrors: {},
        forbiddenOrNotFound: true,
        formError: '이 게시물을 수정하거나 삭제할 권한이 없어요.',
      }),
    });
    await forbiddenSubmitRender.renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input')).toBeTruthy();
    });
    await fireEvent.press(screen.getByRole('button', { name: '변경 사항 저장' }));

    await waitFor(() => {
      expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
    });

    const invalidIdLoad = jest.fn();
    const invalidIdRender = renderEditScreen({ postId: null, onLoadPost: invalidIdLoad });
    await invalidIdRender.renderPromise;

    expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
    expect(invalidIdLoad).not.toHaveBeenCalled();
  });

  it('조회 일반 오류 시 재시도로 복구하고, 저장 오류 시 오류 토스트를 표시하며 입력을 유지한다 (AC-P34, AC-P35)', async () => {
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
    const onUpdatePost = jest.fn().mockResolvedValueOnce({
      ok: false,
      fieldErrors: {},
      formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
    } satisfies SavePostResult);

    const { renderPromise } = renderEditScreen({ onLoadPost, onUpdatePost });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('post-edit-error')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input').props.value).toBe('기존 제목');
    });

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '유지할 수정 제목');
    await fireEvent.press(screen.getByRole('button', { name: '변경 사항 저장' }));

    await waitFor(() => {
      expect(screen.getByTestId('post-editor-error-toast')).toBeTruthy();
    });

    const toastText = screen.getByText('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(String(toastText.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    expect(screen.getByTestId('post-title-input').props.value).toBe('유지할 수정 제목');
  });
});
