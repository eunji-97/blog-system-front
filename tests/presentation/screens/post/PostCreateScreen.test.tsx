import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { PostDetail, PostRepositoryPort } from '@/application/ports';
import { createPost, type SavePostResult } from '@/application/post';
import { PostCreateScreen, type PostCreateScreenProps } from '@/presentation/screens/post';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|500|502|503)\b/;

function createSamplePost(overrides: Partial<PostDetail> = {}): PostDetail {
  return {
    id: 301,
    title: '새로 작성한 글',
    content: '본문 내용입니다.',
    visibility: 'PUBLIC',
    authorId: 10,
    authorNickname: '초록하루',
    authorProfileImageUrl: null,
    createdAt: '2026-04-19T02:00:00Z',
    updatedAt: '2026-04-19T02:00:00Z',
    ...overrides,
  };
}

function renderCreateScreen(overrides: Partial<PostCreateScreenProps> = {}) {
  const props: PostCreateScreenProps = {
    onCreatePost: jest.fn().mockResolvedValue({
      ok: true,
      post: createSamplePost(),
    } satisfies SavePostResult),
    onSaveSuccess: jest.fn(),
    onCancel: jest.fn(),
    onUnauthorized: jest.fn(),
    ...overrides,
  };

  return { props, renderPromise: render(<PostCreateScreen {...props} />) };
}

describe('PostCreateScreen (AC-P15 ~ AC-P19, AC-P34 ~ AC-P35)', () => {
  it('초기 공개 범위 기본값을 전체 공개로 설정한다 (AC-P15)', async () => {
    const { renderPromise } = renderCreateScreen();
    await renderPromise;

    expect(screen.getByTestId('post-visibility-public').props.accessibilityState).toMatchObject({
      checked: true,
      selected: true,
    });
    expect(screen.getByTestId('post-visibility-private').props.accessibilityState).toMatchObject({
      checked: false,
      selected: false,
    });
  });

  it('유효한 입력과 공개 범위 선택으로 게시물 저장을 완료하면 성공 콜백을 호출한다 (AC-P16)', async () => {
    const savedPost = createSamplePost({
      id: 502,
      title: '비공개 메모',
      content: '오늘의 회고',
      visibility: 'PRIVATE',
    });
    const onCreatePost = jest.fn().mockResolvedValueOnce({
      ok: true,
      post: savedPost,
    } satisfies SavePostResult);
    const { props, renderPromise } = renderCreateScreen({ onCreatePost });
    await renderPromise;

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '비공개 메모');
    await fireEvent.press(screen.getByTestId('post-visibility-private'));
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '오늘의 회고');
    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    await waitFor(() => {
      expect(props.onSaveSuccess).toHaveBeenCalledWith(savedPost);
    });
    expect(onCreatePost).toHaveBeenCalledWith({
      title: '비공개 메모',
      content: '오늘의 회고',
      visibility: 'PRIVATE',
    });
  });

  it('취소 버튼 선택 시 저장 요청 없이 취소 콜백을 호출한다 (AC-P17)', async () => {
    const onCreatePost = jest.fn();
    const { props, renderPromise } = renderCreateScreen({ onCreatePost });
    await renderPromise;

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '작성 중인 제목');
    await fireEvent.press(screen.getByRole('button', { name: '취소' }));

    expect(onCreatePost).not.toHaveBeenCalled();
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it('제목·본문이 공백이거나 길이 제한을 초과하면 인라인 오류를 표시하고 API 호출을 차단한다 (AC-P18, AC-P19, AC-P35)', async () => {
    const postRepository: jest.Mocked<PostRepositoryPort> = {
      getPublicPosts: jest.fn(),
      getMyPosts: jest.fn(),
      getPostById: jest.fn(),
      createPost: jest.fn(),
      updatePost: jest.fn(),
      deletePost: jest.fn(),
    };

    const { renderPromise } = renderCreateScreen({
      onCreatePost: (input) => createPost({ postRepository }, input),
    });
    await renderPromise;

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '   ');
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '   ');
    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    await waitFor(() => {
      expect(screen.getByText('제목은 1~100자로 입력해 주세요.')).toBeTruthy();
    });
    expect(screen.getByText('본문은 1~10,000자로 입력해 주세요.')).toBeTruthy();
    expect(postRepository.createPost).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '가'.repeat(101));
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '나'.repeat(10_001));
    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    await waitFor(() => {
      expect(screen.getByText('제목은 1~100자로 입력해 주세요.')).toBeTruthy();
    });
    expect(screen.getByText('본문은 1~10,000자로 입력해 주세요.')).toBeTruthy();
    expect(screen.queryByText(HTTP_STATUS_NUMBER_PATTERN)).toBeNull();
    expect(postRepository.createPost).not.toHaveBeenCalled();
  });

  it('저장 중 네트워크·서버 오류 시 상태 코드 없는 오류 토스트를 표시하고 입력값을 유지한다 (AC-P34, AC-P35)', async () => {
    const onCreatePost = jest.fn().mockResolvedValueOnce({
      ok: false,
      fieldErrors: {},
      formError: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
    } satisfies SavePostResult);
    const { props, renderPromise } = renderCreateScreen({ onCreatePost });
    await renderPromise;

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '유지되어야 할 제목');
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '유지되어야 할 본문');
    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    await waitFor(() => {
      expect(screen.getByTestId('post-editor-error-toast')).toBeTruthy();
    });

    const toastText = screen.getByText('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(String(toastText.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    expect(screen.getByTestId('post-title-input').props.value).toBe('유지되어야 할 제목');
    expect(screen.getByTestId('post-content-input').props.value).toBe('유지되어야 할 본문');
    expect(props.onSaveSuccess).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: '알림 닫기' }));
    expect(screen.queryByTestId('post-editor-error-toast')).toBeNull();
  });

  it('저장 요청에서 인증 만료 응답 시 onUnauthorized 콜백을 호출한다', async () => {
    const onCreatePost = jest.fn().mockResolvedValueOnce({
      ok: false,
      fieldErrors: {},
      unauthorized: true,
      formError: '로그인이 만료됐어요.',
    } satisfies SavePostResult);
    const { props, renderPromise } = renderCreateScreen({ onCreatePost });
    await renderPromise;

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '제목');
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '본문');
    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    await waitFor(() => {
      expect(props.onUnauthorized).toHaveBeenCalledTimes(1);
    });
  });
});
