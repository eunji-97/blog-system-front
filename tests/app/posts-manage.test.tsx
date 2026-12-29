import { Text } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import MyPostsRoute from '@/app/my-posts';
import PostEditRoute from '@/app/posts/[id]/edit';
import PostCreateRoute from '@/app/posts/new';
import {
  ApiClientError,
  type AuthRepositoryPort,
  type MemberProfile,
  type PostRepositoryPort,
  type TokenStoragePort,
} from '@/application/ports';
import { AuthProvider, PostProvider, useAuth } from '@/presentation/context';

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

const SAMPLE_MEMBER: MemberProfile = {
  id: 7,
  email: 'user@example.com',
  nickname: '초록하루',
  profileImageUrl: null,
};

function ToastObserver() {
  const { toastMessage } = useAuth();
  return <Text testID="auth-toast-observer">{toastMessage ?? ''}</Text>;
}

function createMocks(postOverrides: Partial<jest.Mocked<PostRepositoryPort>> = {}) {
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
    getMyPosts: jest.fn().mockResolvedValue({
      items: [
        {
          id: 42,
          title: '내 게시물 샘플',
          visibility: 'PUBLIC',
          authorId: 7,
          authorNickname: '초록하루',
          authorProfileImageUrl: null,
          createdAt: '2026-04-18T01:24:00Z',
          updatedAt: '2026-04-18T01:24:00Z',
        },
      ],
      page: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
    }),
    getPostById: jest.fn().mockResolvedValue({
      id: 42,
      title: '기존 라우트 글',
      content: '기존 라우트 본문',
      visibility: 'PUBLIC',
      authorId: 7,
      authorNickname: '초록하루',
      authorProfileImageUrl: null,
      createdAt: '2026-04-18T01:24:00Z',
      updatedAt: '2026-04-18T01:24:00Z',
    }),
    createPost: jest.fn().mockResolvedValue({
      id: 77,
      title: '새 글 제목',
      content: '새 글 본문',
      visibility: 'PUBLIC',
      authorId: 7,
      authorNickname: '초록하루',
      authorProfileImageUrl: null,
      createdAt: '2026-04-19T01:00:00Z',
      updatedAt: '2026-04-19T01:00:00Z',
    }),
    updatePost: jest.fn().mockResolvedValue({
      id: 42,
      title: '수정 완료 글',
      content: '수정 완료 본문',
      visibility: 'PRIVATE',
      authorId: 7,
      authorNickname: '초록하루',
      authorProfileImageUrl: null,
      createdAt: '2026-04-18T01:24:00Z',
      updatedAt: '2026-04-19T02:00:00Z',
    }),
    deletePost: jest.fn().mockResolvedValue(undefined),
    ...postOverrides,
  };

  return { authRepository, tokenStorage, postRepository };
}

describe('게시물 작성·수정·내 게시물 라우트 (AC-P16, AC-P20, AC-P22, AC-P25, AC-P26, AC-P33)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams = { id: '42' };
    mockRouter.canGoBack.mockReturnValue(true);
  });

  it('비회원이 새 글 작성·게시물 수정·내 게시물 경로에 접근하면 화면을 렌더링하지 않고 로그인으로 이동한다 (AC-P20, AC-P25, AC-P33)', async () => {
    const { authRepository, tokenStorage, postRepository } = createMocks();

    await render(
      <AuthProvider deps={{ authRepository, tokenStorage }} skipInitialRestore>
        <PostProvider deps={{ postRepository }}>
          <PostCreateRoute />
        </PostProvider>
      </AuthProvider>,
    );
    expect(screen.queryByTestId('post-title-input')).toBeNull();
    expect(mockRouter.replace).toHaveBeenCalledWith('/login');

    jest.clearAllMocks();

    await render(
      <AuthProvider deps={{ authRepository, tokenStorage }} skipInitialRestore>
        <PostProvider deps={{ postRepository }}>
          <PostEditRoute />
        </PostProvider>
      </AuthProvider>,
    );
    expect(screen.queryByTestId('post-title-input')).toBeNull();
    expect(mockRouter.replace).toHaveBeenCalledWith('/login');

    jest.clearAllMocks();

    await render(
      <AuthProvider deps={{ authRepository, tokenStorage }} skipInitialRestore>
        <PostProvider deps={{ postRepository }}>
          <MyPostsRoute />
        </PostProvider>
      </AuthProvider>,
    );
    expect(screen.queryByTestId('my-posts-write-button')).toBeNull();
    expect(mockRouter.replace).toHaveBeenCalledWith('/login');
  });

  it('/posts/new에서 게시물 저장 완료 시 성공 토스트를 설정하고 저장된 게시물 상세로 이동한다 (AC-P16)', async () => {
    const { authRepository, tokenStorage, postRepository } = createMocks();

    await render(
      <AuthProvider
        deps={{ authRepository, tokenStorage }}
        initialMember={SAMPLE_MEMBER}
        skipInitialRestore
      >
        <PostProvider deps={{ postRepository }}>
          <ToastObserver />
          <PostCreateRoute />
        </PostProvider>
      </AuthProvider>,
    );

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '새 글 제목');
    await fireEvent.changeText(screen.getByTestId('post-content-input'), '새 글 본문');
    await fireEvent.press(screen.getByRole('button', { name: '게시물 저장' }));

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/posts/77');
    });
    expect(screen.getByTestId('auth-toast-observer')).toHaveTextContent('게시물을 저장했어요.');
  });

  it('/posts/[id]/edit에서 변경 사항 저장 완료 시 성공 토스트를 설정하고 상세로 이동하며 401/403을 처리한다 (AC-P22, AC-P25, AC-P26)', async () => {
    const { authRepository, tokenStorage, postRepository } = createMocks();

    await render(
      <AuthProvider
        deps={{ authRepository, tokenStorage }}
        initialMember={SAMPLE_MEMBER}
        skipInitialRestore
      >
        <PostProvider deps={{ postRepository }}>
          <ToastObserver />
          <PostEditRoute />
        </PostProvider>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input').props.value).toBe('기존 라우트 글');
    });

    await fireEvent.changeText(screen.getByTestId('post-title-input'), '수정 완료 글');
    await fireEvent.press(screen.getByRole('button', { name: '변경 사항 저장' }));

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/posts/42');
    });
    expect(screen.getByTestId('auth-toast-observer')).toHaveTextContent('게시물을 저장했어요.');

    jest.clearAllMocks();
    const unauthMocks = createMocks({
      updatePost: jest.fn().mockRejectedValueOnce(
        new ApiClientError({
          status: 401,
          code: 'EXPIRED_TOKEN',
          userMessage: '로그인이 만료됐어요. 다시 로그인해 주세요.',
        }),
      ),
    });

    await render(
      <AuthProvider
        deps={{
          authRepository: unauthMocks.authRepository,
          tokenStorage: unauthMocks.tokenStorage,
        }}
        initialMember={SAMPLE_MEMBER}
        skipInitialRestore
      >
        <PostProvider deps={{ postRepository: unauthMocks.postRepository }}>
          <PostEditRoute />
        </PostProvider>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('post-title-input')).toBeTruthy();
    });
    await fireEvent.press(screen.getByRole('button', { name: '변경 사항 저장' }));

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/login');
    });
  });

  it('/my-posts에서 글쓰기·상세·수정 이동을 연결한다', async () => {
    const { authRepository, tokenStorage, postRepository } = createMocks();

    await render(
      <AuthProvider
        deps={{ authRepository, tokenStorage }}
        initialMember={SAMPLE_MEMBER}
        skipInitialRestore
      >
        <PostProvider deps={{ postRepository }}>
          <MyPostsRoute />
        </PostProvider>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('my-post-card-42')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('my-posts-write-button'));
    expect(mockRouter.push).toHaveBeenCalledWith('/posts/new');

    await fireEvent.press(screen.getByTestId('my-post-title-42'));
    expect(mockRouter.push).toHaveBeenCalledWith('/posts/42');

    await fireEvent.press(screen.getByTestId('my-post-edit-42'));
    expect(mockRouter.push).toHaveBeenCalledWith('/posts/42/edit');
  });
});
