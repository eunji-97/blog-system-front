import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import NotFoundRoute from '@/app/+not-found';
import PostDetailRoute from '@/app/posts/[id]';
import {
  ApiClientError,
  type AuthRepositoryPort,
  type CommentRepositoryPort,
  type PostRepositoryPort,
  type TokenStoragePort,
} from '@/application/ports';
import { AuthProvider, CommentProvider, PostProvider } from '@/presentation/context';

const mockRouter = {
  back: jest.fn(),
  canGoBack: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
};

let mockSearchParams: { id?: string | string[] } = { id: '42' };

jest.mock('expo-router', () => ({
  router: {
    back: () => mockRouter.back(),
    canGoBack: () => mockRouter.canGoBack(),
    push: (href: string) => mockRouter.push(href),
    replace: (href: string) => mockRouter.replace(href),
  },
  useLocalSearchParams: () => mockSearchParams,
}));

function createMocks(
  postOverrides: Partial<jest.Mocked<PostRepositoryPort>> = {},
  commentOverrides: Partial<jest.Mocked<CommentRepositoryPort>> = {},
) {
  const authRepository: jest.Mocked<AuthRepositoryPort> = {
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    getMe: jest.fn(),
  };
  const tokenStorage: jest.Mocked<TokenStoragePort> = {
    getTokens: jest.fn().mockResolvedValue(null),
    saveTokens: jest.fn(),
    clearTokens: jest.fn(),
  };
  const postRepository: jest.Mocked<PostRepositoryPort> = {
    getPublicPosts: jest.fn(),
    getMyPosts: jest.fn(),
    getPostById: jest.fn().mockResolvedValue({
      id: 42,
      title: '라우트 연결 테스트 글',
      content: '라우트 본문 내용',
      visibility: 'PUBLIC',
      authorId: 7,
      authorNickname: '초록하루',
      authorProfileImageUrl: null,
      createdAt: '2026-04-18T01:24:00Z',
      updatedAt: '2026-04-18T01:24:00Z',
    }),
    createPost: jest.fn(),
    updatePost: jest.fn(),
    deletePost: jest.fn().mockResolvedValue(undefined),
    ...postOverrides,
  };
  const commentRepository: jest.Mocked<CommentRepositoryPort> = {
    getComments: jest.fn().mockResolvedValue({
      items: [
        {
          id: 100,
          postId: 42,
          parentId: null,
          authorId: 7,
          authorNickname: '초록하루',
          authorProfileImageUrl: null,
          content: '첫 댓글입니다.',
          createdAt: '2026-04-18T02:00:00Z',
          updatedAt: '2026-04-18T02:00:00Z',
          replies: [],
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
    }),
    createComment: jest.fn().mockResolvedValue({
      id: 101,
      postId: 42,
      parentId: null,
      authorId: 7,
      authorNickname: '초록하루',
      authorProfileImageUrl: null,
      content: '새 라우트 댓글',
      createdAt: '2026-04-18T02:10:00Z',
      updatedAt: '2026-04-18T02:10:00Z',
    }),
    updateComment: jest.fn(),
    deleteComment: jest.fn().mockResolvedValue(undefined),
    ...commentOverrides,
  };

  return { authRepository, tokenStorage, postRepository, commentRepository };
}

describe('PostDetailRoute & NotFoundRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams = { id: '42' };
    mockRouter.canGoBack.mockReturnValue(true);
  });

  it('유효한 id로 게시물 상세와 댓글 영역을 조회하고 내비게이션·댓글 등록을 연결한다', async () => {
    const { authRepository, tokenStorage, postRepository, commentRepository } = createMocks();

    await render(
      <AuthProvider
        deps={{ authRepository, tokenStorage }}
        initialMember={{
          id: 7,
          email: 'user@example.com',
          nickname: '초록하루',
          profileImageUrl: null,
        }}
        skipInitialRestore
      >
        <PostProvider deps={{ postRepository }}>
          <CommentProvider deps={{ commentRepository }}>
            <PostDetailRoute />
          </CommentProvider>
        </PostProvider>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('라우트 연결 테스트 글')).toBeTruthy();
      expect(screen.getByText('첫 댓글입니다.')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('root-comment-input'), '새 라우트 댓글');
    await fireEvent.press(screen.getByTestId('root-comment-submit-button'));
    await waitFor(() => {
      expect(commentRepository.createComment).toHaveBeenCalledWith(42, {
        content: '새 라우트 댓글',
        parentId: null,
      });
    });

    await fireEvent.press(screen.getByTestId('post-detail-back-button'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('post-detail-edit-button'));
    expect(mockRouter.push).toHaveBeenCalledWith('/posts/42/edit');

    await fireEvent.press(screen.getByTestId('post-detail-delete-button'));
    await fireEvent.press(screen.getByRole('button', { name: '게시물 삭제' }));

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/');
    });
    expect(postRepository.deletePost).toHaveBeenCalledWith(42);
  });

  it('비회원 상세 진입 시 비로그인 댓글 안내의 로그인 버튼과 히스토리 없는 목록 복귀를 연결한다', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    const { authRepository, tokenStorage, postRepository, commentRepository } = createMocks();

    await render(
      <AuthProvider deps={{ authRepository, tokenStorage }} skipInitialRestore>
        <PostProvider deps={{ postRepository }}>
          <CommentProvider deps={{ commentRepository }}>
            <PostDetailRoute />
          </CommentProvider>
        </PostProvider>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('라우트 연결 테스트 글')).toBeTruthy();
      expect(screen.getByTestId('guest-comment-prompt')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('guest-comment-login-button'));
    expect(mockRouter.push).toHaveBeenCalledWith('/login');

    await fireEvent.press(screen.getByTestId('post-detail-back-button'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('서버 404 또는 잘못된 id 파라미터면 미존재 안내 화면을 표시하고 댓글 조회를 생략한다', async () => {
    const { authRepository, tokenStorage, postRepository, commentRepository } = createMocks({
      getPostById: jest.fn().mockRejectedValueOnce(
        new ApiClientError({
          status: 404,
          code: 'POST_NOT_FOUND',
          userMessage: '게시물을 찾을 수 없어요.',
        }),
      ),
    });

    await render(
      <AuthProvider deps={{ authRepository, tokenStorage }} skipInitialRestore>
        <PostProvider deps={{ postRepository }}>
          <CommentProvider deps={{ commentRepository }}>
            <PostDetailRoute />
          </CommentProvider>
        </PostProvider>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
    });
    expect(commentRepository.getComments).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: '공개 게시판으로' }));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');

    mockSearchParams = { id: 'not-a-number' };
    await render(
      <AuthProvider deps={{ authRepository, tokenStorage }} skipInitialRestore>
        <PostProvider deps={{ postRepository }}>
          <CommentProvider deps={{ commentRepository }}>
            <PostDetailRoute />
          </CommentProvider>
        </PostProvider>
      </AuthProvider>,
    );

    expect(screen.getByTestId('post-not-found-screen')).toBeTruthy();
  });

  it('+not-found 라우트가 미존재 안내 화면을 표시하고 공개 게시판으로 이동한다', async () => {
    await render(<NotFoundRoute />);

    expect(screen.getByText('게시물을 찾을 수 없어요.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '공개 게시판으로' }));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });
});
