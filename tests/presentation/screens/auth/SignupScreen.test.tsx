import { fireEvent, render, screen } from '@testing-library/react-native';

import { SignupScreen } from '@/presentation/screens/auth';

const HTTP_STATUS_NUMBER_PATTERN = /\b(400|401|403|404|409|413|500|502|503)\b/;

describe('SignupScreen (AC-M01 ~ AC-M09)', () => {
  it('유효한 정보를 입력하고 회원가입에 성공하면 onSignupSuccess를 호출한다', async () => {
    const member = {
      id: 1,
      email: 'hello@example.com',
      nickname: '초록하루',
      profileImageUrl: null,
    };
    const onSubmit = jest.fn().mockResolvedValue({ ok: true, member });
    const onSignupSuccess = jest.fn();

    await render(
      <SignupScreen
        onSubmit={onSubmit}
        onSignupSuccess={onSignupSuccess}
        onPressLogin={jest.fn()}
      />,
    );

    await fireEvent.changeText(screen.getByTestId('signup-email-input'), 'hello@example.com');
    await fireEvent.changeText(screen.getByTestId('signup-password-input'), 'Password1!');
    await fireEvent.changeText(screen.getByTestId('signup-password-confirm-input'), 'Password1!');
    await fireEvent.changeText(screen.getByTestId('signup-nickname-input'), '초록하루');
    await fireEvent.press(screen.getByTestId('signup-submit-button'));

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'hello@example.com',
      rawPassword: 'Password1!',
      passwordConfirmation: 'Password1!',
      nickname: '초록하루',
    });
    expect(onSignupSuccess).toHaveBeenCalledWith(member);
  });

  it('이메일·비밀번호·비밀번호 확인·닉네임 오류를 상태 코드 없이 각 입력란 하단에 표시한다', async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      ok: false,
      fieldErrors: {
        email: '이미 사용 중인 이메일이에요.',
        rawPassword: '비밀번호는 8~72자이며 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 해요.',
        passwordConfirmation: '비밀번호가 일치하지 않아요.',
        nickname: '이미 사용 중인 닉네임이에요.',
      },
    });
    const onSignupSuccess = jest.fn();

    await render(
      <SignupScreen
        onSubmit={onSubmit}
        onSignupSuccess={onSignupSuccess}
        onPressLogin={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByTestId('signup-submit-button'));

    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(4);
    for (const alert of alerts) {
      expect(String(alert.props.children)).not.toMatch(HTTP_STATUS_NUMBER_PATTERN);
    }
    expect(screen.getByText('이미 사용 중인 이메일이에요.')).toBeTruthy();
    expect(screen.getByText('비밀번호가 일치하지 않아요.')).toBeTruthy();
    expect(screen.getByText('이미 사용 중인 닉네임이에요.')).toBeTruthy();
    expect(onSignupSuccess).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('signup-email-input'), 'new@example.com');
    expect(screen.queryByText('이미 사용 중인 이메일이에요.')).toBeNull();
  });

  it('하단 로그인 링크 선택 시 onPressLogin을 호출한다', async () => {
    const onPressLogin = jest.fn();
    await render(
      <SignupScreen onSubmit={jest.fn()} onSignupSuccess={jest.fn()} onPressLogin={onPressLogin} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: '로그인' }));
    expect(onPressLogin).toHaveBeenCalledTimes(1);
  });
});
