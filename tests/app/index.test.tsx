import { render, screen, waitFor } from '@testing-library/react-native';

import IndexRoute from '@/app/index';
import type { AuthRepositoryPort, PostRepositoryPort, TokenStoragePort } from '@/application/ports';
import { AuthProvider, PostProvider } from '@/presentation/context';

describe('Index route (공개 게시판 홈)', () => {
  it('공개 게시판 화면을 렌더링한다', async () => {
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
      getPublicPosts: jest.fn().mockResolvedValue({
        items: [],
        page: 0,
        size: 5,
        totalElements: 0,
        totalPages: 0,
        hasNext: false,
      }),
      getMyPosts: jest.fn(),
      getPostById: jest.fn(),
      createPost: jest.fn(),
      updatePost: jest.fn(),
      deletePost: jest.fn(),
    };

    await render(
      <AuthProvider deps={{ authRepository, tokenStorage }} skipInitialRestore>
        <PostProvider deps={{ postRepository }}>
          <IndexRoute />
        </PostProvider>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('공개 게시판')).toBeTruthy();
    });
    expect(screen.getByText('아직 공개된 게시물이 없어요.')).toBeTruthy();
  });
});
