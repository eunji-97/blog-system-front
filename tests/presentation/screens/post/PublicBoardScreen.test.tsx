import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { LoadPublicPostsResult } from '@/application/post';
import { PUBLIC_BOARD_PAGE_SIZE, PublicBoardScreen } from '@/presentation/screens/post';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|500|502|503)\b/;

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('PublicBoardScreen (AC-P01 ~ AC-P07)', () => {
  it('로딩 중에는 스켈레톤 UI를 표시하고 완료 후 히어로·총 개수·게시물 카드(탈퇴 회원 포함)를 렌더링한다', async () => {
    const deferred = createDeferred<LoadPublicPostsResult>();
    const onLoadPosts = jest.fn().mockReturnValueOnce(deferred.promise);
    const onPressPost = jest.fn();

    await render(<PublicBoardScreen onLoadPosts={onLoadPosts} onPressPost={onPressPost} />);

    expect(screen.getByTestId('post-list-skeleton')).toBeTruthy();

    deferred.resolve({
      ok: true,
      data: {
        items: [
          {
            id: 101,
            title: '산책에서 발견한 작은 봄',
            visibility: 'PUBLIC',
            authorId: 1,
            authorNickname: '초록하루',
            authorProfileImageUrl: null,
            createdAt: '2026-04-18T01:24:00Z',
            updatedAt: '2026-04-18T01:24:00Z',
          },
          {
            id: 102,
            title: '일상 기록을 시작한 이유',
            visibility: 'PUBLIC',
            authorId: 2,
            authorNickname: '탈퇴한 회원',
            authorProfileImageUrl: null,
            createdAt: '2026-04-15T01:00:00Z',
            updatedAt: '2026-04-15T01:00:00Z',
          },
        ],
        page: 1,
        size: PUBLIC_BOARD_PAGE_SIZE,
        totalElements: 24,
        totalPages: 5,
        hasNext: true,
      },
    });

    await waitFor(() => {
      expect(screen.getByText('산책에서 발견한 작은 봄')).toBeTruthy();
    });

    expect(screen.getByText('SAITGEUL / COMMUNITY')).toBeTruthy();
    expect(screen.getByText('공개 게시판')).toBeTruthy();
    expect(screen.getByTestId('public-board-total')).toHaveTextContent('총 24개');
    expect(screen.getByText('초록하루')).toBeTruthy();
    expect(screen.getByText('탈퇴한 회원')).toBeTruthy();
    expect(screen.getByText('2026.04.18')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('public-post-card-101'));
    expect(onPressPost).toHaveBeenCalledWith(101);
  });

  it('공개 게시물이 0건이면 빈 상태 안내 카드를 표시한다', async () => {
    const onLoadPosts = jest.fn().mockResolvedValueOnce({
      ok: true,
      data: {
        items: [],
        page: 1,
        size: PUBLIC_BOARD_PAGE_SIZE,
        totalElements: 0,
        totalPages: 0,
        hasNext: false,
      },
    });

    await render(<PublicBoardScreen onLoadPosts={onLoadPosts} onPressPost={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId('public-board-empty')).toBeTruthy();
    });

    expect(screen.getByText('아직 공개된 게시물이 없어요.')).toBeTruthy();
    expect(screen.getByText('새 글이 올라오면 여기에 표시돼요.')).toBeTruthy();
    expect(screen.getByTestId('public-board-total')).toHaveTextContent('총 0개');
  });

  it('페이지네이션 버튼 선택 시 해당 페이지 목록을 재조회한다', async () => {
    const onLoadPosts = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        data: {
          items: [
            {
              id: 1,
              title: '1페이지 글',
              visibility: 'PUBLIC',
              authorId: 1,
              authorNickname: '초록하루',
              authorProfileImageUrl: null,
              createdAt: '2026-04-18T01:24:00Z',
              updatedAt: '2026-04-18T01:24:00Z',
            },
          ],
          page: 1,
          size: PUBLIC_BOARD_PAGE_SIZE,
          totalElements: 10,
          totalPages: 2,
          hasNext: true,
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          items: [
            {
              id: 6,
              title: '2페이지 글',
              visibility: 'PUBLIC',
              authorId: 2,
              authorNickname: '물빛',
              authorProfileImageUrl: null,
              createdAt: '2026-04-14T01:24:00Z',
              updatedAt: '2026-04-14T01:24:00Z',
            },
          ],
          page: 2,
          size: PUBLIC_BOARD_PAGE_SIZE,
          totalElements: 10,
          totalPages: 2,
          hasNext: false,
        },
      });

    await render(<PublicBoardScreen onLoadPosts={onLoadPosts} onPressPost={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('1페이지 글')).toBeTruthy();
    });

    await fireEvent.press(screen.getByRole('button', { name: '2페이지' }));

    await waitFor(() => {
      expect(screen.getByText('2페이지 글')).toBeTruthy();
    });
    expect(onLoadPosts).toHaveBeenNthCalledWith(2, {
      uiPage: 2,
      size: PUBLIC_BOARD_PAGE_SIZE,
    });
  });

  it('조회 실패 시 상태 코드 없는 오류 안내와 다시 시도 버튼을 표시한다', async () => {
    const onLoadPosts = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        errorMessage: '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          items: [],
          page: 1,
          size: PUBLIC_BOARD_PAGE_SIZE,
          totalElements: 0,
          totalPages: 0,
          hasNext: false,
        },
      });

    await render(<PublicBoardScreen onLoadPosts={onLoadPosts} onPressPost={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId('public-board-error')).toBeTruthy();
    });

    const messageNode = screen.getByText('게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    expect(String(messageNode.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);

    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));

    await waitFor(() => {
      expect(screen.getByTestId('public-board-empty')).toBeTruthy();
    });
    expect(onLoadPosts).toHaveBeenCalledTimes(2);
  });
});
