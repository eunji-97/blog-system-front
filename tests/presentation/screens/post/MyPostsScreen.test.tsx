import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { PageData, PostSummary } from '@/application/ports';
import type { DeletePostResult, LoadMyPostsResult } from '@/application/post';
import {
  MY_POSTS_PAGE_SIZE,
  MyPostsScreen,
  type MyPostsScreenProps,
} from '@/presentation/screens/post';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|500|502|503)\b/;

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function createSamplePosts(): readonly [PostSummary, PostSummary] {
  return [
    {
      id: 11,
      title: '공개로 남긴 기록',
      visibility: 'PUBLIC',
      authorId: 10,
      authorNickname: '초록하루',
      authorProfileImageUrl: null,
      createdAt: '2026-04-18T01:24:00Z',
      updatedAt: '2026-04-18T01:24:00Z',
    },
    {
      id: 12,
      title: '나만 보는 비공개 메모',
      visibility: 'PRIVATE',
      authorId: 10,
      authorNickname: '초록하루',
      authorProfileImageUrl: null,
      createdAt: '2026-04-17T06:00:00Z',
      updatedAt: '2026-04-17T06:00:00Z',
    },
  ];
}

function createPageData(overrides: Partial<PageData<PostSummary>> = {}): PageData<PostSummary> {
  const items = overrides.items ?? createSamplePosts();
  return {
    items,
    page: 1,
    size: MY_POSTS_PAGE_SIZE,
    totalElements: items.length,
    totalPages: 1,
    hasNext: false,
    ...overrides,
  };
}

function renderMyPostsScreen(overrides: Partial<MyPostsScreenProps> = {}) {
  const props: MyPostsScreenProps = {
    onLoadMyPosts: jest.fn().mockResolvedValue({
      ok: true,
      data: createPageData(),
    } satisfies LoadMyPostsResult),
    onDeletePost: jest.fn().mockResolvedValue({ ok: true } satisfies DeletePostResult),
    onPressWrite: jest.fn(),
    onPressPost: jest.fn(),
    onPressEdit: jest.fn(),
    onUnauthorized: jest.fn(),
    ...overrides,
  };

  return { props, renderPromise: render(<MyPostsScreen {...props} />) };
}

describe('MyPostsScreen (AC-P27 ~ AC-P32, AC-P34 ~ AC-P35)', () => {
  it('초기 화면에 + 새 글 작성 버튼과 전체/전체 공개/비공개 필터 탭을 표시하고 초기 선택값을 전체로 둔다 (AC-P30, AC-P32)', async () => {
    const deferred = createDeferred<LoadMyPostsResult>();
    const onLoadMyPosts = jest.fn().mockReturnValueOnce(deferred.promise);
    const { props, renderPromise } = renderMyPostsScreen({ onLoadMyPosts });
    await renderPromise;

    expect(screen.getByTestId('post-list-skeleton')).toBeTruthy();
    expect(screen.getByTestId('my-posts-write-button')).toBeTruthy();
    expect(screen.getByTestId('my-posts-filter-all').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(screen.getByTestId('my-posts-filter-public').props.accessibilityState).toMatchObject({
      selected: false,
    });
    expect(screen.getByTestId('my-posts-filter-private').props.accessibilityState).toMatchObject({
      selected: false,
    });

    deferred.resolve({ ok: true, data: createPageData() });

    await waitFor(() => {
      expect(screen.getByTestId('my-post-card-11')).toBeTruthy();
    });

    expect(onLoadMyPosts).toHaveBeenCalledWith({
      uiPage: 1,
      size: MY_POSTS_PAGE_SIZE,
      filter: 'ALL',
    });

    expect(screen.getByTestId('my-post-visibility-11')).toHaveTextContent('전체 공개');
    expect(screen.getByTestId('my-post-date-11')).toHaveTextContent('2026.04.18');
    expect(screen.getByTestId('my-post-visibility-12')).toHaveTextContent('비공개');
    expect(screen.getByTestId('my-post-date-12')).toHaveTextContent('2026.04.17');

    await fireEvent.press(screen.getByTestId('my-posts-write-button'));
    expect(props.onPressWrite).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('my-post-title-11'));
    expect(props.onPressPost).toHaveBeenCalledWith(11);

    await fireEvent.press(screen.getByTestId('my-post-edit-12'));
    expect(props.onPressEdit).toHaveBeenCalledWith(12);
  });

  it('필터 탭 변경 시 선택한 공개 범위의 1페이지 목록을 조회하여 갱신한다 (AC-P31)', async () => {
    const onLoadMyPosts = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({ page: 1, totalPages: 2, hasNext: true }),
      })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({ page: 2, totalPages: 2 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({
          items: [createSamplePosts()[1]],
          page: 1,
          totalElements: 1,
          totalPages: 1,
        }),
      });

    const { renderPromise } = renderMyPostsScreen({ onLoadMyPosts });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('my-post-card-11')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '2페이지' }));
    await waitFor(() => {
      expect(onLoadMyPosts).toHaveBeenCalledWith({
        uiPage: 2,
        size: MY_POSTS_PAGE_SIZE,
        filter: 'ALL',
      });
    });

    await fireEvent.press(screen.getByTestId('my-posts-filter-private'));
    await waitFor(() => {
      expect(onLoadMyPosts).toHaveBeenCalledWith({
        uiPage: 1,
        size: MY_POSTS_PAGE_SIZE,
        filter: 'PRIVATE',
      });
    });

    expect(screen.getByTestId('my-posts-filter-private').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(screen.queryByTestId('my-post-card-11')).toBeNull();
    expect(screen.getByTestId('my-post-card-12')).toBeTruthy();
  });

  it('삭제 확인 모달 취소 시 삭제 API를 호출하지 않고, 확정 시 삭제 후 목록을 갱신한다 (AC-P27, AC-P28, AC-P29)', async () => {
    const [firstPost, secondPost] = createSamplePosts();
    const onLoadMyPosts = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({
          items: [firstPost, secondPost],
          page: 1,
          totalElements: 6,
          totalPages: 2,
          hasNext: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({
          items: [firstPost],
          page: 2,
          totalElements: 6,
          totalPages: 2,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData({
          items: [secondPost],
          page: 1,
          totalElements: 5,
          totalPages: 1,
        }),
      });
    const onDeletePost = jest.fn().mockResolvedValueOnce({ ok: true });

    const { renderPromise } = renderMyPostsScreen({ onLoadMyPosts, onDeletePost });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('my-post-delete-11')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '2페이지' }));
    await waitFor(() => {
      expect(onLoadMyPosts).toHaveBeenCalledWith({
        uiPage: 2,
        size: MY_POSTS_PAGE_SIZE,
        filter: 'ALL',
      });
    });

    await fireEvent.press(screen.getByTestId('my-post-delete-11'));
    expect(screen.getByText('게시물을 삭제할까요?')).toBeTruthy();
    expect(screen.getByText('삭제한 게시물은 복구할 수 없어요.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '취소' }));
    expect(screen.queryByTestId('confirm-bottom-sheet')).toBeNull();
    expect(onDeletePost).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('my-post-delete-11'));
    await fireEvent.press(screen.getByRole('button', { name: '게시물 삭제' }));

    await waitFor(() => {
      expect(onDeletePost).toHaveBeenCalledWith(11);
    });
    await waitFor(() => {
      expect(onLoadMyPosts).toHaveBeenLastCalledWith({
        uiPage: 1,
        size: MY_POSTS_PAGE_SIZE,
        filter: 'ALL',
      });
    });
    expect(screen.getByTestId('my-post-card-12')).toBeTruthy();
  });

  it('삭제 실패 시 상태 코드 없는 오류 토스트를 표시하고 기존 목록 상태를 유지한다 (AC-P34, AC-P35)', async () => {
    const onDeletePost = jest.fn().mockResolvedValueOnce({
      ok: false,
      unauthorized: false,
      forbiddenOrNotFound: false,
      errorMessage: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
    } satisfies DeletePostResult);

    const { renderPromise } = renderMyPostsScreen({ onDeletePost });
    await renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('my-post-delete-11')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('my-post-delete-11'));
    await fireEvent.press(screen.getByRole('button', { name: '게시물 삭제' }));

    await waitFor(() => {
      expect(screen.getByTestId('my-posts-delete-error-toast')).toBeTruthy();
    });

    const toastText = screen.getByText('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(String(toastText.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    expect(screen.getByTestId('my-post-card-11')).toBeTruthy();
  });

  it('게시물이 0건이면 빈 상태 카드를 표시하고, 조회 오류 시 재시도 및 401 만료 처리를 수행한다 (AC-P35)', async () => {
    const emptyRender = renderMyPostsScreen({
      onLoadMyPosts: jest.fn().mockResolvedValueOnce({
        ok: true,
        data: createPageData({ items: [], totalElements: 0, totalPages: 0 }),
      }),
    });
    await emptyRender.renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('my-posts-empty')).toBeTruthy();
    });

    const retryLoad = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        unauthorized: false,
        errorMessage: '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      })
      .mockResolvedValueOnce({
        ok: true,
        data: createPageData(),
      });
    const errorRender = renderMyPostsScreen({ onLoadMyPosts: retryLoad });
    await errorRender.renderPromise;

    await waitFor(() => {
      expect(screen.getByTestId('my-posts-error')).toBeTruthy();
    });
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
    await waitFor(() => {
      expect(screen.getByTestId('my-post-card-11')).toBeTruthy();
    });

    const unauthRender = renderMyPostsScreen({
      onLoadMyPosts: jest.fn().mockResolvedValueOnce({
        ok: false,
        unauthorized: true,
        errorMessage: '로그인이 필요해요.',
      }),
    });
    await unauthRender.renderPromise;

    await waitFor(() => {
      expect(unauthRender.props.onUnauthorized).toHaveBeenCalledTimes(1);
    });
  });
});
