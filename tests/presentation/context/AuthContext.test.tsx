import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { AuthUseCaseDeps } from '@/application/member';
import type { AuthRepositoryPort, AuthTokens, TokenStoragePort } from '@/application/ports';
import { AppHeader } from '@/presentation/components';
import { AuthProvider, useAuth } from '@/presentation/context';

function createDeps(initialTokens: AuthTokens | null = null): {
  deps: AuthUseCaseDeps;
  authRepository: jest.Mocked<AuthRepositoryPort>;
  tokenStorage: jest.Mocked<TokenStoragePort>;
} {
  let current = initialTokens;
  const authRepository: jest.Mocked<AuthRepositoryPort> = {
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn().mockResolvedValue(undefined),
    getMe: jest.fn(),
  };
  const tokenStorage: jest.Mocked<TokenStoragePort> = {
    getTokens: jest.fn(async () => current),
    saveTokens: jest.fn(async (tokens) => {
      current = tokens;
    }),
    clearTokens: jest.fn(async () => {
      current = null;
    }),
  };

  return { deps: { authRepository, tokenStorage }, authRepository, tokenStorage };
}

function HeaderHarness() {
  const { member, logout } = useAuth();
  return (
    <AppHeader
      member={
        member ? { nickname: member.nickname, profileImageUrl: member.profileImageUrl } : null
      }
      onPressLogo={jest.fn()}
      onPressLogin={jest.fn()}
      onPressSignup={jest.fn()}
      onPressWrite={jest.fn()}
      onPressMyPosts={jest.fn()}
      onPressMyPage={jest.fn()}
      onPressLogout={() => {
        void logout();
      }}
    />
  );
}

describe('AuthContext + AppHeader 통합 (AC-M15 ~ AC-M18)', () => {
  it('로그인 회원이 닉네임 메뉴에서 로그아웃하면 토큰을 삭제하고 비회원 헤더로 전환한다', async () => {
    const { deps, authRepository, tokenStorage } = createDeps({
      accessToken: 'acc-1',
      refreshToken: 'ref-1',
    });

    await render(
      <AuthProvider
        deps={deps}
        initialMember={{
          id: 1,
          email: 'hello@example.com',
          nickname: '초록하루',
          profileImageUrl: null,
        }}
        skipInitialRestore
      >
        <HeaderHarness />
      </AuthProvider>,
    );

    expect(screen.getByRole('button', { name: '+ 글쓰기' })).toBeTruthy();

    await fireEvent.press(screen.getByTestId('header-nickname-menu-trigger'));
    await fireEvent.press(screen.getByRole('button', { name: '로그아웃' }));

    expect(authRepository.logout).toHaveBeenCalledWith('ref-1');
    expect(tokenStorage.clearTokens).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: '로그인' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '회원가입' })).toBeTruthy();
  });

  it('세션 만료 콜백이 호출되면 회원 상태를 비회원으로 전환한다', async () => {
    const { deps } = createDeps();
    let expiredHandler: (() => void) | null = null;

    await render(
      <AuthProvider
        deps={deps}
        initialMember={{
          id: 1,
          email: 'hello@example.com',
          nickname: '초록하루',
          profileImageUrl: null,
        }}
        skipInitialRestore
        registerSessionExpiredHandler={(handler) => {
          expiredHandler = handler;
        }}
      >
        <HeaderHarness />
      </AuthProvider>,
    );

    expect(expiredHandler).not.toBeNull();
    await act(async () => {
      expiredHandler?.();
    });

    expect(screen.getByRole('button', { name: '로그인' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '회원가입' })).toBeTruthy();
  });
});
