import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AuthGuard } from '@/presentation/components';

describe('AuthGuard (AC-M35)', () => {
  it('세션 복원 중에는 보호 콘텐츠를 렌더링하지 않고 리다이렉트도 호출하지 않는다', async () => {
    const onUnauthenticated = jest.fn();

    await render(
      <AuthGuard isAuthenticated={false} isRestoring onUnauthenticated={onUnauthenticated}>
        <Text>마이페이지 본문</Text>
      </AuthGuard>,
    );

    expect(screen.getByTestId('auth-guard-loading')).toBeTruthy();
    expect(screen.queryByText('마이페이지 본문')).toBeNull();
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('복원 완료 후 비회원이면 보호 콘텐츠를 렌더링하지 않고 로그인 이동 콜백을 호출한다', async () => {
    const onUnauthenticated = jest.fn();

    await render(
      <AuthGuard isAuthenticated={false} isRestoring={false} onUnauthenticated={onUnauthenticated}>
        <Text>마이페이지 본문</Text>
      </AuthGuard>,
    );

    expect(screen.queryByText('마이페이지 본문')).toBeNull();
    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('로그인 회원이면 보호 콘텐츠를 정상 렌더링한다', async () => {
    const onUnauthenticated = jest.fn();

    await render(
      <AuthGuard isAuthenticated isRestoring={false} onUnauthenticated={onUnauthenticated}>
        <Text>마이페이지 본문</Text>
      </AuthGuard>,
    );

    expect(screen.getByText('마이페이지 본문')).toBeTruthy();
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });
});
