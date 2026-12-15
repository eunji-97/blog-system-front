import { fireEvent, render, screen } from '@testing-library/react-native';

import { LoginScreen } from '@/presentation/screens/auth';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|500|502|503)\b/;

describe('LoginScreen (AC-M10 ~ AC-M14)', () => {
  it('유효한 이메일과 비밀번호로 로그인 성공 시 onLoginSuccess를 호출한다', async () => {
    const member = {
      id: 1,
      email: 'hello@example.com',
      nickname: '초록하루',
      profileImageUrl: null,
    };
    const onSubmit = jest.fn().mockResolvedValue({ ok: true, member });
    const onLoginSuccess = jest.fn();

    await render(
      <LoginScreen onSubmit={onSubmit} onLoginSuccess={onLoginSuccess} onPressSignup={jest.fn()} />,
    );

    await fireEvent.changeText(screen.getByTestId('login-email-input'), 'hello@example.com');
    await fireEvent.changeText(screen.getByTestId('login-password-input'), 'Password1!');
    await fireEvent.press(screen.getByTestId('login-submit-button'));

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'hello@example.com',
      rawPassword: 'Password1!',
    });
    expect(onLoginSuccess).toHaveBeenCalledWith(member);
  });

  it('인증 실패 시 상태 코드 번호 없이 오류 문구를 표시하고 onLoginSuccess를 호출하지 않는다', async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      ok: false,
      fieldErrors: {},
      formError: '이메일 또는 비밀번호가 올바르지 않아요.',
    });
    const onLoginSuccess = jest.fn();

    await render(
      <LoginScreen onSubmit={onSubmit} onLoginSuccess={onLoginSuccess} onPressSignup={jest.fn()} />,
    );

    await fireEvent.changeText(screen.getByTestId('login-email-input'), 'hello@example.com');
    await fireEvent.changeText(screen.getByTestId('login-password-input'), 'Wrong1!');
    await fireEvent.press(screen.getByTestId('login-submit-button'));

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('이메일 또는 비밀번호가 올바르지 않아요.');
    expect(alert.props.children).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    expect(onLoginSuccess).not.toHaveBeenCalled();
  });

  it('필드 검증 오류를 입력란 하단에 표시하고 다시 입력하면 오류를 지운다', async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      ok: false,
      fieldErrors: {
        email: '올바른 이메일 형식을 입력해 주세요.',
        rawPassword: '비밀번호를 입력해 주세요.',
      },
    });

    await render(
      <LoginScreen onSubmit={onSubmit} onLoginSuccess={jest.fn()} onPressSignup={jest.fn()} />,
    );

    await fireEvent.press(screen.getByTestId('login-submit-button'));

    expect(screen.getByText('올바른 이메일 형식을 입력해 주세요.')).toBeTruthy();
    expect(screen.getByText('비밀번호를 입력해 주세요.')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('login-email-input'), 'hello@example.com');
    expect(screen.queryByText('올바른 이메일 형식을 입력해 주세요.')).toBeNull();
  });

  it('회원가입 링크 선택 시 onPressSignup을 호출하고 전달된 토스트를 닫을 수 있다', async () => {
    const onPressSignup = jest.fn();
    const onDismissToast = jest.fn();

    await render(
      <LoginScreen
        onSubmit={jest.fn()}
        onLoginSuccess={jest.fn()}
        onPressSignup={onPressSignup}
        toastMessage="비밀번호가 변경됐어요. 다시 로그인해 주세요."
        onDismissToast={onDismissToast}
      />,
    );

    expect(screen.getByText('비밀번호가 변경됐어요. 다시 로그인해 주세요.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '알림 닫기' }));
    expect(onDismissToast).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: '회원가입' }));
    expect(onPressSignup).toHaveBeenCalledTimes(1);
  });
});
