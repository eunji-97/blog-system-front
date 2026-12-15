import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppHeader } from '@/presentation/components';

function createHandlers() {
  return {
    onPressLogo: jest.fn(),
    onPressLogin: jest.fn(),
    onPressSignup: jest.fn(),
    onPressWrite: jest.fn(),
    onPressMyPosts: jest.fn(),
    onPressMyPage: jest.fn(),
    onPressLogout: jest.fn(),
  };
}

describe('AppHeader', () => {
  it('비회원 상태에서는 로그인과 회원가입 버튼을 표시한다', async () => {
    const handlers = createHandlers();
    await render(<AppHeader member={null} {...handlers} />);

    await fireEvent.press(screen.getByRole('button', { name: '로그인' }));
    await fireEvent.press(screen.getByRole('button', { name: '회원가입' }));

    expect(handlers.onPressLogin).toHaveBeenCalledTimes(1);
    expect(handlers.onPressSignup).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: '+ 글쓰기' })).toBeNull();
  });

  it('로그인 회원 상태에서는 글쓰기 버튼과 닉네임 메뉴(내 게시물·마이페이지·로그아웃)를 표시한다', async () => {
    const handlers = createHandlers();
    await render(
      <AppHeader member={{ nickname: '초록하루', profileImageUrl: null }} {...handlers} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: '+ 글쓰기' }));
    expect(handlers.onPressWrite).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('header-nickname-menu-trigger'));
    expect(screen.getByTestId('header-account-menu')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: '내 게시물' }));
    expect(handlers.onPressMyPosts).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('header-account-menu')).toBeNull();

    await fireEvent.press(screen.getByTestId('header-nickname-menu-trigger'));
    await fireEvent.press(screen.getByRole('button', { name: '마이페이지' }));
    expect(handlers.onPressMyPage).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('header-nickname-menu-trigger'));
    await fireEvent.press(screen.getByRole('button', { name: '로그아웃' }));
    expect(handlers.onPressLogout).toHaveBeenCalledTimes(1);
  });
});
